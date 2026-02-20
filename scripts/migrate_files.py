#!/usr/bin/env python3
"""
DATCO PMS 파일 마이그레이션 스크립트
로컬 파일 시스템 → MinIO Object Storage

사용법:
    python scripts/migrate_files.py --config migration_config.json
    python scripts/migrate_files.py --dry-run
"""

import sys
import os
import json
import argparse
import logging
from pathlib import Path
from typing import Dict, List
import mimetypes
from minio import Minio
from minio.error import S3Error

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('file_migration.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)


class FileMigrator:
    """파일 마이그레이션 클래스"""

    def __init__(self, config: Dict, dry_run: bool = False):
        self.config = config['file_migration']
        self.dry_run = dry_run
        self.minio_client = None
        self.stats = {
            'total_files': 0,
            'migrated_files': 0,
            'failed_files': 0,
            'skipped_files': 0,
            'total_size': 0
        }

    def connect_minio(self):
        """MinIO 연결"""
        try:
            self.minio_client = Minio(
                self.config['minio_endpoint'],
                access_key=self.config['minio_access_key'],
                secret_key=self.config['minio_secret_key'],
                secure=False  # HTTP for local development
            )

            # 버킷 존재 확인 및 생성
            bucket = self.config['bucket']
            if not self.minio_client.bucket_exists(bucket):
                self.minio_client.make_bucket(bucket)
                logger.info(f"✓ MinIO 버킷 생성: {bucket}")
            else:
                logger.info(f"✓ MinIO 버킷 존재: {bucket}")

            logger.info(f"✓ MinIO 연결 성공: {self.config['minio_endpoint']}")

        except S3Error as e:
            logger.error(f"✗ MinIO 연결 실패: {e}")
            raise

    def get_file_list(self) -> List[Path]:
        """마이그레이션할 파일 목록 조회"""
        source_path = Path(self.config['source_path'])

        if not source_path.exists():
            logger.error(f"원본 경로를 찾을 수 없습니다: {source_path}")
            return []

        # 모든 파일 검색 (재귀적)
        file_list = []
        for file_path in source_path.rglob('*'):
            if file_path.is_file():
                # 제외할 파일/폴더
                if any(exclude in str(file_path) for exclude in ['.git', '__pycache__', '.DS_Store']):
                    continue
                file_list.append(file_path)

        logger.info(f"총 {len(file_list)}개 파일 발견")
        return file_list

    def get_object_name(self, file_path: Path) -> str:
        """MinIO 오브젝트 이름 생성"""
        source_path = Path(self.config['source_path'])
        relative_path = file_path.relative_to(source_path)

        # 폴더 구조 유지
        return str(relative_path).replace('\\', '/')

    def upload_file(self, file_path: Path) -> bool:
        """단일 파일 업로드"""
        try:
            object_name = self.get_object_name(file_path)
            bucket = self.config['bucket']

            # MIME 타입 추정
            content_type, _ = mimetypes.guess_type(str(file_path))
            if not content_type:
                content_type = 'application/octet-stream'

            # 파일 크기
            file_size = file_path.stat().st_size

            if self.dry_run:
                logger.info(f"[DRY RUN] 업로드 예정: {object_name} ({file_size} bytes)")
                return True

            # MinIO 업로드
            self.minio_client.fput_object(
                bucket,
                object_name,
                str(file_path),
                content_type=content_type
            )

            self.stats['total_size'] += file_size
            return True

        except Exception as e:
            logger.error(f"파일 업로드 실패 ({file_path}): {e}")
            return False

    def migrate_all_files(self):
        """전체 파일 마이그레이션"""
        logger.info("=" * 60)
        logger.info("파일 마이그레이션 시작")
        logger.info("=" * 60)

        # 파일 목록 조회
        file_list = self.get_file_list()
        self.stats['total_files'] = len(file_list)

        if not file_list:
            logger.warning("마이그레이션할 파일이 없습니다")
            return

        # MinIO 연결
        if not self.dry_run:
            self.connect_minio()

        # 파일 업로드
        for idx, file_path in enumerate(file_list, 1):
            if idx % 100 == 0:
                logger.info(f"진행중... {idx}/{len(file_list)}")

            if self.upload_file(file_path):
                self.stats['migrated_files'] += 1
            else:
                self.stats['failed_files'] += 1

        # 통계 출력
        self.print_stats()

    def print_stats(self):
        """마이그레이션 통계 출력"""
        logger.info("\n" + "=" * 60)
        logger.info("파일 마이그레이션 통계")
        logger.info("=" * 60)
        logger.info(f"전체 파일 수: {self.stats['total_files']}")
        logger.info(f"마이그레이션 성공: {self.stats['migrated_files']}")
        logger.info(f"마이그레이션 실패: {self.stats['failed_files']}")
        logger.info(f"건너뜀: {self.stats['skipped_files']}")
        logger.info(f"전체 크기: {self.stats['total_size'] / (1024*1024):.2f} MB")
        logger.info("=" * 60)

    def verify_migration(self):
        """마이그레이션 검증"""
        logger.info("=" * 60)
        logger.info("마이그레이션 검증 시작")
        logger.info("=" * 60)

        file_list = self.get_file_list()
        bucket = self.config['bucket']
        verified = 0
        missing = 0

        for file_path in file_list:
            object_name = self.get_object_name(file_path)

            try:
                # MinIO에서 오브젝트 정보 조회
                stat = self.minio_client.stat_object(bucket, object_name)

                # 파일 크기 비교
                local_size = file_path.stat().st_size
                remote_size = stat.size

                if local_size == remote_size:
                    verified += 1
                else:
                    logger.warning(f"크기 불일치: {object_name} (로컬: {local_size}, MinIO: {remote_size})")
                    missing += 1

            except S3Error:
                logger.error(f"파일 없음: {object_name}")
                missing += 1

        logger.info(f"✓ 검증 완료: {verified}개 일치, {missing}개 불일치")


def main():
    parser = argparse.ArgumentParser(description='DATCO PMS 파일 마이그레이션')
    parser.add_argument('--config', default='migration_config.json', help='설정 파일 경로')
    parser.add_argument('--dry-run', action='store_true', help='실제 마이그레이션 없이 테스트')
    parser.add_argument('--verify', action='store_true', help='마이그레이션 검증')

    args = parser.parse_args()

    # 설정 파일 로드
    try:
        with open(args.config, 'r') as f:
            config = json.load(f)
    except FileNotFoundError:
        logger.error(f"설정 파일을 찾을 수 없습니다: {args.config}")
        logger.info("migration_config.json.example을 참고하여 설정 파일을 생성하세요.")
        sys.exit(1)

    # 마이그레이터 생성 및 실행
    migrator = FileMigrator(config, dry_run=args.dry_run)

    if args.verify:
        migrator.connect_minio()
        migrator.verify_migration()
    else:
        migrator.migrate_all_files()


if __name__ == '__main__':
    main()

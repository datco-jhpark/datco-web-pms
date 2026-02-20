#!/usr/bin/env python3
"""
DATCO PMS 마이그레이션 검증 스크립트
데이터 무결성 및 관계 검증

사용법:
    python scripts/verify_migration.py --config migration_config.json
"""

import sys
import json
import argparse
import logging
from typing import Dict, List, Tuple
import MySQLdb
import psycopg2

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class MigrationVerifier:
    """마이그레이션 검증 클래스"""

    def __init__(self, config: Dict):
        self.config = config
        self.mysql_conn = None
        self.pg_conn = None
        self.errors = []
        self.warnings = []

    def connect_databases(self):
        """데이터베이스 연결"""
        # MySQL 연결
        mysql_config = self.config['source']
        self.mysql_conn = MySQLdb.connect(
            host=mysql_config['host'],
            user=mysql_config['user'],
            passwd=mysql_config['password'],
            db=mysql_config['database'],
            charset='utf8mb4'
        )

        # PostgreSQL 연결
        pg_config = self.config['target']
        self.pg_conn = psycopg2.connect(
            host=pg_config['host'],
            port=pg_config['port'],
            user=pg_config['user'],
            password=pg_config['password'],
            dbname=pg_config['database']
        )

        logger.info("✓ 데이터베이스 연결 성공")

    def verify_row_counts(self):
        """테이블 행 수 비교"""
        logger.info("=" * 60)
        logger.info("행 수 검증")
        logger.info("=" * 60)

        comparisons = [
            ('g5_member', 'users', 'mb_level >= 2'),
            ('g5_write_estimate', 'projects', 'wr_is_comment = 0'),
            ('datco_item', 'items', None),
        ]

        mysql_cursor = self.mysql_conn.cursor()
        pg_cursor = self.pg_conn.cursor()

        for mysql_table, pg_table, condition in comparisons:
            # MySQL 행 수
            where_clause = f" WHERE {condition}" if condition else ""
            mysql_cursor.execute(f"SELECT COUNT(*) FROM {mysql_table}{where_clause}")
            mysql_count = mysql_cursor.fetchone()[0]

            # PostgreSQL 행 수
            pg_cursor.execute(f"SELECT COUNT(*) FROM {pg_table}")
            pg_count = pg_cursor.fetchone()[0]

            # 비교
            if mysql_count == pg_count:
                logger.info(f"✓ {pg_table}: {pg_count} (일치)")
            else:
                diff = pg_count - mysql_count
                status = "부족" if diff < 0 else "초과"
                logger.warning(f"✗ {pg_table}: MySQL={mysql_count}, PG={pg_count} ({abs(diff)} {status})")
                self.warnings.append(f"{pg_table} 행 수 불일치")

    def verify_foreign_keys(self):
        """외래 키 무결성 검증"""
        logger.info("=" * 60)
        logger.info("외래 키 무결성 검증")
        logger.info("=" * 60)

        pg_cursor = self.pg_conn.cursor()

        # projects.client_id → users.id
        pg_cursor.execute("""
            SELECT COUNT(*)
            FROM projects p
            LEFT JOIN users u ON p.client_id = u.id
            WHERE u.id IS NULL
        """)
        orphaned_projects = pg_cursor.fetchone()[0]

        if orphaned_projects == 0:
            logger.info("✓ projects.client_id 외래 키 검증 통과")
        else:
            logger.error(f"✗ {orphaned_projects}개 프로젝트의 client_id가 잘못되었습니다")
            self.errors.append(f"고아 프로젝트: {orphaned_projects}개")

        # items.project_id → projects.id
        pg_cursor.execute("""
            SELECT COUNT(*)
            FROM items i
            LEFT JOIN projects p ON i.project_id = p.id
            WHERE p.id IS NULL
        """)
        orphaned_items = pg_cursor.fetchone()[0]

        if orphaned_items == 0:
            logger.info("✓ items.project_id 외래 키 검증 통과")
        else:
            logger.error(f"✗ {orphaned_items}개 아이템의 project_id가 잘못되었습니다")
            self.errors.append(f"고아 아이템: {orphaned_items}개")

    def verify_data_integrity(self):
        """데이터 무결성 검증"""
        logger.info("=" * 60)
        logger.info("데이터 무결성 검증")
        logger.info("=" * 60)

        pg_cursor = self.pg_conn.cursor()

        # 이메일 중복 확인
        pg_cursor.execute("""
            SELECT email, COUNT(*)
            FROM users
            GROUP BY email
            HAVING COUNT(*) > 1
        """)
        duplicate_emails = pg_cursor.fetchall()

        if not duplicate_emails:
            logger.info("✓ 이메일 중복 없음")
        else:
            logger.error(f"✗ 중복된 이메일: {len(duplicate_emails)}개")
            for email, count in duplicate_emails:
                logger.error(f"  - {email}: {count}회")
            self.errors.append(f"중복 이메일: {len(duplicate_emails)}개")

        # NULL 값 확인
        required_fields = [
            ('users', 'email'),
            ('users', 'full_name'),
            ('projects', 'project_number'),
            ('projects', 'title'),
            ('items', 'item_number'),
            ('items', 'item_name')
        ]

        for table, field in required_fields:
            pg_cursor.execute(f"SELECT COUNT(*) FROM {table} WHERE {field} IS NULL")
            null_count = pg_cursor.fetchone()[0]

            if null_count == 0:
                logger.info(f"✓ {table}.{field} NULL 없음")
            else:
                logger.error(f"✗ {table}.{field}에 NULL 값 {null_count}개 발견")
                self.errors.append(f"{table}.{field} NULL: {null_count}개")

    def verify_sample_data(self):
        """샘플 데이터 일치 검증"""
        logger.info("=" * 60)
        logger.info("샘플 데이터 검증")
        logger.info("=" * 60)

        mysql_cursor = self.mysql_conn.cursor(MySQLdb.cursors.DictCursor)
        pg_cursor = self.pg_conn.cursor()

        # 사용자 샘플 검증
        mysql_cursor.execute("SELECT mb_email FROM g5_member WHERE mb_level >= 2 LIMIT 5")
        sample_emails = [row['mb_email'] for row in mysql_cursor.fetchall()]

        for email in sample_emails:
            pg_cursor.execute("SELECT COUNT(*) FROM users WHERE email = %s", (email,))
            exists = pg_cursor.fetchone()[0]

            if exists:
                logger.info(f"✓ 사용자 존재: {email}")
            else:
                logger.error(f"✗ 사용자 없음: {email}")
                self.errors.append(f"사용자 누락: {email}")

    def run_all_checks(self):
        """모든 검증 실행"""
        logger.info("=" * 60)
        logger.info("DATCO PMS 마이그레이션 검증 시작")
        logger.info("=" * 60)

        try:
            self.connect_databases()
            self.verify_row_counts()
            self.verify_foreign_keys()
            self.verify_data_integrity()
            self.verify_sample_data()

            # 결과 출력
            logger.info("\n" + "=" * 60)
            logger.info("검증 결과")
            logger.info("=" * 60)

            if not self.errors and not self.warnings:
                logger.info("✓ 모든 검증 통과!")
            else:
                if self.errors:
                    logger.error(f"✗ {len(self.errors)}개 오류 발견:")
                    for error in self.errors:
                        logger.error(f"  - {error}")

                if self.warnings:
                    logger.warning(f"⚠ {len(self.warnings)}개 경고:")
                    for warning in self.warnings:
                        logger.warning(f"  - {warning}")

            logger.info("=" * 60)

        finally:
            if self.mysql_conn:
                self.mysql_conn.close()
            if self.pg_conn:
                self.pg_conn.close()


def main():
    parser = argparse.ArgumentParser(description='DATCO PMS 마이그레이션 검증')
    parser.add_argument('--config', default='migration_config.json', help='설정 파일 경로')

    args = parser.parse_args()

    # 설정 파일 로드
    try:
        with open(args.config, 'r') as f:
            config = json.load(f)
    except FileNotFoundError:
        logger.error(f"설정 파일을 찾을 수 없습니다: {args.config}")
        sys.exit(1)

    # 검증 실행
    verifier = MigrationVerifier(config)
    verifier.run_all_checks()


if __name__ == '__main__':
    main()

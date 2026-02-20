#!/usr/bin/env python3
"""
DATCO PMS 데이터 마이그레이션 스크립트
MySQL (원본 datco-web) → PostgreSQL (datco-web-pms)

사용법:
    python scripts/migrate_data.py --config config.json
    python scripts/migrate_data.py --dry-run
    python scripts/migrate_data.py --table users
"""

import sys
import os
import json
import argparse
import logging
from datetime import datetime
from typing import Dict, List, Any, Optional
import MySQLdb
import psycopg2
from psycopg2.extras import execute_values
import hashlib

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('migration.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)


class DatabaseMigrator:
    """데이터베이스 마이그레이션 클래스"""

    def __init__(self, config: Dict[str, Any], dry_run: bool = False):
        self.config = config
        self.dry_run = dry_run
        self.mysql_conn = None
        self.pg_conn = None
        self.stats = {
            'total_rows': 0,
            'migrated_rows': 0,
            'failed_rows': 0,
            'tables': {}
        }

    def connect_mysql(self):
        """MySQL 연결"""
        try:
            mysql_config = self.config['source']
            self.mysql_conn = MySQLdb.connect(
                host=mysql_config['host'],
                user=mysql_config['user'],
                passwd=mysql_config['password'],
                db=mysql_config['database'],
                charset='utf8mb4'
            )
            logger.info(f"✓ MySQL 연결 성공: {mysql_config['database']}")
        except Exception as e:
            logger.error(f"✗ MySQL 연결 실패: {e}")
            raise

    def connect_postgres(self):
        """PostgreSQL 연결"""
        try:
            pg_config = self.config['target']
            self.pg_conn = psycopg2.connect(
                host=pg_config['host'],
                port=pg_config['port'],
                user=pg_config['user'],
                password=pg_config['password'],
                dbname=pg_config['database']
            )
            logger.info(f"✓ PostgreSQL 연결 성공: {pg_config['database']}")
        except Exception as e:
            logger.error(f"✗ PostgreSQL 연결 실패: {e}")
            raise

    def close_connections(self):
        """데이터베이스 연결 종료"""
        if self.mysql_conn:
            self.mysql_conn.close()
            logger.info("MySQL 연결 종료")
        if self.pg_conn:
            self.pg_conn.close()
            logger.info("PostgreSQL 연결 종료")

    def migrate_users(self):
        """사용자 데이터 마이그레이션 (g5_member → users)"""
        logger.info("=" * 60)
        logger.info("사용자 마이그레이션 시작")
        logger.info("=" * 60)

        # MySQL에서 데이터 조회
        mysql_cursor = self.mysql_conn.cursor(MySQLdb.cursors.DictCursor)
        mysql_cursor.execute("""
            SELECT
                mb_id,
                mb_password,
                mb_name,
                mb_email,
                mb_hp,
                mb_1 as company_name,
                mb_2 as business_number,
                mb_3 as role,
                mb_datetime as created_at
            FROM g5_member
            WHERE mb_level >= 2
            ORDER BY mb_no
        """)

        users = mysql_cursor.fetchall()
        logger.info(f"조회된 사용자 수: {len(users)}")

        if self.dry_run:
            logger.info("[DRY RUN] 실제 마이그레이션은 수행하지 않습니다")
            for user in users[:5]:  # 샘플 5개만 출력
                logger.info(f"  - {user['mb_id']} ({user['mb_email']}) - {user['role']}")
            return

        # PostgreSQL에 삽입
        pg_cursor = self.pg_conn.cursor()
        migrated = 0
        failed = 0

        for user in users:
            try:
                # 역할 매핑
                role_map = {
                    '관리자': 'admin',
                    '발주사': 'client',
                    '공급사': 'supplier'
                }
                role = role_map.get(user['role'], 'client')

                # 회사 정보 처리
                company_id = None
                if user['company_name']:
                    # 회사 생성 또는 조회
                    pg_cursor.execute("""
                        INSERT INTO companies (name, business_number, created_at)
                        VALUES (%s, %s, %s)
                        ON CONFLICT (business_number) DO UPDATE SET name = EXCLUDED.name
                        RETURNING id
                    """, (user['company_name'], user['business_number'] or '', user['created_at']))
                    company_id = pg_cursor.fetchone()[0]

                # 사용자 삽입
                pg_cursor.execute("""
                    INSERT INTO users (
                        email, hashed_password, full_name, phone_number,
                        role, company_id, is_active, created_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (email) DO UPDATE SET
                        full_name = EXCLUDED.full_name,
                        phone_number = EXCLUDED.phone_number
                """, (
                    user['mb_email'],
                    user['mb_password'],  # 기존 bcrypt 해시 그대로 사용
                    user['mb_name'],
                    user['mb_hp'],
                    role,
                    company_id,
                    True,
                    user['created_at']
                ))

                migrated += 1
                if migrated % 100 == 0:
                    logger.info(f"진행중... {migrated}/{len(users)}")

            except Exception as e:
                failed += 1
                logger.error(f"사용자 마이그레이션 실패 ({user['mb_email']}): {e}")

        self.pg_conn.commit()
        logger.info(f"✓ 사용자 마이그레이션 완료: {migrated}개 성공, {failed}개 실패")
        self.stats['tables']['users'] = {'migrated': migrated, 'failed': failed}

    def migrate_projects(self):
        """프로젝트 마이그레이션 (g5_write_estimate → projects)"""
        logger.info("=" * 60)
        logger.info("프로젝트 마이그레이션 시작")
        logger.info("=" * 60)

        mysql_cursor = self.mysql_conn.cursor(MySQLdb.cursors.DictCursor)
        mysql_cursor.execute("""
            SELECT
                wr_1 as project_num,
                wr_subject as title,
                wr_content as description,
                ca_name as status,
                mb_id as client_email,
                wr_datetime as created_at,
                ex_11 as expected_completion_date
            FROM g5_write_estimate
            WHERE wr_is_comment = 0
            ORDER BY wr_id
        """)

        projects = mysql_cursor.fetchall()
        logger.info(f"조회된 프로젝트 수: {len(projects)}")

        if self.dry_run:
            logger.info("[DRY RUN] 실제 마이그레이션은 수행하지 않습니다")
            for project in projects[:5]:
                logger.info(f"  - {project['project_num']}: {project['title']}")
            return

        pg_cursor = self.pg_conn.cursor()
        migrated = 0
        failed = 0

        for project in projects:
            try:
                # 클라이언트 ID 조회
                pg_cursor.execute("SELECT id FROM users WHERE email = %s", (project['client_email'],))
                client_row = pg_cursor.fetchone()
                if not client_row:
                    logger.warning(f"클라이언트를 찾을 수 없음: {project['client_email']}")
                    continue

                client_id = client_row[0]

                # 상태 매핑
                status_map = {
                    '준비중': 'preparing',
                    '견적중': 'estimating',
                    '계약완료': 'contracted',
                    '개발중': 'developing',
                    '출하중': 'shipping',
                    '완료': 'completed',
                    '취소': 'cancelled'
                }
                status = status_map.get(project['status'], 'preparing')

                # 프로젝트 삽입
                pg_cursor.execute("""
                    INSERT INTO projects (
                        project_number, title, description, status,
                        client_id, expected_completion_date, created_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (project_number) DO UPDATE SET
                        title = EXCLUDED.title,
                        description = EXCLUDED.description
                """, (
                    project['project_num'],
                    project['title'],
                    project['description'],
                    status,
                    client_id,
                    project['expected_completion_date'],
                    project['created_at']
                ))

                migrated += 1
                if migrated % 50 == 0:
                    logger.info(f"진행중... {migrated}/{len(projects)}")

            except Exception as e:
                failed += 1
                logger.error(f"프로젝트 마이그레이션 실패 ({project['project_num']}): {e}")

        self.pg_conn.commit()
        logger.info(f"✓ 프로젝트 마이그레이션 완료: {migrated}개 성공, {failed}개 실패")
        self.stats['tables']['projects'] = {'migrated': migrated, 'failed': failed}

    def migrate_items(self):
        """아이템 마이그레이션 (datco_item → items)"""
        logger.info("=" * 60)
        logger.info("아이템 마이그레이션 시작")
        logger.info("=" * 60)

        mysql_cursor = self.mysql_conn.cursor(MySQLdb.cursors.DictCursor)
        mysql_cursor.execute("""
            SELECT
                item_num,
                wr_1 as project_num,
                item_name,
                item_qty as quantity,
                item_material as material,
                item_size as dimensions,
                item_weight as weight,
                item_remark as notes,
                item_regdate as created_at
            FROM datco_item
            ORDER BY idx
        """)

        items = mysql_cursor.fetchall()
        logger.info(f"조회된 아이템 수: {len(items)}")

        if self.dry_run:
            logger.info("[DRY RUN] 실제 마이그레이션은 수행하지 않습니다")
            for item in items[:5]:
                logger.info(f"  - {item['item_num']}: {item['item_name']}")
            return

        pg_cursor = self.pg_conn.cursor()
        migrated = 0
        failed = 0

        for item in items:
            try:
                # 프로젝트 ID 조회
                pg_cursor.execute("SELECT id FROM projects WHERE project_number = %s", (item['project_num'],))
                project_row = pg_cursor.fetchone()
                if not project_row:
                    logger.warning(f"프로젝트를 찾을 수 없음: {item['project_num']}")
                    continue

                project_id = project_row[0]

                # 아이템 삽입
                pg_cursor.execute("""
                    INSERT INTO items (
                        item_number, project_id, item_name, quantity,
                        material, dimensions, weight, notes, created_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (item_number) DO UPDATE SET
                        item_name = EXCLUDED.item_name,
                        quantity = EXCLUDED.quantity
                """, (
                    item['item_num'],
                    project_id,
                    item['item_name'],
                    item['quantity'] or 1,
                    item['material'],
                    item['dimensions'],
                    item['weight'],
                    item['notes'],
                    item['created_at']
                ))

                migrated += 1
                if migrated % 100 == 0:
                    logger.info(f"진행중... {migrated}/{len(items)}")

            except Exception as e:
                failed += 1
                logger.error(f"아이템 마이그레이션 실패 ({item['item_num']}): {e}")

        self.pg_conn.commit()
        logger.info(f"✓ 아이템 마이그레이션 완료: {migrated}개 성공, {failed}개 실패")
        self.stats['tables']['items'] = {'migrated': migrated, 'failed': failed}

    def migrate_all(self):
        """전체 데이터 마이그레이션"""
        start_time = datetime.now()
        logger.info("=" * 60)
        logger.info("DATCO PMS 데이터 마이그레이션 시작")
        logger.info(f"시작 시간: {start_time}")
        logger.info("=" * 60)

        try:
            self.connect_mysql()
            self.connect_postgres()

            # 순서대로 마이그레이션
            self.migrate_users()
            self.migrate_projects()
            self.migrate_items()
            # 추가 테이블 마이그레이션은 여기에...

            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()

            logger.info("=" * 60)
            logger.info("마이그레이션 완료!")
            logger.info(f"종료 시간: {end_time}")
            logger.info(f"소요 시간: {duration:.2f}초")
            logger.info("=" * 60)

            # 통계 출력
            self.print_stats()

        except Exception as e:
            logger.error(f"마이그레이션 중 오류 발생: {e}")
            raise
        finally:
            self.close_connections()

    def print_stats(self):
        """마이그레이션 통계 출력"""
        logger.info("\n" + "=" * 60)
        logger.info("마이그레이션 통계")
        logger.info("=" * 60)

        for table, stats in self.stats['tables'].items():
            logger.info(f"{table}:")
            logger.info(f"  - 성공: {stats['migrated']}개")
            logger.info(f"  - 실패: {stats['failed']}개")

        total_migrated = sum(s['migrated'] for s in self.stats['tables'].values())
        total_failed = sum(s['failed'] for s in self.stats['tables'].values())

        logger.info(f"\n전체 합계:")
        logger.info(f"  - 성공: {total_migrated}개")
        logger.info(f"  - 실패: {total_failed}개")
        logger.info("=" * 60)


def main():
    parser = argparse.ArgumentParser(description='DATCO PMS 데이터 마이그레이션')
    parser.add_argument('--config', default='migration_config.json', help='설정 파일 경로')
    parser.add_argument('--dry-run', action='store_true', help='실제 마이그레이션 없이 테스트')
    parser.add_argument('--table', help='특정 테이블만 마이그레이션 (users, projects, items)')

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
    migrator = DatabaseMigrator(config, dry_run=args.dry_run)

    if args.table:
        # 특정 테이블만 마이그레이션
        migrator.connect_mysql()
        migrator.connect_postgres()

        if args.table == 'users':
            migrator.migrate_users()
        elif args.table == 'projects':
            migrator.migrate_projects()
        elif args.table == 'items':
            migrator.migrate_items()
        else:
            logger.error(f"알 수 없는 테이블: {args.table}")
            sys.exit(1)

        migrator.close_connections()
    else:
        # 전체 마이그레이션
        migrator.migrate_all()


if __name__ == '__main__':
    main()

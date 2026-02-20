# DATCO PMS 데이터 마이그레이션 가이드

원본 datco-web (MySQL) → datco-web-pms (PostgreSQL) 데이터 마이그레이션 가이드입니다.

## 목차
1. [개요](#개요)
2. [사전 준비](#사전 준비)
3. [마이그레이션 실행](#마이그레이션-실행)
4. [검증](#검증)
5. [롤백](#롤백)
6. [문제 해결](#문제-해결)

---

## 개요

### 마이그레이션 범위
- ✅ **사용자 데이터** (`g5_member` → `users` + `companies`)
- ✅ **프로젝트 데이터** (`g5_write_estimate` → `projects`)
- ✅ **아이템 데이터** (`datco_item` → `items`)
- ✅ **시방서 데이터** (`dotco_item`, `spec_admin_guide` → `specifications`)
- ✅ **견적 데이터** (`clie_estimate` → `estimates`)
- ✅ **계약 데이터** (`datco_contract` → `contracts`)
- ✅ **결제 데이터** (`sp_order`, `to_order` → `payments`)
- ✅ **첨부파일** (로컬 파일시스템 → MinIO)

### 데이터 매핑

#### 사용자 (Users)
```
MySQL (g5_member)          PostgreSQL (users)
────────────────────────   ──────────────────────
mb_id                   → (미사용)
mb_email                → email
mb_password             → hashed_password
mb_name                 → full_name
mb_hp                   → phone_number
mb_1 (회사명)            → companies.name (외래키)
mb_2 (사업자번호)        → companies.business_number
mb_3 (역할)              → role (admin/client/supplier)
mb_datetime             → created_at
```

#### 프로젝트 (Projects)
```
MySQL (g5_write_estimate)  PostgreSQL (projects)
────────────────────────   ──────────────────────
wr_1                    → project_number
wr_subject              → title
wr_content              → description
ca_name                 → status
mb_id                   → client_id (users 외래키)
ex_11                   → expected_completion_date
wr_datetime             → created_at
```

#### 아이템 (Items)
```
MySQL (datco_item)         PostgreSQL (items)
────────────────────────   ──────────────────────
item_num                → item_number
wr_1                    → project_id (projects 외래키)
item_name               → item_name
item_qty                → quantity
item_material           → material
item_size               → dimensions
item_weight             → weight
item_remark             → notes
item_regdate            → created_at
```

---

## 사전 준비

### 1. 시스템 요구사항
- Python 3.9 이상
- MySQL 클라이언트 (원본 DB 접근용)
- PostgreSQL 클라이언트
- MinIO (파일 스토리지)

### 2. Python 패키지 설치
```bash
cd /Users/bagjunheung/Dev/datco-web-pms

# 마이그레이션 전용 패키지 설치
pip install MySQLdb psycopg2-binary minio
```

### 3. 원본 데이터베이스 백업
```bash
# MySQL 백업
mysqldump -u root -p datco_old > backup_$(date +%Y%m%d).sql

# 백업 파일 압축
gzip backup_$(date +%Y%m%d).sql
```

### 4. 타겟 데이터베이스 준비
```bash
# PostgreSQL 초기화 (주의: 기존 데이터 삭제됨)
docker exec -it datco-postgres psql -U datco_user -d datco -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# 마이그레이션 스크립트 실행
docker exec -it datco-backend alembic upgrade head
```

### 5. MinIO 준비
```bash
# MinIO 서비스 시작
docker-compose up -d minio

# MinIO 콘솔 접속 (http://localhost:9001)
# - Access Key: minioadmin
# - Secret Key: minioadmin
```

### 6. 설정 파일 작성
```bash
cd scripts
cp migration_config.json.example migration_config.json

# migration_config.json 편집
nano migration_config.json
```

**migration_config.json 예시:**
```json
{
  "source": {
    "type": "mysql",
    "host": "localhost",
    "port": 3306,
    "user": "root",
    "password": "your_mysql_password",
    "database": "datco_old"
  },
  "target": {
    "type": "postgresql",
    "host": "localhost",
    "port": 5432,
    "user": "datco_user",
    "password": "datco_pass",
    "database": "datco"
  },
  "file_migration": {
    "source_path": "/path/to/datco-web/data/file",
    "minio_endpoint": "localhost:9000",
    "minio_access_key": "minioadmin",
    "minio_secret_key": "minioadmin",
    "bucket": "datco-files"
  }
}
```

---

## 마이그레이션 실행

### 단계 1: 테스트 실행 (Dry Run)
```bash
cd scripts

# 데이터 마이그레이션 테스트
python migrate_data.py --dry-run

# 파일 마이그레이션 테스트
python migrate_files.py --dry-run
```

**예상 출력:**
```
============================================================
DATCO PMS 데이터 마이그레이션 시작
============================================================
✓ MySQL 연결 성공: datco_old
✓ PostgreSQL 연결 성공: datco
============================================================
사용자 마이그레이션 시작
============================================================
조회된 사용자 수: 1,234
[DRY RUN] 실제 마이그레이션은 수행하지 않습니다
  - admin@datco.com (관리자)
  - client@abc.com (발주사)
  ...
```

### 단계 2: 데이터 마이그레이션 실행
```bash
# 전체 테이블 마이그레이션
python migrate_data.py

# 특정 테이블만 마이그레이션
python migrate_data.py --table users
python migrate_data.py --table projects
python migrate_data.py --table items
```

**예상 소요 시간:**
- 사용자: ~5분 (1,000명 기준)
- 프로젝트: ~10분 (5,000개 기준)
- 아이템: ~15분 (20,000개 기준)

### 단계 3: 파일 마이그레이션 실행
```bash
# 파일 마이그레이션
python migrate_files.py

# 진행률 확인
tail -f file_migration.log
```

**예상 소요 시간:**
- 파일 수에 따라 다름
- ~100MB/분 (로컬 네트워크 기준)

---

## 검증

### 1. 데이터 검증
```bash
# 마이그레이션 검증 실행
python verify_migration.py
```

**검증 항목:**
- ✅ 행 수 일치 여부
- ✅ 외래 키 무결성
- ✅ NULL 값 검증
- ✅ 중복 데이터 검증
- ✅ 샘플 데이터 일치

**예상 출력:**
```
============================================================
검증 결과
============================================================
✓ users: 1,234 (일치)
✓ projects: 5,123 (일치)
✓ items: 19,876 (일치)
✓ projects.client_id 외래 키 검증 통과
✓ items.project_id 외래 키 검증 통과
✓ 이메일 중복 없음
✓ 모든 검증 통과!
============================================================
```

### 2. 파일 검증
```bash
# 파일 마이그레이션 검증
python migrate_files.py --verify
```

### 3. 수동 검증
```bash
# PostgreSQL에서 데이터 확인
docker exec -it datco-postgres psql -U datco_user -d datco

# 사용자 수 확인
SELECT COUNT(*) FROM users;

# 프로젝트 수 확인
SELECT COUNT(*) FROM projects;

# 아이템 수 확인
SELECT COUNT(*) FROM items;

# 샘플 프로젝트 조회
SELECT p.project_number, p.title, u.email
FROM projects p
JOIN users u ON p.client_id = u.id
LIMIT 10;
```

---

## 롤백

### 데이터 롤백
```bash
# PostgreSQL 데이터 삭제
docker exec -it datco-postgres psql -U datco_user -d datco <<EOF
TRUNCATE users, companies, projects, items, specifications, estimates, contracts, payments CASCADE;
EOF

# 마이그레이션 재실행
python migrate_data.py
```

### 파일 롤백
```bash
# MinIO 버킷 삭제
docker exec -it datco-minio mc rb --force minio/datco-files

# 버킷 재생성
docker exec -it datco-minio mc mb minio/datco-files

# 파일 재업로드
python migrate_files.py
```

### 전체 롤백
```bash
# Docker 컨테이너 재시작
docker-compose down
docker-compose up -d

# 마이그레이션 전체 재실행
python migrate_data.py
python migrate_files.py
```

---

## 문제 해결

### 문제 1: MySQL 연결 실패
```
✗ MySQL 연결 실패: (2003, "Can't connect to MySQL server")
```

**해결:**
```bash
# MySQL 서비스 상태 확인
systemctl status mysql

# 방화벽 확인
sudo ufw status

# 설정 파일 확인
cat migration_config.json
```

### 문제 2: 외래 키 제약 위반
```
✗ 123개 프로젝트의 client_id가 잘못되었습니다
```

**해결:**
1. 사용자 마이그레이션 먼저 실행
2. 고아 데이터 확인 및 정리
```sql
-- MySQL에서 고아 데이터 조회
SELECT wr_1, mb_id
FROM g5_write_estimate
WHERE mb_id NOT IN (SELECT mb_id FROM g5_member WHERE mb_level >= 2);
```

### 문제 3: 파일 업로드 실패
```
✗ 파일 업로드 실패: Connection refused
```

**해결:**
```bash
# MinIO 서비스 확인
docker-compose ps minio

# MinIO 재시작
docker-compose restart minio

# 로그 확인
docker logs datco-minio
```

### 문제 4: 메모리 부족
```
MemoryError: Unable to allocate array
```

**해결:**
```python
# migrate_data.py에서 배치 크기 조정
# batch_size를 100 → 50으로 변경

for i in range(0, len(data), 50):  # 기존: 100
    batch = data[i:i+50]
    # ...
```

### 문제 5: 인코딩 오류
```
UnicodeDecodeError: 'utf-8' codec can't decode byte
```

**해결:**
```python
# MySQL 연결 시 charset 명시
self.mysql_conn = MySQLdb.connect(
    ...,
    charset='utf8mb4',  # ← 이미 설정됨
    use_unicode=True
)
```

---

## 성능 최적화 팁

### 1. 병렬 처리
```bash
# 테이블별로 병렬 실행
python migrate_data.py --table users &
python migrate_data.py --table projects &
python migrate_data.py --table items &

# 모든 작업 완료 대기
wait
```

### 2. 인덱스 비활성화
```sql
-- 마이그레이션 전
ALTER TABLE items DISABLE TRIGGER ALL;

-- 마이그레이션 후
ALTER TABLE items ENABLE TRIGGER ALL;
REINDEX TABLE items;
```

### 3. 배치 크기 조정
```json
{
  "options": {
    "batch_size": 500  // 기본값: 100
  }
}
```

---

## 체크리스트

### 마이그레이션 전
- [ ] 원본 데이터베이스 백업 완료
- [ ] PostgreSQL 스키마 초기화 완료
- [ ] MinIO 서비스 실행 중
- [ ] migration_config.json 설정 완료
- [ ] Python 패키지 설치 완료

### 마이그레이션 후
- [ ] 데이터 검증 통과 (verify_migration.py)
- [ ] 파일 검증 통과 (migrate_files.py --verify)
- [ ] 샘플 데이터 수동 확인
- [ ] 외래 키 무결성 확인
- [ ] 애플리케이션 동작 테스트

---

## 참고 자료
- [PostgreSQL 공식 문서](https://www.postgresql.org/docs/)
- [MinIO Python SDK](https://min.io/docs/minio/linux/developers/python/minio-py.html)
- [PROGRESS.md](../PROGRESS.md) - 전체 프로젝트 진행 상황

---

**작성일**: 2026-02-20
**버전**: 1.0.0
**작성자**: DATCO Development Team

# DATCO PMS - Project Management System

B2B 금형 거래 플랫폼 - Next.js + FastAPI + PostgreSQL 기반

## 프로젝트 개요

DATCO PMS는 발주사와 공급사 간의 프로젝트, 견적, 계약, 결제를 관리하는 B2B 플랫폼입니다.

### 주요 기능

- **인증 및 권한 관리**: JWT 기반 인증, 역할 기반 접근 제어 (발주사, 공급사, 관리자)
- **프로젝트 관리**: 프로젝트 생성, 수정, 삭제, 상태 추적
- **사양서 관리**: 부품 목록, 도면 파일 (2D/3D) 관리
- **견적 관리**: 견적 요청, 응답, 비교
- **계약 관리**: 전자 서명, 계약서 PDF 생성
- **결제 관리**: 선금, 기성, 기말 결제 추적
- **알림 시스템**: 실시간 알림

## 기술 스택

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand, React Query
- **Form**: React Hook Form + Zod

### Backend
- **Framework**: FastAPI
- **Language**: Python 3.11+
- **ORM**: SQLAlchemy 2.0
- **Database**: PostgreSQL 16
- **Cache**: Redis 7
- **Authentication**: JWT (python-jose)

### Infrastructure
- **Containerization**: Docker + Docker Compose
- **Reverse Proxy**: Nginx
- **File Storage**: MinIO (S3-compatible)

## 시작하기

### 필수 요구사항

- Docker Desktop 또는 Docker Engine
- Docker Compose v2.0+
- Git

### 설치 및 실행

1. **저장소 클론**
```bash
git clone <repository-url>
cd datco-web-pms
```

2. **환경 변수 설정**
```bash
# .env 파일이 이미 생성되어 있습니다
# 필요시 수정하세요
cat .env
```

3. **Docker Compose로 실행**
```bash
# 모든 서비스 시작
docker-compose up -d

# 로그 확인
docker-compose logs -f

# 특정 서비스 로그만 확인
docker-compose logs -f frontend
docker-compose logs -f backend
```

4. **서비스 접근**

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/api/docs
- **Nginx**: http://localhost
- **MinIO Console**: http://localhost:9001
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379

### 기본 계정

데이터베이스 초기화 시 다음 계정이 자동으로 생성됩니다:

| 역할 | 이메일 | 비밀번호 |
|------|--------|----------|
| 관리자 | admin@datco.com | admin123 |
| 발주사 | client@abc.com | admin123 |
| 공급사 | supplier@xyz.com | admin123 |

## 개발 가이드

### 디렉토리 구조

```
datco-web-pms/
├── frontend/              # Next.js 프론트엔드
│   ├── src/
│   │   ├── app/          # Next.js App Router 페이지
│   │   ├── components/   # React 컴포넌트
│   │   ├── lib/          # 유틸리티 및 API 클라이언트
│   │   └── types/        # TypeScript 타입 정의
│   ├── public/           # 정적 파일
│   ├── Dockerfile
│   └── package.json
│
├── backend/              # FastAPI 백엔드
│   ├── app/
│   │   ├── models/       # SQLAlchemy 모델
│   │   ├── schemas/      # Pydantic 스키마
│   │   ├── routers/      # API 라우터
│   │   ├── services/     # 비즈니스 로직
│   │   ├── core/         # 설정, 보안, DB
│   │   └── main.py       # FastAPI 앱
│   ├── alembic/          # DB 마이그레이션
│   ├── Dockerfile
│   └── requirements.txt
│
├── nginx/                # Nginx 리버스 프록시
│   ├── nginx.conf
│   └── Dockerfile
│
├── postgres/             # PostgreSQL 초기화
│   └── init.sql
│
├── docker-compose.yml    # Docker Compose 설정
├── .env                  # 환경 변수
└── README.md             # 이 파일
```

### 개발 명령어

#### Frontend

```bash
# 프론트엔드 컨테이너 접속
docker-compose exec frontend sh

# 패키지 설치
npm install

# 개발 서버 시작 (Hot Reload)
npm run dev

# 빌드
npm run build

# 린트
npm run lint
```

#### Backend

```bash
# 백엔드 컨테이너 접속
docker-compose exec backend bash

# 패키지 설치
pip install -r requirements.txt

# DB 마이그레이션 생성
alembic revision --autogenerate -m "message"

# DB 마이그레이션 적용
alembic upgrade head

# 테스트 실행
pytest

# 개발 서버 시작 (Hot Reload)
uvicorn app.main:app --reload
```

### 데이터베이스 관리

#### PostgreSQL 접속

```bash
# psql로 접속
docker-compose exec postgres psql -U datco_user -d datco

# 테이블 목록 확인
\dt

# 쿼리 실행
SELECT * FROM users;

# 종료
\q
```

#### 데이터베이스 백업

```bash
# 백업
docker-compose exec postgres pg_dump -U datco_user datco > backup.sql

# 복원
docker-compose exec -T postgres psql -U datco_user datco < backup.sql
```

### API 테스트

#### curl로 테스트

```bash
# 회원가입
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "full_name": "테스트 사용자",
    "role": "client"
  }'

# 로그인
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin@datco.com&password=admin123"

# 프로젝트 목록 조회 (인증 필요)
curl -X GET http://localhost:8000/api/projects \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Swagger UI로 테스트

http://localhost:8000/api/docs 에서 인터랙티브 API 문서를 확인하고 테스트할 수 있습니다.

## 배포

### 프로덕션 빌드

```bash
# 환경 변수 설정 (프로덕션용)
cp .env.example .env.production
# .env.production 파일 수정

# 프로덕션 모드로 빌드 및 실행
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 서비스 중지

```bash
# 모든 서비스 중지
docker-compose down

# 볼륨까지 삭제 (데이터 완전 삭제)
docker-compose down -v
```

## 트러블슈팅

### 포트 충돌

다른 서비스가 이미 포트를 사용 중인 경우 `.env` 파일에서 포트를 변경하세요.

```bash
FRONTEND_PORT=3001
BACKEND_PORT=8001
POSTGRES_PORT=5433
```

### 데이터베이스 연결 오류

```bash
# 컨테이너 재시작
docker-compose restart postgres backend

# 로그 확인
docker-compose logs postgres
```

### 프론트엔드 빌드 오류

```bash
# node_modules 삭제 후 재설치
docker-compose exec frontend rm -rf node_modules
docker-compose restart frontend
```

## 문서

- [API 문서](http://localhost:8000/api/docs)
- [PRD](./PRD_MIGRATION.md)
- [화면 목업](./MOCKUPS.md)
- [기존 프로젝트 가이드](../datco-web/claude.md)

## 라이선스

Private - DATCO

## 문의

개발팀에 문의해주세요.

---

**Last Updated**: 2026-02-13
**Version**: 1.0.0

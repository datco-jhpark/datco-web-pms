# DATCO PMS 배포 가이드

## 목차
1. [사전 준비](#사전-준비)
2. [프로덕션 환경 설정](#프로덕션-환경-설정)
3. [Docker 배포](#docker-배포)
4. [SSL 인증서 설정](#ssl-인증서-설정)
5. [데이터베이스 백업](#데이터베이스-백업)
6. [모니터링 및 로깅](#모니터링-및-로깅)
7. [문제 해결](#문제-해결)

---

## 사전 준비

### 시스템 요구사항

**최소 사양:**
- CPU: 2 cores
- RAM: 4GB
- Disk: 20GB SSD
- OS: Ubuntu 20.04 LTS 이상 또는 CentOS 7 이상

**권장 사양:**
- CPU: 4 cores
- RAM: 8GB
- Disk: 50GB SSD
- OS: Ubuntu 22.04 LTS

### 필수 소프트웨어

```bash
# Docker 설치
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Docker Compose 설치
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 설치 확인
docker --version
docker-compose --version
```

### 도메인 및 DNS 설정

1. **도메인 구매** (예: your-domain.com)
2. **DNS A 레코드 설정**:
   - `your-domain.com` → 서버 IP
   - `www.your-domain.com` → 서버 IP
   - `api.your-domain.com` → 서버 IP (선택사항)

---

## 프로덕션 환경 설정

### 1. 환경 변수 설정

```bash
cd /Users/bagjunheung/Dev/datco-web-pms

# .env.production.example을 복사
cp .env.production.example .env.production

# 환경 변수 편집
vi .env.production
```

**필수 변경 사항:**

```bash
# 강력한 비밀번호로 변경
POSTGRES_PASSWORD=여기에_강력한_비밀번호_입력
MINIO_ROOT_PASSWORD=여기에_강력한_비밀번호_입력
SECRET_KEY=$(openssl rand -hex 32)  # 64자 랜덤 문자열

# 도메인 설정
BACKEND_CORS_ORIGINS=["https://your-domain.com"]
NEXT_PUBLIC_API_URL=https://api.your-domain.com

# 이메일 설정
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
FROM_EMAIL=noreply@your-domain.com
```

### 2. 프로덕션용 Docker Compose

프로덕션 환경을 위한 별도의 docker-compose 파일 생성:

```bash
# docker-compose.prod.yml 생성
cat > docker-compose.prod.yml << 'EOF'
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: datco-postgres
    restart: always
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./postgres/init.sql:/docker-entrypoint-initdb.d/init.sql
    networks:
      - datco-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: datco-redis
    restart: always
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD:-}
    volumes:
      - redis_data:/data
    networks:
      - datco-network

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    container_name: datco-backend
    restart: always
    environment:
      DATABASE_URL: postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}
      REDIS_URL: redis://redis:6379/0
      SECRET_KEY: ${SECRET_KEY}
      BACKEND_CORS_ORIGINS: ${BACKEND_CORS_ORIGINS}
    volumes:
      - backend_uploads:/app/uploads
    depends_on:
      - postgres
      - redis
    networks:
      - datco-network

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
      args:
        NEXT_PUBLIC_API_URL: ${NEXT_PUBLIC_API_URL}
    container_name: datco-frontend
    restart: always
    networks:
      - datco-network

  nginx:
    image: nginx:alpine
    container_name: datco-nginx
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.prod.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
    depends_on:
      - frontend
      - backend
    networks:
      - datco-network

volumes:
  postgres_data:
  redis_data:
  backend_uploads:

networks:
  datco-network:
    driver: bridge
EOF
```

---

## Docker 배포

### 1. 프로덕션 이미지 빌드

```bash
# 프로덕션 환경으로 빌드
docker-compose -f docker-compose.prod.yml build

# 빌드 확인
docker images | grep datco
```

### 2. 서비스 시작

```bash
# 서비스 시작 (데몬 모드)
docker-compose -f docker-compose.prod.yml up -d

# 로그 확인
docker-compose -f docker-compose.prod.yml logs -f

# 서비스 상태 확인
docker-compose -f docker-compose.prod.yml ps
```

### 3. 초기 데이터베이스 설정

```bash
# 데이터베이스 마이그레이션 실행
docker exec datco-backend alembic upgrade head

# 관리자 계정 생성 (init.sql에서 자동 생성됨)
# 기본 계정: admin@datco.com / admin123
# 프로덕션에서는 반드시 비밀번호 변경 필요!
```

---

## SSL 인증서 설정

### Let's Encrypt 사용 (무료)

```bash
# Certbot 설치
sudo apt-get update
sudo apt-get install certbot

# 인증서 발급
sudo certbot certonly --standalone -d your-domain.com -d www.your-domain.com

# 인증서 파일 복사
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ./nginx/ssl/
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ./nginx/ssl/

# 권한 설정
sudo chmod 644 ./nginx/ssl/*.pem
```

### Nginx SSL 설정

```nginx
# nginx/nginx.prod.conf에 추가
server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # ... 나머지 설정
}

# HTTP to HTTPS 리다이렉트
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

### 인증서 자동 갱신

```bash
# Crontab에 추가
sudo crontab -e

# 매월 1일 새벽 3시에 인증서 갱신
0 3 1 * * certbot renew --quiet && docker-compose -f /path/to/docker-compose.prod.yml restart nginx
```

---

## 데이터베이스 백업

### 자동 백업 스크립트

```bash
# scripts/backup.sh 생성
cat > scripts/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/var/backups/datco"
DATE=$(date +%Y%m%d_%H%M%S)
FILENAME="datco_backup_${DATE}.sql.gz"

# 백업 디렉토리 생성
mkdir -p $BACKUP_DIR

# PostgreSQL 백업
docker exec datco-postgres pg_dump -U datco_user datco | gzip > "${BACKUP_DIR}/${FILENAME}"

# 30일 이상 된 백업 삭제
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

echo "Backup completed: ${FILENAME}"
EOF

# 실행 권한 부여
chmod +x scripts/backup.sh

# Crontab에 추가 (매일 새벽 2시)
crontab -e
0 2 * * * /path/to/scripts/backup.sh >> /var/log/datco-backup.log 2>&1
```

### 수동 백업

```bash
# 백업
docker exec datco-postgres pg_dump -U datco_user datco > backup.sql

# 복원
docker exec -i datco-postgres psql -U datco_user datco < backup.sql
```

---

## 모니터링 및 로깅

### Docker 로그 관리

```bash
# 로그 확인
docker-compose -f docker-compose.prod.yml logs -f backend
docker-compose -f docker-compose.prod.yml logs -f frontend

# 로그 제한 설정 (docker-compose.yml에 추가)
services:
  backend:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 헬스 체크

```bash
# 서비스 상태 확인
curl https://api.your-domain.com/api/health

# 응답 예시
# {"status":"healthy","version":"1.0.0"}
```

---

## 문제 해결

### 컨테이너가 시작하지 않을 때

```bash
# 로그 확인
docker-compose -f docker-compose.prod.yml logs backend

# 컨테이너 재시작
docker-compose -f docker-compose.prod.yml restart backend

# 컨테이너 재생성
docker-compose -f docker-compose.prod.yml up -d --force-recreate backend
```

### 데이터베이스 연결 오류

```bash
# PostgreSQL 상태 확인
docker exec datco-postgres pg_isready -U datco_user

# 연결 테스트
docker exec -it datco-postgres psql -U datco_user -d datco
```

### 디스크 공간 부족

```bash
# Docker 이미지/컨테이너 정리
docker system prune -a

# 볼륨 확인
docker volume ls

# 사용하지 않는 볼륨 삭제
docker volume prune
```

---

## 보안 체크리스트

- [ ] 모든 기본 비밀번호 변경
- [ ] SSL/TLS 인증서 설정
- [ ] 방화벽 설정 (UFW)
- [ ] SSH 키 기반 인증 설정
- [ ] 불필요한 포트 차단
- [ ] 정기 백업 설정
- [ ] 로그 모니터링 설정
- [ ] 보안 업데이트 자동화

---

## 성능 최적화

### PostgreSQL 튜닝

```sql
-- postgresql.conf
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 4MB
min_wal_size = 1GB
max_wal_size = 4GB
```

### Redis 튜닝

```conf
# redis.conf
maxmemory 256mb
maxmemory-policy allkeys-lru
```

---

## 문의

배포 관련 문의사항은 DATCO 기술 지원팀으로 연락 주시기 바랍니다.

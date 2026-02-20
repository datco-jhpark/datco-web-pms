# DATCO PMS - 빠른 시작 가이드

> 💡 새 세션을 시작할 때 이 파일을 참고하세요

---

## 🚀 서비스 시작

```bash
cd /Users/bagjunheung/Dev/datco-web-pms

# Docker 서비스 시작
docker-compose up -d

# 상태 확인
docker-compose ps
```

---

## 🌐 접속 정보

- **프론트엔드**: http://localhost:3000
- **백엔드 API**: http://localhost:8000
- **API 문서**: http://localhost:8000/docs
- **MinIO**: http://localhost:9001

### 테스트 계정
- **관리자**: admin@datco.com / admin123
- **발주사**: client@company.com / client123
- **공급사**: supplier@company.com / supplier123

---

## 📝 Claude Code 시작하기

### 이어서 작업하기
```
"PROGRESS.md 읽고 계속 진행해주세요"
```

### 작업 확인
```
"/tasks"  또는  "현재 작업 상태 알려줘"
```

---

## 🛠️ 자주 사용하는 명령어

### 로그 확인
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 재시작
```bash
docker-compose restart backend
docker-compose restart frontend
```

### 데이터베이스 접속
```bash
docker exec -it datco-postgres psql -U datco_user -d datco
```

---

## 📚 주요 문서

| 파일 | 용도 |
|------|------|
| **PROGRESS.md** | 📍 진행상황 및 작업 계획 (메인 문서) |
| AGENTS.md | 📘 원본 PHP 분석 |
| FEATURE_COMPARISON.md | 📊 기능 비교표 |
| SYSTEM_OVERVIEW.md | 🏭 시스템 개요 |

---

**준비 완료!** 이제 Claude Code에서 `"PROGRESS.md 읽고 계속 진행해주세요"`라고 시작하세요! 🎉

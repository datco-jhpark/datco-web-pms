# DATCO PMS - 상세 분석 및 마이그레이션 문서

**최종 업데이트**: 2025-02-13
**작성자**: Claude Code Assistant
**분석 상태**: ✅ 완료

---

## 📋 프로젝트 개요

**DATCO PMS**는 B2B 금형 제조 중개 플랫폼으로, 발주사와 공급사를 연결하는 프로젝트 관리 시스템입니다.

### 핵심 가치
- 발주사: 금형 제작이 필요한 완성차 업체 및 부품사
- 공급사: 금형을 제작하는 전문 업체
- DATCO: 중개 플랫폼 운영사 (관리자)

### 주요 프로세스
```
발주사 견적 요청 → 공급사 견적 제출 → 관리자 확정
→ 계약 체결 (3자 서명) → 제작 진행 → 결제 (착수금/중도금/잔금)
→ 납품 → 검수 → 프로젝트 마감
```

---

## 🔄 마이그레이션 상태

### ⚠️ **결론: 부분 마이그레이션 (약 10% 완료)**

| 구분 | 원본 (datco-web) | 현재 (datco-web-pms) | 구현률 |
|------|-----------------|---------------------|--------|
| **위치** | `/Users/bagjunheung/Dev/datco-web` | `/Users/bagjunheung/Dev/datco-web-pms` | - |
| **기술** | PHP (그누보드 5) + MySQL + jQuery | Next.js 14 + FastAPI + PostgreSQL | - |
| **인증** | PHP 세션 | JWT ✅ | 100% |
| **회원관리** | ✅ 완전 구현 | ⚠️ 기본만 | 30% |
| **프로젝트** | ✅ 완전 구현 | ❌ 미구현 | 0% |
| **아이템** | ✅ 완전 구현 | ❌ 미구현 | 0% |
| **시방서** | ✅ 완전 구현 (닷코+공급사) | ❌ 미구현 | 0% |
| **견적** | ✅ 완전 구현 | ❌ 미구현 | 0% |
| **계약** | ✅ 완전 구현 (3자 서명) | ❌ 미구현 | 0% |
| **결제** | ✅ 완전 구현 (3단계) | ❌ 미구현 | 0% |
| **알림** | ✅ 이메일/SMS | ❌ 미구현 | 0% |
| **파일** | ✅ 로컬 저장소 | ⚠️ MinIO만 준비 | 10% |

---

## 📊 원본 프로젝트 상세 분석

### 1. 핵심 기능 맵

#### 1.1 프로젝트 관리
```
g5_write_estimate (프로젝트/견적요청서)
├── wr_1 (프로젝트 번호) - 핵심 PK
├── wr_subject (프로젝트명)
├── mb_id (발주사 ID)
├── wr_2 (상태: 견적요청중/견적완료/서명완료)
└── project_close_status (마감상태: active/close_requested/closed)

datco_item (아이템/품목)
├── item_num (아이템 관리번호) - PK
├── wr_1 (프로젝트 번호) - FK
├── di_name (품명)
├── di_num (품번)
├── di_comple (확정된 견적 ID)
├── di_schedule (견적 마감 시간)
└── item_close_state (마감상태)
```

**핵심 파일**:
- `ajax_common.php` (94KB) - 아이템 CRUD, 공급사 관리
- `ajax_common2.php` (95KB) - 아이템 추가, 견적 확정
- `ajax_common3.php` (48KB) - 프로젝트/아이템 마감

#### 1.2 시방서 관리 (Specification)

```
specification (닷코 시방서)
├── sp_no (시방서 번호 = item_num)
├── sp_pro (프로젝트)
├── sp_pno (파트넘버)
├── sp_mth (소재두께)
├── sp_Lside, sp_Sside (장변, 단변)
├── sp_ea (EA중량)
├── sp_cvt (CVT)
├── sp_opname (공정명 - JSON)
├── sp_op (공정 설비사양 - JSON)
├── sp_img (이미지 배열 - JSON)
└── sp_struc1~27 (구조 정보)

suppl_specification (공급사 시방서)
├── item_num (아이템 번호)
├── mb_no (공급사 번호)
├── ss_mth, ss_Lside, ss_Sside (소재 정보)
├── ss_opname, ss_op (공정 정보 - JSON)
└── ss_price (견적 금액)
```

**핵심 파일**:
- `Add_specification_view.php` - 시방서 조회
- `Add_specification_write.php` - 시방서 작성/수정
- `specification_update.php` - 시방서 처리

**핵심 로직**:
```php
// 공정 정보 JSON 처리
$sp_opname = json_encode($sp_opname, JSON_UNESCAPED_UNICODE);
$sp_count = count(array_filter(json_decode($sp_opname)));

// 이미지 배열 JSON 저장
$img_arr = array($sp_img1, $sp_img2, ...);
$img_arr_text = json_encode($img_arr, JSON_UNESCAPED_UNICODE);
```

#### 1.3 견적 관리

```
dotco_estimate (견적서)
├── wr_1 (프로젝트 번호)
├── mb_no (공급사 번호)
├── es_num (견적서 번호)
├── es_item (아이템 번호들)
└── es_state (상태)

suppl_estimate (공급사 견적서)
├── item_num (아이템 번호)
├── mb_no (공급사 번호)
├── se_type (견적서 타입: cp=자사양식, dc=닷코양식)
├── se_state (상태: 견적요청중/확정/재요청)
├── se_edate (견적일자)
├── se_sdate (샘플 입고일)
├── se_gdate (금형 완료일)
└── se_sayu (재요청 사유)
```

**핵심 파일**:
- `ajax.estimate.php` - 견적 AJAX 처리
- `estimate.php` - 견적서 출력
- `estimate_update.php` - 견적서 저장

**견적 확정 로직** (ajax_common2.php - dotco_comple_ok):
```php
// 1. 공급사 시방서 → 닷코 시방서 병합
UPDATE specification SET
    sp_Lside = '{$se['ss_Lside']}',
    sp_Sside = '{$se['ss_Sside']}',
    sp_mth = '{$se['ss_mth']}',
    sp_ea = '{$se['ss_ea']}',
    sp_cvt = '{$se['ss_cvt']}',
    sp_opname = '{$se['ss_opname']}',
    sp_op = '{$se['ss_op']}'
WHERE sp_no = '{$item_num}';

// 2. 결제 정보 자동 계산
$total_price = $ss_price * 1.1; // 부가세 포함
$down_payment = $total_price * 0.3;  // 착수금 30%
$mid_payment = $total_price * 0.4;   // 중도금 40%
$balance = $total_price * 0.3;       // 잔금 30%

// 3. 아이템 상태 변경
UPDATE datco_item SET
    di_comple = '{$se_idx}',
    state = '착수금대기'
WHERE item_num = '{$item_num}';
```

#### 1.4 계약 관리

```
datco_contract_state (계약 상태)
├── wr_1 (프로젝트 번호)
├── wr_id (견적 요청서 ID)
├── supplier_id (공급사 ID)
├── client_contract_date (발주사 서명 일시)
├── supplier_contract_date (공급사 서명 일시)
├── admin_contract_date (관리자 서명 일시)
├── rewrite_requested (재작성 요청)
└── is_rewritten (재작성 완료)

supply_request (공급 요청)
├── wr_1 (프로젝트 번호)
├── item_num (아이템 번호)
├── mb_id (공급사 번호)
└── state (상태: 계약대기/계약완료)
```

**핵심 파일**:
- `ajax_submit_contract.php` - 계약서 제출/서명 (핵심!)
- `ajax_contract_check.php` - 계약서 확인
- `client_contract.php` - 발주사 계약서
- `supplier_contract.php` - 공급사 계약서

**3자 서명 프로세스**:
```
1. 발주사 계약서 작성 및 서명
   ↓ client_contract_date 기록
   ↓ 계약서 HTML 저장 (/data/contract/{wr_1}/{supplier_id}.html)
   ↓ supply_request.state → '계약대기'

2. 공급사 서명
   ↓ supplier_contract_date 기록
   ↓ supply_request.state → '계약완료'

3. 관리자 최종 서명
   ↓ admin_contract_date 기록
   ↓ datco_payments 자동 생성 (착수금/중도금/잔금)
   ↓ 이메일/SMS 발송
   ↓ 웹 알림 발송
```

#### 1.5 결제 관리

```
datco_payments (결제 정보)
├── wr_1 (프로젝트 번호)
├── item_num (아이템 번호)
├── supply_mb_id (공급사 ID)
├── payment_type (착수금/중도금/잔금)
├── payment_price (결제 금액)
├── deposit_file (입금증 파일)
├── deposit_date (입금일자)
├── client_confirm (발주사 확인)
├── supplier_confirm (공급사 확인)
└── reg_date (등록일시)
```

**핵심 파일**:
- `ajax_upload_payment_deposit.php` - 입금증 업로드
- `ajax_update_deposit_date.php` - 입금일자 업데이트
- `ajax_update_client_confirm.php` - 발주사 확인
- `ajax_update_supplier_confirm.php` - 공급사 확인
- `ajax_payment_deposit_description.php` - 입금 설명

**결제 금액 자동 계산** (관리자 계약 서명 시):
```php
$total_price = $ss_price * 1.1; // 부가세 포함

// 3개 레코드 INSERT
INSERT INTO datco_payments VALUES
    ('{$wr_1}', '{$item_num}', '{$supplier_id}', '착수금', $total_price * 0.3),
    ('{$wr_1}', '{$item_num}', '{$supplier_id}', '중도금', $total_price * 0.4),
    ('{$wr_1}', '{$item_num}', '{$supplier_id}', '잔금', $total_price * 0.3);
```

#### 1.6 생산 정보 관리

```
lmd_info (생산 정보)
├── mb_id (회원 ID)
├── pd_place (생산처)
├── pd_line (생산 라인)
├── head_press (HEAD PRESS - JSON)
├── clamping (클램핑 방법)
├── dieheight (다이하이트)
├── location_type (위치 타입)
└── line_image (생산 라인 이미지)

lmd_info_files (생산 정보 파일)
├── lmd_info_id (생산 정보 ID)
├── bf_source (원본 파일명)
├── bf_file (저장 파일명)
└── bf_datetime (업로드 일시)
```

**핵심 파일**:
- `ajax.estimate.php` - 생산 정보 CRUD

---

## 🏗️ 현재 프로젝트 구조 (datco-web-pms)

### 구현된 것 ✅

#### Backend (FastAPI)

**데이터베이스 모델** (`backend/app/models/`)
```python
# user.py
- User: 사용자 (id, email, password_hash, role, company_id)
- Company: 회사 (id, name, business_number, type)

# project.py
- Project: 프로젝트 (id, project_number, title, client_id, status)
- Specification: 사양서 (id, project_id, version, content)
- Item: 품목 (id, specification_id, item_number, quantity)
- Estimate: 견적 (id, project_id, supplier_id, total_amount, status)
- EstimateItem: 견적 품목 (id, estimate_id, item_id, unit_price)
- Contract: 계약 (id, project_id, estimate_id, contract_number)
- Payment: 결제 (id, contract_id, payment_type, amount, status)
- Notification: 알림 (id, user_id, type, title, content)
```

**API 라우터** (`backend/app/routers/`)
```python
- auth.py: 로그인 ✅ (POST /api/auth/login)
- users.py: 사용자 관리 (미구현)
- projects.py: 프로젝트 관리 (미구현)
- estimates.py: 견적 관리 (미구현)
- contracts.py: 계약 관리 (미구현)
- payments.py: 결제 관리 (미구현)
```

**데이터베이스** (`postgres/init.sql`)
```sql
✅ users, companies 테이블
✅ projects, specifications, items 테이블
✅ estimates, estimate_items 테이블
✅ contracts, payments 테이블
✅ notifications, audit_logs 테이블
✅ Enum 타입 (user_role, project_status, estimate_status, etc.)
✅ 샘플 데이터 (admin, client, supplier)
```

#### Frontend (Next.js)

**구현된 페이지** (`frontend/src/app/`)
```
✅ / (홈페이지 - 랜딩)
✅ /login (로그인 페이지)
✅ /dashboard (대시보드 - 2025-02-13 추가)
```

**미구현 페이지**
```
❌ /register (회원가입)
❌ /projects (프로젝트 목록)
❌ /projects/new (프로젝트 생성)
❌ /projects/:id (프로젝트 상세)
❌ /projects/:id/specifications (사양서 관리)
❌ /projects/:id/estimates (견적 관리)
❌ /contracts (계약 목록)
❌ /contracts/:id (계약 상세)
❌ /payments (결제 관리)
❌ /mypage (마이페이지)
```

### 미구현된 것 ❌

#### 핵심 비즈니스 로직

1. **프로젝트 생성 워크플로우**
   - 프로젝트 생성
   - 아이템 추가 (품명, 품번, 사진, 도면)
   - 시방서 작성 (닷코 시방서)
   - 공급사 선택 및 견적 요청 발송

2. **견적 워크플로우**
   - 공급사 견적서 작성 (자사 양식 / 닷코 양식)
   - 공급사 시방서 작성
   - 관리자 견적 검토 및 확정
   - 시방서 병합 로직
   - 결제 정보 자동 계산

3. **계약 워크플로우**
   - 계약서 템플릿 생성
   - 계약서 HTML 생성
   - 3자 서명 (발주사 → 공급사 → 관리자)
   - 계약서 PDF 저장
   - 결제 정보 자동 생성

4. **결제 워크플로우**
   - 결제 요청 (착수금/중도금/잔금)
   - 입금증 업로드
   - 발주사/공급사 입금 확인
   - 결제 완료 처리

5. **프로젝트 마감**
   - 아이템별 마감 요청
   - 발주사 마감 승인/거절
   - 프로젝트 자동 마감

#### 추가 기능

- ❌ 파일 업로드/다운로드 (도면, 계약서, 입금증)
- ❌ 3D 뷰어 (Three.js)
- ❌ 이메일/SMS 알림
- ❌ 실시간 알림 (WebSocket)
- ❌ 검색 기능
- ❌ 통계 대시보드
- ❌ 엑셀 내보내기

---

## 📋 기능 비교표

| 기능 | 원본 PHP | 현재 Next.js+FastAPI | 구현 필요 |
|------|---------|---------------------|----------|
| **인증** | | | |
| 로그인 | ✅ | ✅ | - |
| 회원가입 | ✅ | ❌ | 필수 |
| 소셜 로그인 | ❌ | ❌ | 선택 |
| 비밀번호 찾기 | ✅ | ❌ | 필수 |
| **프로젝트** | | | |
| 프로젝트 생성 | ✅ | ❌ | 필수 |
| 프로젝트 목록 | ✅ | ❌ | 필수 |
| 프로젝트 상세 | ✅ | ❌ | 필수 |
| 프로젝트 마감 | ✅ | ❌ | 필수 |
| **아이템** | | | |
| 아이템 추가 | ✅ | ❌ | 필수 |
| 아이템 수정 | ✅ | ❌ | 필수 |
| 아이템 삭제 | ✅ | ❌ | 필수 |
| 아이템 마감 | ✅ | ❌ | 필수 |
| **시방서** | | | |
| 닷코 시방서 작성 | ✅ | ❌ | 필수 |
| 공급사 시방서 작성 | ✅ | ❌ | 필수 |
| 시방서 병합 | ✅ | ❌ | 필수 |
| 도면 업로드 | ✅ | ❌ | 필수 |
| 3D 뷰어 | ✅ | ❌ | 선택 |
| **견적** | | | |
| 견적 요청 | ✅ | ❌ | 필수 |
| 견적서 작성 | ✅ | ❌ | 필수 |
| 견적 확정 | ✅ | ❌ | 필수 |
| 견적 비교 | ✅ | ❌ | 필수 |
| 재견적 요청 | ✅ | ❌ | 선택 |
| **계약** | | | |
| 계약서 생성 | ✅ | ❌ | 필수 |
| 전자 서명 (3자) | ✅ | ❌ | 필수 |
| 계약서 PDF | ✅ | ❌ | 필수 |
| 계약 재작성 | ✅ | ❌ | 선택 |
| **결제** | | | |
| 결제 정보 생성 | ✅ | ❌ | 필수 |
| 입금증 업로드 | ✅ | ❌ | 필수 |
| 입금 확인 | ✅ | ❌ | 필수 |
| 결제 내역 | ✅ | ❌ | 필수 |
| **알림** | | | |
| 이메일 알림 | ✅ | ❌ | 필수 |
| SMS 알림 | ✅ | ❌ | 선택 |
| 웹 알림 | ✅ | ❌ | 필수 |
| **기타** | | | |
| 파일 업로드 | ✅ | ❌ | 필수 |
| 검색 | ✅ | ❌ | 필수 |
| 통계 | ✅ | ❌ | 선택 |

---

## 🚀 마이그레이션 로드맵

### Phase 1: 핵심 기능 (필수) - 2개월

#### Week 1-2: 프로젝트 관리
- [ ] 프로젝트 CRUD API
- [ ] 프로젝트 목록 페이지
- [ ] 프로젝트 생성 페이지
- [ ] 프로젝트 상세 페이지

#### Week 3-4: 아이템 관리
- [ ] 아이템 CRUD API
- [ ] 아이템 추가/수정/삭제 UI
- [ ] 파일 업로드 (도면, 사진)
- [ ] MinIO 연동

#### Week 5-6: 시방서 관리
- [ ] 시방서 CRUD API
- [ ] 닷코 시방서 작성 페이지
- [ ] 공급사 시방서 작성 페이지
- [ ] 시방서 병합 로직

#### Week 7-8: 견적 관리
- [ ] 견적 CRUD API
- [ ] 견적 요청 생성
- [ ] 견적서 작성 (공급사)
- [ ] 견적 확정 로직
- [ ] 결제 정보 자동 계산

### Phase 2: 계약 및 결제 - 1개월

#### Week 9-10: 계약 관리
- [ ] 계약 CRUD API
- [ ] 계약서 템플릿 생성
- [ ] 전자 서명 (Canvas)
- [ ] 계약서 PDF 생성
- [ ] 3자 서명 워크플로우

#### Week 11-12: 결제 관리
- [ ] 결제 CRUD API
- [ ] 입금증 업로드
- [ ] 입금 확인 기능
- [ ] 결제 내역 조회

### Phase 3: 추가 기능 - 1개월

#### Week 13-14: 알림 시스템
- [ ] 이메일 발송 (SMTP)
- [ ] 웹 알림 (실시간)
- [ ] SMS 발송 (선택)

#### Week 15-16: 기타 기능
- [ ] 검색 기능
- [ ] 회원가입
- [ ] 비밀번호 찾기
- [ ] 마이페이지
- [ ] 통계 대시보드

---

## 🔧 기술 부채 및 개선 사항

### 보안
- [ ] SQL Injection 방지 (SQLAlchemy ORM 사용 ✅)
- [ ] XSS 방지 (React 사용 ✅)
- [ ] CSRF 방지
- [ ] 파일 업로드 검증 강화
- [ ] API Rate Limiting

### 성능
- [ ] Redis 캐싱 활용
- [ ] Database 인덱스 최적화
- [ ] 이미지 최적화 (WebP, lazy loading)
- [ ] API 응답 캐싱

### 코드 품질
- [ ] 단위 테스트 (pytest, Jest)
- [ ] E2E 테스트 (Playwright)
- [ ] API 문서 자동화 (FastAPI Swagger ✅)
- [ ] 타입 안정성 (TypeScript ✅, Pydantic ✅)

---

## 📝 수정 이력

### 2025-02-13
- ✅ 원본 PHP 프로젝트 상세 분석 완료
- ✅ 현재 구현 상태 비교 완료
- ✅ 기능 비교표 작성
- ✅ 마이그레이션 로드맵 작성
- ✅ start.sh line ending 수정
- ✅ Python 패키지 의존성 수정
- ✅ SQLAlchemy 모델 오류 수정
- ✅ bcrypt 버전 호환성 해결
- ✅ 데이터베이스 비밀번호 해시 수정
- ✅ /dashboard 페이지 추가

---

## 🎯 다음 단계

### 즉시 할 일
1. **Phase 1 시작**: 프로젝트 관리 기능 구현
2. **DB 마이그레이션**: MySQL → PostgreSQL 데이터 이전 (필요시)
3. **파일 마이그레이션**: 기존 파일 → MinIO 이전

### 검토 필요
1. **PRD 문서 검토**: `/Users/bagjunheung/Dev/datco-web/PRD_MIGRATION.md`
2. **MOCKUPS 검토**: `/Users/bagjunheung/Dev/datco-web/MOCKUPS.md`
3. **원본 데이터베이스 스키마 추출**: MySQL dump

---

## 📞 참고 자료

- **원본 프로젝트**: `/Users/bagjunheung/Dev/datco-web/datco/`
- **PRD 문서**: `/Users/bagjunheung/Dev/datco-web/PRD_MIGRATION.md`
- **현재 프로젝트**: `/Users/bagjunheung/Dev/datco-web-pms/`
- **API 문서**: http://localhost:8000/api/docs

---

*마지막 업데이트: 2025-02-13 06:30 KST*
*분석자: Claude Code Assistant (Sonnet 4.5)*

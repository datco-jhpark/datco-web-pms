# DATCO PMS 기능 비교 분석
## 원본 PHP 시스템 vs 신규 Next.js/FastAPI 시스템

작성일: 2026-02-15

---

## 📊 전체 진행률 요약

| 카테고리 | 구현 완료 | 미구현 | 진행률 |
|---------|----------|--------|--------|
| 핵심 사용자 관리 | ✅ | ⚠️ | 70% |
| 프로젝트 관리 | ✅ | ⚠️ | 85% |
| 견적 시스템 | ✅ | ⚠️ | 80% |
| 시방서 관리 | ✅ | ⚠️ | 75% |
| 계약 관리 | ✅ | ⚠️ | 80% |
| 결제 관리 | ✅ | ⚠️ | 75% |
| 알림/통지 | ❌ | ❌ | 0% |
| 클레임/AS 관리 | ❌ | ❌ | 0% |
| 어드민 기능 | ⚠️ | ⚠️ | 50% |
| 파일 관리 | ✅ | ⚠️ | 70% |
| **전체** | - | - | **65%** |

**범례**: ✅ 구현 완료 | ⚠️ 부분 구현 | ❌ 미구현

---

## 1. 사용자 관리 (User Management) - 70%

### ✅ 구현된 기능

#### 원본 시스템
- `g5_member` 테이블 기반 사용자 관리
- 3가지 역할: admin, client, supplier
- 이메일 기반 인증
- 세션 기반 로그인

#### 신규 시스템
```python
# backend/app/models/user.py
class User(Base):
    __tablename__ = "users"
    id = Column(UUID, primary_key=True)
    email = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False)  # admin/client/supplier
    hashed_password = Column(String, nullable=False)
```

**구현 완료**:
- ✅ JWT 기반 인증 (`/api/auth/login`, `/api/auth/register`)
- ✅ OAuth2 Password Bearer 토큰
- ✅ 역할 기반 접근 제어 (RBAC)
- ✅ 현재 사용자 조회 (`/api/users/me`)
- ✅ 사용자 정보 수정 (`PATCH /api/users/me`)

### ❌ 미구현 기능

1. **확장 사용자 정보**
   - 원본: `member_info` 테이블 (등급, 제품 카테고리, 평가 점수)
   - 현재: 기본 정보만 (email, name, role)

2. **프로젝트 매니저 할당**
   - 원본: `member_pj_manager` 테이블
   - 현재: 미구현

3. **IP 기반 접근 제어**
   - 원본: IP 화이트리스트/블랙리스트
   - 현재: 미구현

4. **이메일 인증**
   - 원본: 이메일 인증 요구 옵션
   - 현재: 미구현

5. **소셜 로그인**
   - 원본: 없음
   - 현재: 미구현 (확장 가능)

### 📝 권장사항
- [ ] `UserProfile` 모델 추가 (회사명, 전화번호, 주소 등)
- [ ] 이메일 인증 플로우 구현
- [ ] 비밀번호 재설정 기능
- [ ] 사용자 등급/평가 시스템

---

## 2. 프로젝트 관리 (Project Management) - 85%

### ✅ 구현된 기능

#### 원본 시스템
```php
// g5_write_estimate 테이블
- wr_id (프로젝트 ID)
- wr_subject (제목)
- wr_content (설명)
- wr_1 (프로젝트 번호)
- wr_datetime (생성일)
```

#### 신규 시스템
```python
# backend/app/models/project.py
class Project(Base):
    __tablename__ = "projects"
    id = Column(UUID, primary_key=True)
    project_number = Column(String, unique=True)  # AUTO-GEN
    title = Column(String, nullable=False)
    description = Column(Text)
    status = Column(Enum(ProjectStatus))
    client_id = Column(UUID, ForeignKey("users.id"))
    expected_completion_date = Column(Date)
```

**구현 완료**:
- ✅ 프로젝트 생성/조회/수정/삭제 (CRUD)
- ✅ 프로젝트 상태 관리 (PREPARING → ESTIMATING → DEVELOPING → SHIPPING → COMPLETED)
- ✅ 자동 프로젝트 번호 생성 (PRJ-20260215-001)
- ✅ 클라이언트별 프로젝트 필터링
- ✅ 공급사별 참여 프로젝트 조회
- ✅ 상태별 필터링
- ✅ 페이지네이션 (12개/페이지)
- ✅ 프로젝트 상세 조회 (탭 기반 UI)

**프론트엔드**:
- ✅ 프로젝트 목록 페이지 (`/projects`)
- ✅ 프로젝트 상세 페이지 (`/projects/[id]`)
- ✅ 프로젝트 생성 페이지 (`/projects/new`)
- ✅ 상태별 필터링 UI
- ✅ 카드 형식 목록 디스플레이

### ⚠️ 부분 구현

1. **프로젝트 워크플로우 상태**
   - 원본: 8개 상태 (준비중, 견적중, 계약완료, 개발중, 출하중, 완료, 취소됨, 재요청)
   - 현재: 7개 상태 (재요청 미포함)

2. **프로젝트 일정 관리**
   - 원본: `schedule` 테이블, `tmc_month` (월별 생산 캘린더)
   - 현재: `expected_completion_date`만 존재

### ❌ 미구현 기능

1. **프로젝트 타임라인/스케줄**
   - 마일스톤 추적 없음
   - 간트 차트 없음

2. **프로젝트 만족도 조사**
   - 원본: `datco_satisfaction` 테이블
   - 현재: 미구현

3. **프로젝트 복사/템플릿**
   - 원본: 재요청 기능
   - 현재: 미구현

### 📝 권장사항
- [x] 프로젝트 목록 페이지네이션 (완료)
- [ ] 프로젝트 검색 기능
- [ ] 프로젝트 타임라인 뷰
- [ ] 프로젝트 템플릿 기능

---

## 3. 아이템 관리 (Item Management) - 85%

### ✅ 구현된 기능

#### 원본 시스템
```sql
-- datco_item 테이블
item_num (품번), item_name (품명), item_material (재질),
item_width, item_height, item_depth (치수),
item_weight, item_ea_weight (무게)
```

#### 신규 시스템
```python
class Item(Base):
    __tablename__ = "items"
    id = Column(UUID, primary_key=True)
    project_id = Column(UUID, ForeignKey("projects.id"))
    item_number = Column(String, unique=True)  # AUTO-GEN
    item_name = Column(String, nullable=False)
    material = Column(String)
    width = Column(Numeric(10, 2))
    height = Column(Numeric(10, 2))
    depth = Column(Numeric(10, 2))
    weight = Column(Numeric(10, 2))
    quantity = Column(Integer, default=1)
    unit_price = Column(Numeric(12, 2))
```

**구현 완료**:
- ✅ 아이템 생성/조회/수정/삭제
- ✅ 프로젝트별 아이템 목록
- ✅ 자동 품번 생성 (ITEM-20260215-001)
- ✅ 치수 및 무게 정보
- ✅ 재질 정보
- ✅ 수량 및 단가 관리
- ✅ 사진 업로드 (primary/secondary)
- ✅ 도면 업로드 (2D/3D)

**프론트엔드**:
- ✅ 아이템 목록 탭
- ✅ 아이템 추가 폼
- ✅ 아이템 수정 기능
- ✅ 파일 업로드 UI

### ⚠️ 부분 구현

1. **아이템 상세 필드**
   - 원본: ASSY 품번, E/O 번호, U/S 정보, 블록 사이즈
   - 현재: 기본 필드만

2. **아이템 댓글**
   - 원본: `item_comment` 테이블
   - 현재: 미구현

### ❌ 미구현 기능

1. **조립 정보**
   - 원본: `assembly_file` 테이블
   - 현재: 미구현

2. **아이템 버전 관리**
   - ECR/ECO 기능 없음

### 📝 권장사항
- [ ] 아이템 상세 필드 확장
- [ ] 아이템 댓글 시스템
- [ ] 아이템 버전 히스토리

---

## 4. 시방서 관리 (Specification Management) - 75%

### ✅ 구현된 기능

#### 원본 시스템
```sql
-- specification 테이블 (61개 컬럼)
- 기술 사양
- 2D/3D 도면
- 모델 파일 (OBJ, STL, STP, STEP, CATPART)
- 관리자/공급사 별도 시방서
```

#### 신규 시스템
```python
class Specification(Base):
    __tablename__ = "specifications"
    id = Column(UUID, primary_key=True)
    item_id = Column(UUID, ForeignKey("items.id"), unique=True)
    material_spec = Column(Text)
    surface_treatment = Column(String)
    tolerance = Column(String)
    notes = Column(Text)
    images = Column(ARRAY(String))  # 이미지 URL 배열

class SupplierSpecification(Base):
    __tablename__ = "supplier_specifications"
    id = Column(UUID, primary_key=True)
    item_id = Column(UUID, ForeignKey("items.id"))
    supplier_id = Column(UUID, ForeignKey("users.id"))
    material_spec = Column(Text)
    # ... 동일 필드
```

**구현 완료**:
- ✅ 관리자 시방서 (Datco 시방서)
- ✅ 공급사 시방서 (별도 테이블)
- ✅ 시방서 생성/조회/수정
- ✅ 시방서 이미지 업로드 (여러 장)
- ✅ 시방서 병합 기능 (`/api/specifications/merge`)

**프론트엔드**:
- ✅ 시방서 탭 (SpecificationTab)
- ✅ 시방서 작성 폼
- ✅ 이미지 다중 업로드
- ✅ 시방서 조회 UI

### ⚠️ 부분 구현

1. **3D 뷰어**
   - 원본: `/datco/3dViewer/` 모듈, 다양한 CAD 포맷 지원
   - 현재: 이미지만 지원

2. **시방서 상세 필드**
   - 원본: 61개 컬럼 (매우 세부적)
   - 현재: 기본 필드만 (material_spec, surface_treatment, tolerance, notes)

### ❌ 미구현 기능

1. **3D 모델 뷰어**
   - OBJ, STL, STP, STEP, CATPART 파일 지원 없음

2. **시방서 가이드**
   - 원본: `spec_admin_guide` 테이블
   - 현재: 미구현

3. **시방서 버전 관리**
   - 원본: 갱신 추적
   - 현재: 단일 버전만

### 📝 권장사항
- [ ] 3D 뷰어 통합 (Three.js 또는 Babylon.js)
- [ ] CAD 파일 업로드 지원
- [ ] 시방서 필드 확장 (61개 컬럼 고려)
- [ ] 시방서 버전 관리
- [ ] PDF 내보내기 기능

---

## 5. 견적 관리 (Estimate Management) - 80%

### ✅ 구현된 기능

#### 원본 시스템
```php
// supply_estimate, suppl_estimate 테이블
- 공급사별 견적 제출
- 견적 상태 (draft, submitted, confirmed, rejected)
- 견적 금액 및 납기일
- 견적 파일 첨부
```

#### 신규 시스템
```python
class Estimate(Base):
    __tablename__ = "estimates"
    id = Column(UUID, primary_key=True)
    project_id = Column(UUID, ForeignKey("projects.id"))
    item_id = Column(UUID, ForeignKey("items.id"))
    supplier_id = Column(UUID, ForeignKey("users.id"))
    status = Column(Enum(EstimateStatus))  # DRAFT, SUBMITTED, CONFIRMED, REJECTED
    unit_price = Column(Numeric(12, 2))
    total_amount = Column(Numeric(15, 2))
    delivery_days = Column(Integer)
    estimated_delivery_date = Column(Date)
    notes = Column(Text)
    attachment_url = Column(String)
    rejection_reason = Column(Text)
```

**구현 완료**:
- ✅ 견적 생성/조회/수정
- ✅ 견적 상태 관리 (DRAFT → SUBMITTED → CONFIRMED/REJECTED)
- ✅ 견적 확정 (`POST /api/estimates/confirm`)
- ✅ 견적 반려 (`POST /api/estimates/reject`)
- ✅ 견적 파일 업로드
- ✅ 공급사별 견적 조회
- ✅ 프로젝트별 견적 목록

**프론트엔드**:
- ✅ 견적 목록 탭 (EstimatesTab)
- ✅ 견적 제출 폼 (공급사용)
- ✅ 견적 확정/반려 버튼 (클라이언트/관리자)
- ✅ 견적 비교 뷰 (테이블 형식)
- ✅ 최저가/최단납기 자동 하이라이트

### ⚠️ 부분 구현

1. **견적 마감 관리**
   - 원본: `es_limit_date`, 시간 단위 데드라인
   - 현재: 마감일 필드 없음

2. **견적 히스토리**
   - 원본: `dotco_estimate` (과거 견적 보관)
   - 현재: 단일 테이블만

### ❌ 미구현 기능

1. **견적 요청 알림**
   - 공급사에게 자동 알림 전송 없음

2. **견적 비교 레포트**
   - PDF 내보내기 없음

3. **재견적 요청**
   - 원본: 재요청 워크플로우
   - 현재: 미구현

### 📝 권장사항
- [x] 견적 비교 UI (완료)
- [ ] 견적 마감일 필드 추가
- [ ] 견적 요청 알림 시스템
- [ ] 견적서 PDF 생성

---

## 6. 계약 관리 (Contract Management) - 80%

### ✅ 구현된 기능

#### 원본 시스템
```php
// datco_contract, datco_contract_state 테이블
- 3자 서명 프로세스 (관리자, 공급사, 클라이언트)
- 서명 타임스탬프
- 계약 첨부 파일
- 계약 상태 추적
```

#### 신규 시스템
```python
class Contract(Base):
    __tablename__ = "contracts"
    id = Column(UUID, primary_key=True)
    project_id = Column(UUID, ForeignKey("projects.id"))
    estimate_id = Column(UUID, ForeignKey("estimates.id"))
    contract_number = Column(String, unique=True)
    status = Column(Enum(ContractStatus))  # DRAFT, PENDING_SIGNATURE, SIGNED, ACTIVE, COMPLETED
    total_amount = Column(Numeric(15, 2))

    # 서명 정보
    admin_signed = Column(Boolean, default=False)
    admin_signed_at = Column(DateTime)
    supplier_signed = Column(Boolean, default=False)
    supplier_signed_at = Column(DateTime)
    client_signed = Column(Boolean, default=False)
    client_signed_at = Column(DateTime)
```

**구현 완료**:
- ✅ 견적 → 계약 전환 (`POST /api/contracts`)
- ✅ 3자 서명 프로세스
- ✅ 서명 시간 자동 기록
- ✅ 계약 조회 (프로젝트별, 전체)
- ✅ 계약 상태 관리
- ✅ 서명 완료 시 자동 결제 생성 (30-40-30 분할)

**프론트엔드**:
- ✅ 계약 탭 (ContractsTab)
- ✅ 계약 생성 UI
- ✅ 서명 상태 표시
- ✅ 서명 버튼 (역할별)

### ⚠️ 부분 구현

1. **계약서 문서**
   - 원본: PDF 계약서 생성 및 첨부
   - 현재: 첨부 파일 없음

2. **전자 서명**
   - 원본: 서명 이미지 저장 (`ajax.save_signature.php`)
   - 현재: Boolean 플래그만

### ❌ 미구현 기능

1. **계약서 PDF 생성**
   - 계약 내용 기반 PDF 자동 생성 없음

2. **계약 수정/재작성**
   - 원본: `ajax_rewrite_contract.php`
   - 현재: 미구현

3. **계약 첨부 파일**
   - 원본: `datco_attach` 테이블
   - 현재: 미구현

### 📝 권장사항
- [ ] 계약서 PDF 생성 (jsPDF 또는 backend PDF 라이브러리)
- [ ] 전자 서명 캡처 기능
- [ ] 계약 첨부 파일 업로드
- [ ] 계약 수정 기능

---

## 7. 결제 관리 (Payment Management) - 75%

### ✅ 구현된 기능

#### 원본 시스템
```php
// datco_payments 테이블
- 3단계 결제 (착수금 30%, 중도금 30%, 잔금 40%)
- 결제 요청일, 승인일, 완료일
- 입금 증명서 업로드
```

#### 신규 시스템
```python
class Payment(Base):
    __tablename__ = "payments"
    id = Column(UUID, primary_key=True)
    contract_id = Column(UUID, ForeignKey("contracts.id"))
    payment_type = Column(Enum(PaymentType))  # DEPOSIT(30%), PROGRESS(40%), BALANCE(30%)
    status = Column(Enum(PaymentStatus))  # PENDING, APPROVED, PAID, REJECTED
    amount = Column(Numeric(15, 2))

    # 일정
    requested_at = Column(Date)  # 요청일
    approved_at = Column(DateTime)  # 승인일
    paid_at = Column(DateTime)  # 완료일

    receipt_url = Column(String)  # 영수증 URL
    notes = Column(Text)
```

**구현 완료**:
- ✅ 계약 서명 완료 시 자동 결제 3건 생성 (30-40-30)
- ✅ 결제 일정 자동 설정 (즉시, +30일, +60일)
- ✅ 결제 상태 변경 (`PATCH /api/payments/{id}`)
- ✅ 결제 목록 조회 (계약별)
- ✅ 결제 완료 처리
- ✅ 상태별 타임스탬프 자동 업데이트

**프론트엔드**:
- ✅ 결제 탭 (PaymentsTab)
- ✅ 결제 진행률 표시
- ✅ 결제 타임라인 (요청일/승인일/완료일)
- ✅ "완료 처리" 버튼 (관리자/클라이언트)
- ✅ 결제 상태별 배지

### ⚠️ 부분 구현

1. **입금 증명서 업로드**
   - 원본: `ajax_upload_payment_deposit.php`, `ajax_get_payment_deposit_file.php`
   - 현재: `receipt_url` 필드는 있으나 업로드 UI 없음

2. **VAT 계산**
   - 원본: 10% 세금 자동 계산
   - 현재: 총액만 저장

### ❌ 미구현 기능

1. **결제 요청 알림**
   - 원본: `ajax_request_pay_alim.php` (카카오 알림톡)
   - 현재: 미구현

2. **입금 확인 워크플로우**
   - 입금 증명서 업로드 UI 없음
   - 입금일자 수정 기능 없음

3. **결제 설명/메모**
   - 프론트엔드에서 notes 입력 UI 없음

### 📝 권장사항
- [ ] 입금 증명서 업로드 UI
- [ ] VAT 계산 로직 추가
- [ ] 결제 요청 알림 기능
- [ ] 결제 영수증 PDF 생성

---

## 8. 알림/통지 시스템 (Notification System) - 0%

### ❌ 완전 미구현

#### 원본 시스템
```php
// 3가지 알림 채널
1. 카카오 알림톡 (Kakao Alim Talk)
   - sendKakaoAlim($mb_id, $tpl_code, $replace_data)
   - 15+ 템플릿

2. 웹 알림 (Web Notification)
   - sendWebAlim($mb_id, $noti_type, $template_data)
   - 인앱 알림

3. 이메일 알림
   - sendContractConfirmationEmail($receiver, $mail_data)
```

#### 신규 시스템
- **미구현**

### 필요한 알림 유형

1. **프로젝트 관련**
   - 새 프로젝트 생성
   - 프로젝트 상태 변경

2. **견적 관련**
   - 견적 요청 (→ 공급사)
   - 견적 제출 (→ 클라이언트)
   - 견적 확정/반려 (→ 공급사)

3. **계약 관련**
   - 계약 생성 (→ 모든 당사자)
   - 서명 요청 (→ 해당 역할)
   - 계약 체결 완료 (→ 모든 당사자)

4. **결제 관련**
   - 결제 요청 (→ 클라이언트)
   - 결제 승인 (→ 공급사)
   - 결제 완료 (→ 모든 당사자)

### 📝 권장사항
- [ ] 이메일 알림 구현 (SendGrid/AWS SES)
- [ ] 인앱 알림 시스템 (WebSocket or SSE)
- [ ] 알림 설정 관리 (사용자별 on/off)
- [ ] 알림 히스토리 조회

---

## 9. 클레임/AS 관리 (Claim/After-Service Management) - 0%

### ❌ 완전 미구현

#### 원본 시스템
```
/datco/claim/ 디렉토리
- as_request/     AS 요청
- as_comments/    AS 댓글
- as_action/      AS 조치
- as_counterplan/ AS 대안
- rectify_comments/ 시정 댓글
```

**테이블**:
- `rectify_requests` - 시정 요청
- `rectify_items` - 시정 아이템
- `rectify_files` - 증빙 문서

**워크플로우**:
1. 클레임 요청 생성
2. 내부 댓글 및 토론
3. 조치 계획 수립
4. 공급사 대안 제시
5. 시정 완료

#### 신규 시스템
- **미구현**

### 📝 권장사항
- [ ] AS/클레임 모델 설계
- [ ] 클레임 워크플로우 구현
- [ ] 클레임 댓글/토론 시스템
- [ ] 클레임 문서 관리

---

## 10. 어드민 기능 (Admin Features) - 50%

### ✅ 구현된 기능

- ✅ 대시보드 통계 (`/api/dashboard/stats`)
  - 프로젝트, 견적, 계약, 결제 통계
  - 역할별 맞춤 정보
  - 실시간 집계

- ✅ 역할 기반 접근 제어
  - 관리자는 모든 데이터 조회 가능
  - 클라이언트는 자신의 프로젝트만
  - 공급사는 참여 프로젝트만

**프론트엔드**:
- ✅ 대시보드 페이지 (`/dashboard`)
  - 통계 카드 (4개)
  - 결제 금액 카드 (그라디언트)
  - 역할별 시스템 통계

### ⚠️ 부분 구현

1. **사용자 관리**
   - 사용자 목록 조회 없음
   - 사용자 생성/수정/삭제 관리자 UI 없음
   - 사용자 등급/평가 시스템 없음

2. **시스템 설정**
   - 설정 관리 UI 없음
   - 시스템 파라미터 없음

### ❌ 미구현 기능

1. **리포팅 & 분석**
   - 견적 통계 리포트
   - 계약 완료율 분석
   - 공급사 평가 리포트
   - 만족도 통계

2. **권한 관리**
   - 원본: `g5_auth` 테이블 (read/write/delete 권한)
   - 현재: 역할만

3. **로그 & 감사**
   - 사용자 활동 로그 없음
   - 변경 이력 추적 없음

4. **백업 & 유지보수**
   - 데이터 백업 기능 없음
   - 데이터베이스 정리 도구 없음

### 📝 권장사항
- [ ] 관리자 패널 개발
- [ ] 사용자 관리 UI
- [ ] 리포팅 대시보드
- [ ] 감사 로그 시스템
- [ ] 시스템 설정 UI

---

## 11. 파일 관리 (File Management) - 70%

### ✅ 구현된 기능

#### 원본 시스템
```php
// 파일 업로드 경로
G5_DATA_PATH/specification/{item_num}/
- 2D 도면
- 3D 모델 (OBJ, STL, STP, STEP, CATPART)
- 사진
- 계약서 첨부
```

#### 신규 시스템
```python
# backend/app/routers/items.py
@router.post("/{item_id}/upload-photo")
async def upload_photo(item_id: UUID, file: UploadFile, photo_type: str)

@router.post("/{item_id}/upload-drawing")
async def upload_drawing(item_id: UUID, file: UploadFile, drawing_type: str)

# backend/app/routers/specifications.py
@router.post("/{spec_id}/upload-images")
async def upload_images(spec_id: UUID, files: List[UploadFile])

# backend/app/routers/estimates.py
@router.post("/{estimate_id}/upload-file")
async def upload_file(estimate_id: UUID, file: UploadFile)
```

**구현 완료**:
- ✅ 아이템 사진 업로드 (primary/secondary)
- ✅ 아이템 도면 업로드 (2D/3D)
- ✅ 시방서 이미지 업로드 (다중)
- ✅ 견적서 파일 업로드
- ✅ 파일 저장 경로: `backend/uploads/{type}/{item_id}/`
- ✅ 파일 URL 반환

**파일 타입 지원**:
- ✅ 이미지: jpg, jpeg, png
- ✅ 문서: pdf
- ⚠️ CAD: 업로드는 되지만 뷰어 없음

### ⚠️ 부분 구현

1. **3D 뷰어**
   - 원본: `/datco/3dViewer/` (OBJ, STL 등)
   - 현재: 업로드만 가능, 뷰어 없음

2. **파일 버전 관리**
   - 원본: 파일 갱신 추적
   - 현재: 단일 파일만

### ❌ 미구현 기능

1. **썸네일 자동 생성**
   - 이미지 썸네일 없음

2. **파일 삭제 기능**
   - 업로드된 파일 삭제 API 없음

3. **파일 다운로드 로그**
   - 다운로드 추적 없음

4. **계약서 첨부 파일**
   - 계약 관련 파일 업로드 미구현

### 📝 권장사항
- [ ] 3D 뷰어 통합
- [ ] 썸네일 자동 생성
- [ ] 파일 삭제 API
- [ ] 파일 버전 관리
- [ ] 계약서 첨부 파일 기능

---

## 12. 외부 연동 (External Integration) - 0%

### ❌ 완전 미구현

#### 원본 시스템

1. **ERP/SCMS 연동**
   - `pms_scms_link` 테이블
   - `/datco/api/link/` API
   - 주문 동기화

2. **카카오 알림톡**
   - Kakao Alim Talk API
   - 15+ 템플릿

3. **Mattermost 알림**
   - 에러 알림
   - Webhook 연동

4. **Google Sheets 연동**
   - 리드 캡처
   - `/datco/ajax_contact_inquiry.php`

#### 신규 시스템
- **미구현**

### 📝 권장사항
- [ ] 외부 ERP 연동 고려
- [ ] 알림 채널 구현 (이메일 우선)
- [ ] 리드 관리 시스템

---

## 13. 보안 기능 (Security Features) - 60%

### ✅ 구현된 기능

- ✅ JWT 토큰 인증
- ✅ 비밀번호 해싱 (bcrypt)
- ✅ CORS 설정
- ✅ 역할 기반 접근 제어

### ⚠️ 부분 구현

1. **입력 검증**
   - Pydantic 모델 검증 있음
   - SQL Injection 방지 (SQLAlchemy ORM)
   - XSS 방지 부분적

2. **세션 관리**
   - JWT 토큰 만료 시간 설정됨
   - Refresh token 없음

### ❌ 미구현 기능

1. **IP 기반 접근 제어**
   - 원본: IP 화이트리스트/블랙리스트
   - 현재: 미구현

2. **비밀번호 정책**
   - 복잡도 요구사항 없음
   - 비밀번호 만료 없음

3. **2FA (Two-Factor Authentication)**
   - 미구현

4. **감사 로그**
   - 사용자 활동 로그 없음

### 📝 권장사항
- [ ] Refresh token 구현
- [ ] 비밀번호 정책 강화
- [ ] IP 접근 제어
- [ ] 감사 로그 시스템

---

## 14. UI/UX 개선사항

### ✅ 신규 시스템 장점

1. **현대적인 UI**
   - Next.js 14 기반 SPA
   - 반응형 디자인
   - 빠른 페이지 전환

2. **탭 기반 인터페이스**
   - 프로젝트 상세 페이지 (아이템/시방서/견적/계약/결제)
   - 직관적인 네비게이션

3. **실시간 통계**
   - 대시보드 실시간 집계
   - 역할별 맞춤 정보

4. **견적 비교 UI**
   - 테이블 형식 비교
   - 최저가/최단납기 하이라이트

### ⚠️ 개선 필요

1. **검색 기능**
   - 프로젝트 검색 없음
   - 아이템 검색 없음

2. **필터링**
   - 고급 필터 옵션 부족
   - 날짜 범위 필터 없음

3. **정렬**
   - 정렬 옵션 제한적

4. **페이지네이션**
   - [x] 프로젝트 목록 (완료)
   - [ ] 견적 목록
   - [ ] 계약 목록
   - [ ] 결제 목록

### 📝 권장사항
- [ ] 전역 검색 기능
- [ ] 고급 필터 UI
- [ ] 정렬 옵션 확장
- [ ] 모든 목록에 페이지네이션

---

## 15. 데이터베이스 비교

### 원본 시스템 (MySQL)
- 50+ 테이블
- GNU Board 5 기반
- 복잡한 관계
- JSON 필드 사용 (settlement_info)

### 신규 시스템 (PostgreSQL)
- 15개 테이블
- 간결한 구조
- 명확한 관계
- UUID 기본 키

**주요 차이점**:

| 측면 | 원본 | 신규 |
|------|------|------|
| 테이블 수 | 50+ | 15 |
| 기본 키 | AUTO_INCREMENT INT | UUID |
| 문자 인코딩 | utf8/utf8mb4 | UTF8 |
| JSON 필드 | 제한적 | ARRAY, JSONB 활용 가능 |
| 정규화 | 부분적 | 높음 |

### 📝 권장사항
- [ ] 누락된 테이블 분석 및 필요시 추가
- [ ] 인덱스 최적화
- [ ] 마이그레이션 스크립트 작성

---

## 📋 종합 평가

### 강점 (Strengths)

1. **✅ 핵심 비즈니스 로직 구현**
   - 프로젝트 → 아이템 → 견적 → 계약 → 결제 플로우 완성
   - 3자 서명 프로세스 구현
   - 자동 결제 생성 (30-40-30)

2. **✅ 현대적인 기술 스택**
   - FastAPI (고성능 Python 백엔드)
   - Next.js 14 (최신 React 프레임워크)
   - PostgreSQL (강력한 관계형 DB)
   - TypeScript (타입 안전성)

3. **✅ RESTful API 설계**
   - 명확한 엔드포인트
   - 표준 HTTP 메서드
   - 일관된 응답 형식

4. **✅ 보안 기초**
   - JWT 인증
   - 비밀번호 해싱
   - RBAC

5. **✅ 사용자 경험**
   - 직관적인 탭 UI
   - 견적 비교 기능
   - 실시간 대시보드

### 약점 (Weaknesses)

1. **❌ 알림 시스템 부재**
   - 카카오 알림톡 없음
   - 이메일 알림 없음
   - 인앱 알림 없음

2. **❌ 클레임/AS 관리 미구현**
   - 전체 모듈 누락

3. **❌ 고급 기능 부족**
   - 3D 뷰어 없음
   - PDF 생성 없음
   - 리포팅 시스템 없음

4. **❌ 관리자 도구 제한적**
   - 사용자 관리 UI 없음
   - 시스템 설정 UI 없음
   - 감사 로그 없음

5. **❌ 통합 기능 없음**
   - ERP 연동 없음
   - 외부 API 연동 없음

### 기회 (Opportunities)

1. **확장 가능한 아키텍처**
   - 마이크로서비스 전환 용이
   - API 기반으로 모바일 앱 추가 가능

2. **현대적 UI/UX**
   - PWA 전환 가능
   - 실시간 기능 추가 용이 (WebSocket)

3. **데이터 분석**
   - 대시보드 확장
   - BI 도구 통합

### 위협 (Threats)

1. **기능 격차**
   - 원본 대비 35% 미구현
   - 주요 기능 누락 (알림, 클레임)

2. **사용자 기대**
   - 기존 사용자는 모든 기능 기대
   - 교육 필요

---

## 🎯 우선순위 로드맵

### Phase 1: 핵심 기능 보완 (즉시)
- [ ] 알림 시스템 구현 (이메일 우선)
- [ ] 파일 삭제 기능
- [ ] 검색 기능
- [ ] 전체 목록 페이지네이션

### Phase 2: 주요 기능 추가 (1-2개월)
- [ ] 클레임/AS 관리 모듈
- [ ] 관리자 패널
- [ ] 리포팅 시스템
- [ ] PDF 생성 (계약서, 견적서)

### Phase 3: 고급 기능 (3-4개월)
- [ ] 3D 뷰어 통합
- [ ] 카카오 알림톡 연동
- [ ] ERP 연동
- [ ] 모바일 앱 개발

### Phase 4: 최적화 & 확장 (5-6개월)
- [ ] 성능 최적화
- [ ] 감사 로그 시스템
- [ ] 고급 분석 & BI
- [ ] 다국어 지원

---

## 💡 최종 권장사항

### 1. 즉시 구현 필요
- **알림 시스템**: 비즈니스 크리티컬
- **검색 기능**: 사용성 필수
- **파일 관리 개선**: 삭제, 버전 관리

### 2. 단기 목표 (1개월)
- **클레임/AS 모듈**: 완전한 비즈니스 플로우
- **관리자 도구**: 운영 효율성

### 3. 중기 목표 (3개월)
- **고급 문서 생성**: PDF, 리포트
- **외부 연동**: 알림톡, ERP

### 4. 장기 비전
- **AI/ML 통합**: 견적 예측, 리스크 분석
- **모바일 우선**: PWA 또는 네이티브 앱
- **글로벌 확장**: 다국어, 다중 통화

---

## 📊 최종 점수

| 카테고리 | 점수 | 평가 |
|---------|------|------|
| 핵심 기능 구현 | 85/100 | 우수 |
| 사용자 경험 | 75/100 | 양호 |
| 관리 기능 | 50/100 | 보통 |
| 통합/확장성 | 40/100 | 미흡 |
| 보안 | 60/100 | 보통 |
| **전체 평가** | **65/100** | **양호** |

---

## 결론

신규 DATCO PMS 시스템은 **핵심 비즈니스 플로우(프로젝트→견적→계약→결제)를 성공적으로 구현**했습니다. 현대적인 기술 스택과 직관적인 UI로 원본 시스템 대비 향상된 사용자 경험을 제공합니다.

그러나 **알림 시스템, 클레임 관리, 고급 관리 기능** 등 약 35%의 기능이 아직 구현되지 않았습니다.

**권장 접근법**:
1. **단계적 배포**: 핵심 기능으로 먼저 런칭
2. **빠른 반복**: 사용자 피드백 기반 우선순위 조정
3. **병렬 개발**: 팀을 나눠 핵심 기능과 고급 기능 동시 작업

**현재 시스템은 MVP(Minimum Viable Product)로는 충분하지만, 프로덕션 런칭을 위해서는 최소 Phase 1-2 기능 구현이 필요합니다.**

---

*작성: Claude Code Agent*
*문서 버전: 1.0*
*최종 업데이트: 2026-02-15*

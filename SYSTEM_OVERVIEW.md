# DATCO PMS - 금형 제조 B2B 거래 플랫폼

## 🏭 금형(Mold)이 뭔가요?

```mermaid
graph LR
    A[🔥 플라스틱 원료] --> B[📦 금형<br/>Mold]
    B --> C[✨ 완제품]

    style B fill:#e21e2b,color:#fff
```

**금형** = 플라스틱 제품을 찍어내는 "틀"입니다.

**예시:**
- 📱 스마트폰 케이스
- 🚗 자동차 범퍼, 대시보드
- 🏠 가전제품 외관 (냉장고, TV 등)
- 🎮 게임기 본체

**특징:**
- 💰 매우 비쌈 (수백만원 ~ 수억원)
- 🎯 정밀 제작 필요 (0.01mm 단위)
- ⏱️ 제작 기간 길음 (수주 ~ 수개월)

---

## 🤝 거래 참여자

```mermaid
graph TD
    Client[🏢 발주사<br/>Client<br/><br/>삼성, LG 등<br/>제품 제조사]
    Admin[🏛️ DATCO<br/>관리자<br/><br/>중개 플랫폼]
    Supplier1[🏭 공급사 A<br/>Supplier<br/><br/>금형 제조업체]
    Supplier2[🏭 공급사 B]
    Supplier3[🏭 공급사 C]

    Client -.견적 요청.-> Admin
    Admin -.견적 요청 전달.-> Supplier1
    Admin -.견적 요청 전달.-> Supplier2
    Admin -.견적 요청 전달.-> Supplier3

    style Admin fill:#0c4a6e,color:#fff
    style Client fill:#10b981,color:#fff
    style Supplier1 fill:#f59e0b,color:#fff
    style Supplier2 fill:#f59e0b,color:#fff
    style Supplier3 fill:#f59e0b,color:#fff
```

1. **🏢 발주사 (Client)**: 제품을 만들려는 회사 (예: 삼성, LG)
2. **🏛️ DATCO (관리자)**: 중개 플랫폼 (쿠팡, 마켓컬리 같은 역할)
3. **🏭 공급사 (Supplier)**: 실제 금형을 만드는 제조업체

---

## 📊 전체 거래 흐름

```mermaid
sequenceDiagram
    actor 발주사
    participant DATCO
    actor 공급사A
    actor 공급사B

    Note over 발주사: 1️⃣ 프로젝트 생성
    발주사->>DATCO: 프로젝트 생성<br/>"스마트폰 케이스 금형 필요"
    발주사->>DATCO: 아이템 추가<br/>"앞면 케이스", "뒷면 케이스"

    Note over DATCO: 2️⃣ 시방서 작성
    DATCO->>DATCO: 닷코 시방서 작성<br/>(재료, 크기, 공정 등)

    Note over DATCO: 3️⃣ 견적 요청
    DATCO->>공급사A: 견적 요청 전송
    DATCO->>공급사B: 견적 요청 전송

    Note over 공급사A,공급사B: 4️⃣ 견적 제출
    공급사A->>DATCO: 견적서 제출<br/>"3,000만원, 4주 소요"
    공급사B->>DATCO: 견적서 제출<br/>"2,800만원, 5주 소요"

    Note over DATCO: 5️⃣ 견적 비교
    DATCO->>발주사: 견적 비교표 제공

    Note over 발주사: 6️⃣ 견적 확정
    발주사->>DATCO: 공급사A 선택!
    DATCO->>DATCO: 결제 정보 계산<br/>착수금 30%, 중도금 40%, 잔금 30%

    Note over DATCO,공급사A: 7️⃣ 계약
    DATCO->>발주사: 계약서 생성
    발주사->>DATCO: 전자서명 ✍️
    공급사A->>DATCO: 전자서명 ✍️

    Note over 공급사A: 8️⃣ 제작 & 납품
    공급사A->>공급사A: 금형 제작 (4주)
    공급사A->>발주사: 금형 납품 📦

    Note over 발주사: 9️⃣ 결제
    발주사->>공급사A: 착수금 900만원
    발주사->>공급사A: 중도금 1,200만원
    발주사->>공급사A: 잔금 900만원
```

---

## 🔄 핵심 비즈니스 프로세스

### 1️⃣ 프로젝트 & 아이템 생성

```mermaid
graph TD
    A[발주사: 프로젝트 생성] --> B[프로젝트 번호 자동 생성<br/>PRJ-00001]
    B --> C[아이템 추가]
    C --> D[아이템 1: 앞면 케이스<br/>PRJ-00001-001]
    C --> E[아이템 2: 뒷면 케이스<br/>PRJ-00001-002]

    style A fill:#10b981,color:#fff
    style B fill:#0c4a6e,color:#fff
    style D fill:#f59e0b,color:#fff
    style E fill:#f59e0b,color:#fff
```

**아이템**: 금형으로 만들 각각의 부품
- 예: 스마트폰 케이스 프로젝트
  - 아이템 1: 앞면 케이스
  - 아이템 2: 뒷면 케이스
  - 아이템 3: 버튼 커버

---

### 2️⃣ 시방서 작성 (가장 복잡!)

```mermaid
graph LR
    subgraph DATCO관리자
        A[닷코 시방서 작성]
        A --> A1[재료: ABS 플라스틱]
        A --> A2[크기: 150x75x8mm]
        A --> A3[공정: 사출 → 도장 → 조립]
    end

    subgraph 공급사들
        B1[공급사A 시방서]
        B2[공급사B 시방서]
        B1 --> B1A[가격: 3,000만원]
        B1 --> B1B[기간: 4주]
        B2 --> B2A[가격: 2,800만원]
        B2 --> B2B[기간: 5주]
    end

    A -.견적 요청.-> B1
    A -.견적 요청.-> B2

    style A fill:#0c4a6e,color:#fff
    style B1 fill:#f59e0b,color:#fff
    style B2 fill:#f59e0b,color:#fff
```

**시방서(Specification)** = 제품 제작 명세서
- 재료, 크기, 중량, 공정, 품질 기준 등 90개 항목
- DATCO가 초안 작성 → 공급사들이 자사 시방서 제출

---

### 3️⃣ 견적 확정 로직

```mermaid
graph TD
    A[발주사: 공급사A 선택] --> B[시스템 자동 계산]

    B --> C[총액 = 견적가 × 1.1<br/>부가세 포함]
    C --> D[3,000만 × 1.1 = 3,300만원]

    D --> E[착수금 30%<br/>990만원]
    D --> F[중도금 40%<br/>1,320만원]
    D --> G[잔금 30%<br/>990만원]

    B --> H[시방서 병합]
    H --> I[공급사A 시방서 → 닷코 시방서로 복사]

    style A fill:#10b981,color:#fff
    style B fill:#e21e2b,color:#fff
    style E fill:#0c4a6e,color:#fff
    style F fill:#0c4a6e,color:#fff
    style G fill:#0c4a6e,color:#fff
```

**자동 처리:**
1. 부가세 10% 추가
2. 결제 3단계 분할 (착수금/중도금/잔금)
3. 공급사 시방서를 닷코 시방서로 병합

---

### 4️⃣ 3자 전자서명

```mermaid
stateDiagram-v2
    [*] --> Draft: 계약서 생성
    Draft --> Pending: 발주사 서명 ✍️
    Draft --> Pending: 공급사 서명 ✍️
    Pending --> Signed: 양측 모두 서명 완료
    Signed --> Active: 제작 시작
    Active --> Completed: 납품 완료

    note right of Signed
        양측 서명 시 자동으로
        - 계약 활성화
        - 결제 일정 생성
        - 알림 발송
    end note
```

---

## 🎯 시스템이 해결하는 문제

### ❌ 기존 문제 (수작업)

```
발주사 → 📧 이메일 → 공급사A
      → 📧 이메일 → 공급사B
      → 📧 이메일 → 공급사C

각 공급사 → 📄 견적서 PDF → 발주사
발주사 → 📊 엑셀로 수동 비교
발주사 → 📞 전화로 가격 협상
발주사 → 📃 계약서 우편 발송
공급사 → 📃 계약서 서명 후 우편 반송

⏱️ 시간 소요: 1-2주
❌ 오류 많음 (견적서 누락, 계약서 분실 등)
```

### ✅ DATCO 시스템

```
발주사 → 🖥️ 시스템 → 자동 견적 요청
공급사들 → 🖥️ 시스템 → 온라인 견적 제출
발주사 → 🖥️ 시스템 → 견적 비교 테이블 자동 생성
발주사 → 🖱️ 클릭 → 견적 확정
시스템 → 🤖 자동 계산 → 결제 정보 생성
발주사/공급사 → 🖱️ 클릭 → 전자서명

⚡ 시간 소요: 1-2일
✅ 오류 없음 (모든 데이터 저장, 추적 가능)
```

---

## 📱 실제 화면 흐름

```mermaid
graph TD
    A[로그인] --> B[대시보드]
    B --> C[프로젝트 목록]
    C --> D[프로젝트 상세]

    D --> E[탭1: 개요]
    D --> F[탭2: 아이템]
    D --> G[탭3: 시방서]
    D --> H[탭4: 견적]
    D --> I[탭5: 계약]
    D --> J[탭6: 결제]

    F --> F1[아이템 추가/수정/삭제]
    F --> F2[사진/도면 업로드]
    F --> F3[공급사 초대]

    G --> G1[닷코 시방서 작성]
    G --> G2[공급사 시방서 조회]
    G --> G3[시방서 병합]

    H --> H1[견적서 제출]
    H --> H2[견적 비교]
    H --> H3[견적 확정]

    I --> I1[계약서 생성]
    I --> I2[전자서명]
    I --> I3[PDF 다운로드]

    style A fill:#0c4a6e,color:#fff
    style D fill:#e21e2b,color:#fff
    style F fill:#10b981,color:#fff
    style G fill:#f59e0b,color:#fff
    style H fill:#8b5cf6,color:#fff
    style I fill:#3b82f6,color:#fff
```

---

## 💡 쉬운 비유

**DATCO PMS = 금형 제조업계의 "쿠팡"**

| 일반 쇼핑몰 | DATCO PMS |
|------------|-----------|
| 소비자가 물건 검색 | 발주사가 금형 필요 |
| 여러 판매자 가격 비교 | 여러 공급사 견적 비교 |
| 클릭으로 주문 | 클릭으로 견적 확정 |
| 전자결제 | 3단계 결제 (착수금/중도금/잔금) |
| 배송 추적 | 제작 진행 상황 추적 |
| 리뷰 작성 | 평가/피드백 |

**차이점**:
- 💰 금액 크기: 수천원 → 수천만원
- ⏱️ 기간: 1-2일 → 수주-수개월
- 📄 복잡도: 간단 → 매우 복잡 (시방서 90개 항목)

---

## 🎓 요약

**DATCO PMS**는 금형 제조 B2B 거래를 온라인으로 중개하는 플랫폼입니다.

**핵심 가치:**
1. ⚡ **빠름**: 이메일/전화 → 클릭 한 번
2. 📊 **투명**: 여러 견적 비교 테이블
3. 🤖 **자동화**: 계산, 서명, 알림 자동 처리
4. 📈 **추적**: 모든 과정 기록 및 추적 가능

**현재 구현률**: 75%
- ✅ 프로젝트/아이템 관리
- ✅ 시방서 작성/병합
- ✅ 견적 제출/확정
- ✅ 계약/전자서명
- ⏳ 결제 관리 (진행중)

---

## 📚 관련 문서

- `CONTEXT.md` - 프로젝트 전체 컨텍스트
- `PROGRESS.md` - 작업 진행 상황
- `README.md` - 설치 및 실행 방법

---

*작성일: 2026-02-15*
*작성자: Claude Code*

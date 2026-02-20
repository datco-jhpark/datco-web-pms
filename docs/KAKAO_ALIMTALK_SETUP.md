# 카카오 알림톡 연동 가이드

## 개요

DATCO PMS는 카카오 알림톡 API를 통해 사용자에게 실시간 알림을 전송할 수 있습니다.

## 필요한 준비사항

### 1. 카카오 비즈니스 채널 개설
1. [카카오 비즈니스](https://business.kakao.com)에 접속
2. 비즈니스 계정 생성 및 인증
3. 알림톡 서비스 신청
4. 발신 프로필 등록 (사업자 등록증 필요)

### 2. 카카오 개발자 계정 설정
1. [카카오 Developers](https://developers.kakao.com)에 접속
2. 내 애플리케이션 > 애플리케이션 추가
3. 앱 설정 > 일반 > REST API 키 확인
4. 알림톡 발신 프로필 연결

### 3. 알림톡 템플릿 등록

카카오 비즈니스 채널 관리자에서 다음 템플릿을 등록해야 합니다:

#### 템플릿 1: 견적 요청 (estimate_request)
```
[DATCO] 견적 요청

#{supplier_name}님, 안녕하세요.

새로운 견적 요청이 도착했습니다.

• 프로젝트: #{project_title}
• 발주사: #{client_name}
• 마감일: #{deadline}

지금 바로 DATCO PMS에서 확인하세요.
```

#### 템플릿 2: 견적 제출 (estimate_submitted)
```
[DATCO] 견적 제출 완료

#{client_name}님, 안녕하세요.

#{supplier_name}님이 견적을 제출했습니다.

• 프로젝트: #{project_title}
• 견적 금액: #{amount}

지금 바로 DATCO PMS에서 확인하세요.
```

#### 템플릿 3: 견적 확정 (estimate_confirmed)
```
[DATCO] 견적 확정

#{supplier_name}님, 축하합니다!

귀사의 견적이 확정되었습니다.

• 프로젝트: #{project_title}
• 확정 금액: #{amount}

다음 단계는 계약 체결입니다.
```

#### 템플릿 4: 계약 체결 (contract_signed)
```
[DATCO] 계약 체결 완료

#{recipient_name}님, 안녕하세요.

계약이 정식으로 체결되었습니다.

• 프로젝트: #{project_title}
• 계약 번호: #{contract_number}

DATCO PMS에서 계약서를 다운로드하실 수 있습니다.
```

#### 템플릿 5: 결제 요청 (payment_requested)
```
[DATCO] 결제 요청

#{client_name}님, 안녕하세요.

#{payment_type} 결제 요청이 도착했습니다.

• 프로젝트: #{project_title}
• 결제 금액: #{amount}

DATCO PMS에서 결제를 진행해주세요.
```

#### 템플릿 6: 결제 완료 (payment_completed)
```
[DATCO] 결제 완료

#{supplier_name}님, 안녕하세요.

#{payment_type} 결제가 완료되었습니다.

• 프로젝트: #{project_title}
• 결제 금액: #{amount}

감사합니다.
```

#### 템플릿 7: 클레임 생성 (claim_created)
```
[DATCO] 새로운 클레임 접수

#{supplier_name}님, 안녕하세요.

새로운 클레임이 접수되었습니다.

• 프로젝트: #{project_title}
• 클레임 제목: #{claim_title}
• 우선순위: #{priority}

빠른 조치 부탁드립니다.
```

## 환경 변수 설정

`.env` 파일에 다음 설정을 추가하세요:

```bash
# 카카오 알림톡 설정
KAKAO_API_KEY=your_rest_api_key_here
KAKAO_SENDER_KEY=your_sender_profile_key_here
KAKAO_API_URL=https://api.kakao.com/v2/api/talk/send
```

### 설정 값 확인 방법

- **KAKAO_API_KEY**: 카카오 Developers > 내 애플리케이션 > 앱 설정 > 일반 > REST API 키
- **KAKAO_SENDER_KEY**: 카카오 비즈니스 > 채널 관리 > 발신 프로필 > 프로필 키

## Docker Compose 설정

`docker-compose.yml`에서 환경 변수를 백엔드 서비스에 전달:

```yaml
backend:
  environment:
    KAKAO_API_KEY: ${KAKAO_API_KEY}
    KAKAO_SENDER_KEY: ${KAKAO_SENDER_KEY}
```

## 테스트

### 1. 로컬 테스트

```python
from app.services.kakao_service import get_kakao_service

kakao = get_kakao_service()
if kakao:
    result = kakao.send_estimate_request(
        phone_number="01012345678",
        supplier_name="테스트 공급사",
        project_title="테스트 프로젝트",
        client_name="테스트 발주사",
        deadline="7일 이내"
    )
    print(result)
```

### 2. API 테스트

프로젝트를 생성하고 견적 요청을 하면 자동으로 알림톡이 발송됩니다.

## 요금 안내

- 카카오 알림톡은 건당 과금됩니다
- 발송 실패시 SMS 대체 발송 가능 (추가 요금)
- 자세한 요금은 [카카오 비즈니스](https://business.kakao.com)에서 확인

## 주의사항

1. **전화번호 형식**: 하이픈 없이 숫자만 (예: 01012345678)
2. **템플릿 검수**: 모든 템플릿은 카카오 검수 필요 (1-2영업일 소요)
3. **발송 제한**: 분당 발송량 제한 있음 (계약에 따라 다름)
4. **개인정보 보호**: 사용자 동의 필요

## 문제 해결

### 발송 실패시 체크리스트

- [ ] KAKAO_API_KEY가 올바른지 확인
- [ ] KAKAO_SENDER_KEY가 올바른지 확인
- [ ] 템플릿 코드가 등록된 템플릿과 일치하는지 확인
- [ ] 템플릿 변수가 모두 전달되었는지 확인
- [ ] 전화번호 형식이 올바른지 확인
- [ ] 카카오 API 잔액이 충분한지 확인

### 로그 확인

```bash
docker-compose logs backend | grep -i kakao
```

## 참고 문서

- [카카오 알림톡 공식 문서](https://developers.kakao.com/docs/latest/ko/message/rest-api)
- [카카오 비즈니스](https://business.kakao.com)
- [카카오 Developers](https://developers.kakao.com)

## 지원

문제가 있으시면 DATCO 기술 지원팀에 문의하세요.

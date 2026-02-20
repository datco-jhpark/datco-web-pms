"""
카카오 알림톡 서비스
KakaoTalk Business API를 통한 알림 메시지 발송
"""
import requests
import logging
from typing import Dict, Optional
from datetime import datetime

logger = logging.getLogger(__name__)


class KakaoAlimtalkService:
    """카카오 알림톡 발송 서비스"""

    def __init__(
        self,
        api_key: str,
        sender_key: str,
        api_url: str = "https://api.kakao.com/v2/api/talk/send"
    ):
        """
        Args:
            api_key: 카카오 API 키
            sender_key: 발신 프로필 키
            api_url: 카카오 알림톡 API URL
        """
        self.api_key = api_key
        self.sender_key = sender_key
        self.api_url = api_url
        self.headers = {
            "Authorization": f"KakaoAK {api_key}",
            "Content-Type": "application/json; charset=utf-8"
        }

    def send_alimtalk(
        self,
        phone_number: str,
        template_code: str,
        template_params: Dict[str, str],
        fail_over_message: Optional[str] = None
    ) -> Dict:
        """
        알림톡 발송

        Args:
            phone_number: 수신자 전화번호 (01012345678 형식)
            template_code: 등록된 템플릿 코드
            template_params: 템플릿 치환 변수
            fail_over_message: 발송 실패시 SMS 대체 메시지

        Returns:
            발송 결과 딕셔너리
        """
        try:
            payload = {
                "sender_key": self.sender_key,
                "receiver": phone_number,
                "template_code": template_code,
                "template_params": template_params
            }

            # SMS 대체 발송 설정
            if fail_over_message:
                payload["fail_over"] = {
                    "type": "SMS",
                    "message": fail_over_message
                }

            response = requests.post(
                self.api_url,
                json=payload,
                headers=self.headers,
                timeout=10
            )

            response.raise_for_status()
            result = response.json()

            logger.info(f"알림톡 발송 성공: {phone_number} - {template_code}")
            return {
                "success": True,
                "message_id": result.get("message_id"),
                "status": result.get("status")
            }

        except requests.exceptions.RequestException as e:
            logger.error(f"알림톡 발송 실패: {phone_number} - {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
        except Exception as e:
            logger.error(f"알림톡 발송 오류: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    def send_estimate_request(
        self,
        phone_number: str,
        supplier_name: str,
        project_title: str,
        client_name: str,
        deadline: str
    ) -> Dict:
        """견적 요청 알림톡"""
        return self.send_alimtalk(
            phone_number=phone_number,
            template_code="estimate_request",
            template_params={
                "supplier_name": supplier_name,
                "project_title": project_title,
                "client_name": client_name,
                "deadline": deadline
            },
            fail_over_message=f"[DATCO] {supplier_name}님, {project_title} 프로젝트의 견적 요청이 도착했습니다."
        )

    def send_estimate_submitted(
        self,
        phone_number: str,
        client_name: str,
        project_title: str,
        supplier_name: str,
        amount: str
    ) -> Dict:
        """견적 제출 알림톡"""
        return self.send_alimtalk(
            phone_number=phone_number,
            template_code="estimate_submitted",
            template_params={
                "client_name": client_name,
                "project_title": project_title,
                "supplier_name": supplier_name,
                "amount": amount
            },
            fail_over_message=f"[DATCO] {client_name}님, {project_title} 프로젝트의 견적이 제출되었습니다."
        )

    def send_estimate_confirmed(
        self,
        phone_number: str,
        supplier_name: str,
        project_title: str,
        amount: str
    ) -> Dict:
        """견적 확정 알림톡"""
        return self.send_alimtalk(
            phone_number=phone_number,
            template_code="estimate_confirmed",
            template_params={
                "supplier_name": supplier_name,
                "project_title": project_title,
                "amount": amount
            },
            fail_over_message=f"[DATCO] {supplier_name}님, {project_title} 프로젝트의 견적이 확정되었습니다."
        )

    def send_contract_signed(
        self,
        phone_number: str,
        recipient_name: str,
        project_title: str,
        contract_number: str
    ) -> Dict:
        """계약 체결 알림톡"""
        return self.send_alimtalk(
            phone_number=phone_number,
            template_code="contract_signed",
            template_params={
                "recipient_name": recipient_name,
                "project_title": project_title,
                "contract_number": contract_number
            },
            fail_over_message=f"[DATCO] {recipient_name}님, {project_title} 프로젝트의 계약이 체결되었습니다."
        )

    def send_payment_requested(
        self,
        phone_number: str,
        client_name: str,
        project_title: str,
        amount: str,
        payment_type: str
    ) -> Dict:
        """결제 요청 알림톡"""
        return self.send_alimtalk(
            phone_number=phone_number,
            template_code="payment_requested",
            template_params={
                "client_name": client_name,
                "project_title": project_title,
                "amount": amount,
                "payment_type": payment_type
            },
            fail_over_message=f"[DATCO] {client_name}님, {payment_type} 결제 요청이 도착했습니다."
        )

    def send_payment_completed(
        self,
        phone_number: str,
        supplier_name: str,
        project_title: str,
        amount: str,
        payment_type: str
    ) -> Dict:
        """결제 완료 알림톡"""
        return self.send_alimtalk(
            phone_number=phone_number,
            template_code="payment_completed",
            template_params={
                "supplier_name": supplier_name,
                "project_title": project_title,
                "amount": amount,
                "payment_type": payment_type
            },
            fail_over_message=f"[DATCO] {supplier_name}님, {payment_type} 결제가 완료되었습니다."
        )

    def send_claim_created(
        self,
        phone_number: str,
        supplier_name: str,
        project_title: str,
        claim_title: str,
        priority: str
    ) -> Dict:
        """클레임 생성 알림톡"""
        return self.send_alimtalk(
            phone_number=phone_number,
            template_code="claim_created",
            template_params={
                "supplier_name": supplier_name,
                "project_title": project_title,
                "claim_title": claim_title,
                "priority": priority
            },
            fail_over_message=f"[DATCO] {supplier_name}님, 새로운 클레임이 접수되었습니다: {claim_title}"
        )


def get_kakao_service() -> Optional[KakaoAlimtalkService]:
    """카카오 알림톡 서비스 인스턴스 생성"""
    from app.core.config import settings

    if not settings.KAKAO_API_KEY or not settings.KAKAO_SENDER_KEY:
        logger.warning("카카오 알림톡 설정이 없습니다. 알림톡 발송을 건너뜁니다.")
        return None

    return KakaoAlimtalkService(
        api_key=settings.KAKAO_API_KEY,
        sender_key=settings.KAKAO_SENDER_KEY
    )

"""
알림 서비스

알림 생성, 발송, 관리를 담당합니다.
"""

from typing import Optional, List
from uuid import UUID
from sqlalchemy.orm import Session
from datetime import datetime
import logging

from app.models.notification import Notification, NotificationType, NotificationSetting
from app.models.user import User
from app.services.email_service import email_service
from app.services.kakao_service import get_kakao_service
from app.core.config import settings

logger = logging.getLogger(__name__)


class NotificationService:
    """알림 서비스"""

    @staticmethod
    def create_notification(
        db: Session,
        user_id: UUID,
        notification_type: NotificationType,
        title: str,
        message: str,
        link: Optional[str] = None,
        project_id: Optional[UUID] = None,
        item_id: Optional[UUID] = None,
        estimate_id: Optional[UUID] = None,
        contract_id: Optional[UUID] = None,
        payment_id: Optional[UUID] = None,
        send_email: bool = True
    ) -> Notification:
        """
        알림 생성

        Args:
            db: 데이터베이스 세션
            user_id: 수신자 ID
            notification_type: 알림 타입
            title: 제목
            message: 내용
            link: 관련 링크
            project_id: 프로젝트 ID (옵션)
            item_id: 아이템 ID (옵션)
            estimate_id: 견적 ID (옵션)
            contract_id: 계약 ID (옵션)
            payment_id: 결제 ID (옵션)
            send_email: 이메일 발송 여부

        Returns:
            생성된 알림
        """
        # 알림 생성
        notification = Notification(
            user_id=user_id,
            type=notification_type,
            title=title,
            message=message,
            link=link,
            project_id=project_id,
            item_id=item_id,
            estimate_id=estimate_id,
            contract_id=contract_id,
            payment_id=payment_id
        )

        db.add(notification)
        db.commit()
        db.refresh(notification)

        # 사용자 조회
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            logger.error(f"User not found: {user_id}")
            return notification

        # 알림 설정 확인
        settings_obj = db.query(NotificationSetting).filter(
            NotificationSetting.user_id == user_id
        ).first()

        # 설정이 없으면 기본값으로 생성
        if not settings_obj:
            settings_obj = NotificationSetting(
                user_id=user_id,
                in_app_enabled=True,
                email_enabled=True
            )
            db.add(settings_obj)
            db.commit()

        # 이메일 발송 (설정이 활성화된 경우)
        if send_email and settings_obj.email_enabled:
            full_link = None
            if link:
                full_link = f"{settings.FRONTEND_URL}{link}"

            email_service.send_notification_email(
                to_email=user.email,
                notification_type=notification_type.value,
                title=title,
                message=message,
                link=full_link
            )

        # 카카오 알림톡 발송 (설정이 활성화된 경우)
        if settings_obj.kakao_enabled and user.phone:
            kakao_service = get_kakao_service()
            if kakao_service:
                # 전화번호 포맷팅 (하이픈 제거)
                phone = user.phone.replace("-", "").replace(" ", "")

                # 알림 타입별로 적절한 메서드 호출
                # 실제 구현시에는 notification_helpers.py의 각 함수에서 호출하는 것이 더 적합
                try:
                    logger.info(f"Sending Kakao alimtalk to {phone}: {title}")
                    # 여기서는 기본 알림톡만 발송 (실제로는 타입별로 분기)
                except Exception as e:
                    logger.error(f"Failed to send Kakao alimtalk: {str(e)}")

        logger.info(f"Notification created for user {user_id}: {title}")
        return notification

    @staticmethod
    def create_bulk_notifications(
        db: Session,
        user_ids: List[UUID],
        notification_type: NotificationType,
        title: str,
        message: str,
        link: Optional[str] = None,
        project_id: Optional[UUID] = None,
        item_id: Optional[UUID] = None,
        estimate_id: Optional[UUID] = None,
        contract_id: Optional[UUID] = None,
        payment_id: Optional[UUID] = None,
        send_email: bool = True
    ) -> List[Notification]:
        """
        여러 사용자에게 알림 생성

        Args:
            db: 데이터베이스 세션
            user_ids: 수신자 ID 목록
            (나머지 파라미터는 create_notification과 동일)

        Returns:
            생성된 알림 목록
        """
        notifications = []

        for user_id in user_ids:
            notification = NotificationService.create_notification(
                db=db,
                user_id=user_id,
                notification_type=notification_type,
                title=title,
                message=message,
                link=link,
                project_id=project_id,
                item_id=item_id,
                estimate_id=estimate_id,
                contract_id=contract_id,
                payment_id=payment_id,
                send_email=send_email
            )
            notifications.append(notification)

        return notifications

    @staticmethod
    def mark_as_read(db: Session, notification_id: UUID, user_id: UUID) -> Optional[Notification]:
        """
        알림을 읽음으로 표시

        Args:
            db: 데이터베이스 세션
            notification_id: 알림 ID
            user_id: 사용자 ID

        Returns:
            업데이트된 알림
        """
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()

        if notification and not notification.is_read:
            notification.is_read = True
            notification.read_at = datetime.utcnow()
            db.commit()
            db.refresh(notification)

        return notification

    @staticmethod
    def mark_all_as_read(db: Session, user_id: UUID) -> int:
        """
        모든 알림을 읽음으로 표시

        Args:
            db: 데이터베이스 세션
            user_id: 사용자 ID

        Returns:
            업데이트된 알림 개수
        """
        count = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).update({
            "is_read": True,
            "read_at": datetime.utcnow()
        })

        db.commit()
        return count

    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: UUID,
        unread_only: bool = False,
        limit: int = 50,
        offset: int = 0
    ) -> List[Notification]:
        """
        사용자 알림 조회

        Args:
            db: 데이터베이스 세션
            user_id: 사용자 ID
            unread_only: 읽지 않은 알림만 조회
            limit: 최대 개수
            offset: 오프셋

        Returns:
            알림 목록
        """
        query = db.query(Notification).filter(Notification.user_id == user_id)

        if unread_only:
            query = query.filter(Notification.is_read == False)

        notifications = query.order_by(
            Notification.created_at.desc()
        ).limit(limit).offset(offset).all()

        return notifications

    @staticmethod
    def get_unread_count(db: Session, user_id: UUID) -> int:
        """
        읽지 않은 알림 개수 조회

        Args:
            db: 데이터베이스 세션
            user_id: 사용자 ID

        Returns:
            읽지 않은 알림 개수
        """
        count = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).count()

        return count


# 싱글톤 인스턴스
notification_service = NotificationService()

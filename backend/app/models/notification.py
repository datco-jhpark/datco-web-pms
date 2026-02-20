from sqlalchemy import Column, String, Boolean, DateTime, Text, ForeignKey, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum

from app.core.database import Base


class NotificationType(str, enum.Enum):
    """알림 타입"""
    # 프로젝트 관련
    PROJECT_CREATED = "project_created"
    PROJECT_STATUS_CHANGED = "project_status_changed"

    # 견적 관련
    ESTIMATE_REQUESTED = "estimate_requested"  # 견적 요청됨 (→ 공급사)
    ESTIMATE_SUBMITTED = "estimate_submitted"  # 견적 제출됨 (→ 클라이언트/관리자)
    ESTIMATE_CONFIRMED = "estimate_confirmed"  # 견적 확정됨 (→ 공급사)
    ESTIMATE_REJECTED = "estimate_rejected"    # 견적 반려됨 (→ 공급사)

    # 계약 관련
    CONTRACT_CREATED = "contract_created"      # 계약 생성됨 (→ 모든 당사자)
    CONTRACT_SIGNATURE_REQUESTED = "contract_signature_requested"  # 서명 요청 (→ 해당 역할)
    CONTRACT_SIGNED = "contract_signed"        # 계약 체결 완료 (→ 모든 당사자)

    # 결제 관련
    PAYMENT_REQUESTED = "payment_requested"    # 결제 요청됨 (→ 클라이언트)
    PAYMENT_APPROVED = "payment_approved"      # 결제 승인됨 (→ 공급사)
    PAYMENT_PAID = "payment_paid"              # 결제 완료됨 (→ 모든 당사자)

    # 시스템
    SYSTEM_ANNOUNCEMENT = "system_announcement"


class NotificationChannel(str, enum.Enum):
    """알림 채널"""
    IN_APP = "in_app"      # 인앱 알림
    EMAIL = "email"        # 이메일
    SMS = "sms"            # SMS (미래)
    KAKAO = "kakao"        # 카카오 알림톡 (미래)


class Notification(Base):
    """알림 테이블"""
    __tablename__ = "notifications"
    __table_args__ = {'extend_existing': True}

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # 수신자
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    # 알림 정보
    type = Column(SQLEnum(NotificationType), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)

    # 관련 엔티티
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=True)
    item_id = Column(UUID(as_uuid=True), ForeignKey("items.id"), nullable=True)
    estimate_id = Column(UUID(as_uuid=True), ForeignKey("estimates.id"), nullable=True)
    contract_id = Column(UUID(as_uuid=True), ForeignKey("contracts.id"), nullable=True)
    payment_id = Column(UUID(as_uuid=True), ForeignKey("payments.id"), nullable=True)

    # 링크 (프론트엔드 라우팅)
    link = Column(String(500), nullable=True)

    # 상태
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime, nullable=True)

    # 메타데이터
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User")
    project = relationship("Project")
    item = relationship("Item")
    estimate = relationship("Estimate")
    contract = relationship("Contract")
    payment = relationship("Payment")


class NotificationSetting(Base):
    """사용자별 알림 설정"""
    __tablename__ = "notification_settings"
    __table_args__ = {'extend_existing': True}

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, unique=True)

    # 채널별 설정
    in_app_enabled = Column(Boolean, default=True)
    email_enabled = Column(Boolean, default=True)
    sms_enabled = Column(Boolean, default=False)
    kakao_enabled = Column(Boolean, default=False)

    # 알림 타입별 설정 (JSON)
    # 예: {"estimate_requested": true, "payment_paid": false}
    # 기본값은 모두 활성화

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User")

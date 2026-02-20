from sqlalchemy import Column, String, Text, Boolean, DateTime, ForeignKey, Enum as SQLEnum, Integer
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum

from app.core.database import Base


class ClaimType(str, enum.Enum):
    """클레임 타입"""
    QUALITY = "quality"          # 품질 문제
    DELIVERY = "delivery"        # 납기 문제
    SPECIFICATION = "specification"  # 사양 불일치
    DAMAGE = "damage"            # 파손/손상
    OTHER = "other"              # 기타


class ClaimStatus(str, enum.Enum):
    """클레임 상태"""
    SUBMITTED = "submitted"      # 제출됨
    REVIEWING = "reviewing"      # 검토 중
    ACTION_REQUIRED = "action_required"  # 조치 필요
    IN_PROGRESS = "in_progress"  # 진행 중
    RESOLVED = "resolved"        # 해결됨
    CLOSED = "closed"            # 완료됨
    REJECTED = "rejected"        # 거절됨


class ClaimPriority(str, enum.Enum):
    """클레임 우선순위"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class ClaimActionType(str, enum.Enum):
    """조치 타입"""
    INSPECTION = "inspection"    # 검사
    REPAIR = "repair"            # 수리
    REPLACEMENT = "replacement"  # 교체
    REFUND = "refund"            # 환불
    REWORK = "rework"            # 재작업
    OTHER = "other"              # 기타


class Claim(Base):
    """클레임 요청"""
    __tablename__ = "claims"
    __table_args__ = {'extend_existing': True}

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    claim_number = Column(String(50), unique=True, nullable=False)

    # 관련 엔티티
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    item_id = Column(UUID(as_uuid=True), ForeignKey("items.id"), nullable=True)
    contract_id = Column(UUID(as_uuid=True), ForeignKey("contracts.id"), nullable=True)

    # 요청자 정보
    requester_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    requester_role = Column(String(20))  # client, admin

    # 담당자 (공급사)
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)

    # 클레임 정보
    type = Column(SQLEnum(ClaimType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    priority = Column(SQLEnum(ClaimPriority, values_callable=lambda x: [e.value for e in x]), default=ClaimPriority.MEDIUM)
    status = Column(SQLEnum(ClaimStatus, values_callable=lambda x: [e.value for e in x]), default=ClaimStatus.SUBMITTED)

    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)

    # 발생 정보
    occurrence_date = Column(DateTime, nullable=True)
    detected_date = Column(DateTime, default=datetime.utcnow)

    # 해결 정보
    assigned_to = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)

    # 메타데이터
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    project = relationship("Project")
    item = relationship("Item")
    contract = relationship("Contract")
    requester = relationship("User", foreign_keys=[requester_id])
    supplier = relationship("User", foreign_keys=[supplier_id])
    assigned_user = relationship("User", foreign_keys=[assigned_to])
    comments = relationship("ClaimComment", back_populates="claim", cascade="all, delete-orphan")
    actions = relationship("ClaimAction", back_populates="claim", cascade="all, delete-orphan")
    files = relationship("ClaimFile", back_populates="claim", cascade="all, delete-orphan")


class ClaimComment(Base):
    """클레임 댓글"""
    __tablename__ = "claim_comments"
    __table_args__ = {'extend_existing': True}

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    claim_id = Column(UUID(as_uuid=True), ForeignKey("claims.id"), nullable=False)

    # 작성자
    author_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    # 댓글 내용
    content = Column(Text, nullable=False)

    # 내부 댓글 여부 (공급사에게 보이지 않음)
    is_internal = Column(Boolean, default=False)

    # 메타데이터
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    claim = relationship("Claim", back_populates="comments")
    author = relationship("User")


class ClaimAction(Base):
    """클레임 조치 사항"""
    __tablename__ = "claim_actions"
    __table_args__ = {'extend_existing': True}

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    claim_id = Column(UUID(as_uuid=True), ForeignKey("claims.id"), nullable=False)

    # 조치 정보
    action_type = Column(SQLEnum(ClaimActionType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)

    # 담당자
    assigned_to = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)

    # 일정
    due_date = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    # 상태
    is_completed = Column(Boolean, default=False)

    # 결과
    result_notes = Column(Text, nullable=True)

    # 메타데이터
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    claim = relationship("Claim", back_populates="actions")
    assigned_user = relationship("User", foreign_keys=[assigned_to])
    creator = relationship("User", foreign_keys=[created_by])


class ClaimFile(Base):
    """클레임 첨부 파일"""
    __tablename__ = "claim_files"
    __table_args__ = {'extend_existing': True}

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    claim_id = Column(UUID(as_uuid=True), ForeignKey("claims.id"), nullable=False)

    # 파일 정보
    filename = Column(String(255), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_type = Column(String(50))  # image, document, etc.
    file_size = Column(Integer)  # bytes

    # 설명
    description = Column(String(500), nullable=True)

    # 업로드 정보
    uploaded_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    claim = relationship("Claim", back_populates="files")
    uploader = relationship("User")

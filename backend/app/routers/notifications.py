from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from uuid import UUID
from datetime import datetime

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.notification import Notification, NotificationType, NotificationSetting
from app.services.notification_service import notification_service

router = APIRouter()


# Schemas
class NotificationResponse(BaseModel):
    id: UUID
    type: str
    title: str
    message: str
    link: Optional[str]
    is_read: bool
    read_at: Optional[datetime]
    created_at: datetime

    # 관련 엔티티 ID
    project_id: Optional[UUID]
    item_id: Optional[UUID]
    estimate_id: Optional[UUID]
    contract_id: Optional[UUID]
    payment_id: Optional[UUID]

    class Config:
        from_attributes = True


class NotificationSettingResponse(BaseModel):
    in_app_enabled: bool
    email_enabled: bool
    sms_enabled: bool
    kakao_enabled: bool

    class Config:
        from_attributes = True


class NotificationSettingUpdate(BaseModel):
    in_app_enabled: Optional[bool] = None
    email_enabled: Optional[bool] = None
    sms_enabled: Optional[bool] = None
    kakao_enabled: Optional[bool] = None


class UnreadCountResponse(BaseModel):
    count: int


@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    unread_only: bool = False,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    현재 사용자의 알림 목록 조회

    - **unread_only**: 읽지 않은 알림만 조회
    - **limit**: 최대 개수 (기본 50)
    - **offset**: 오프셋 (기본 0)
    """
    notifications = notification_service.get_user_notifications(
        db=db,
        user_id=current_user.id,
        unread_only=unread_only,
        limit=limit,
        offset=offset
    )

    return notifications


@router.get("/unread-count", response_model=UnreadCountResponse)
async def get_unread_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    읽지 않은 알림 개수 조회
    """
    count = notification_service.get_unread_count(
        db=db,
        user_id=current_user.id
    )

    return {"count": count}


@router.patch("/{notification_id}/read")
async def mark_notification_as_read(
    notification_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    특정 알림을 읽음으로 표시
    """
    notification = notification_service.mark_as_read(
        db=db,
        notification_id=notification_id,
        user_id=current_user.id
    )

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    return {"success": True, "message": "Notification marked as read"}


@router.post("/mark-all-read")
async def mark_all_notifications_as_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    모든 알림을 읽음으로 표시
    """
    count = notification_service.mark_all_as_read(
        db=db,
        user_id=current_user.id
    )

    return {"success": True, "message": f"{count} notifications marked as read"}


@router.get("/settings", response_model=NotificationSettingResponse)
async def get_notification_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    현재 사용자의 알림 설정 조회
    """
    settings = db.query(NotificationSetting).filter(
        NotificationSetting.user_id == current_user.id
    ).first()

    # 설정이 없으면 기본값으로 생성
    if not settings:
        settings = NotificationSetting(
            user_id=current_user.id,
            in_app_enabled=True,
            email_enabled=True,
            sms_enabled=False,
            kakao_enabled=False
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings


@router.patch("/settings", response_model=NotificationSettingResponse)
async def update_notification_settings(
    update_data: NotificationSettingUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    알림 설정 수정
    """
    settings = db.query(NotificationSetting).filter(
        NotificationSetting.user_id == current_user.id
    ).first()

    # 설정이 없으면 생성
    if not settings:
        settings = NotificationSetting(user_id=current_user.id)
        db.add(settings)

    # 업데이트
    update_dict = update_data.dict(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(settings, field, value)

    settings.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(settings)

    return settings

from pydantic import BaseModel, UUID4, Field
from typing import Optional, List
from datetime import datetime, date
from decimal import Decimal

# Estimate Schemas

class EstimateItemCreate(BaseModel):
    item_id: UUID4
    unit_price: Decimal
    quantity: int
    subtotal: Decimal

class EstimateItemResponse(BaseModel):
    id: UUID4
    estimate_id: UUID4
    item_id: Optional[UUID4] = None
    unit_price: Decimal
    quantity: int
    subtotal: Decimal
    created_at: datetime

    class Config:
        from_attributes = True


class EstimateBase(BaseModel):
    estimate_type: Optional[str] = None  # cp, dc, cpdc
    total_amount: Optional[Decimal] = None

    # 날짜 정보
    sample_date: Optional[date] = None
    mold_completion_date: Optional[date] = None
    estimate_date: Optional[date] = None
    validity_date: Optional[date] = None

    # 파일 정보 (자사양식)
    file_url: Optional[str] = None
    file_description: Optional[str] = None

    # 발주처 정보 (닷코양식)
    client_name: Optional[str] = None
    client_business_number: Optional[str] = None
    client_address: Optional[str] = None
    contact_name: Optional[str] = None
    business_type: Optional[str] = None
    business_category: Optional[str] = None
    manager_name: Optional[str] = None
    manager_phone: Optional[str] = None

    # 기타
    location: Optional[str] = None
    domestic_foreign: Optional[str] = None
    special_notes: Optional[str] = None
    order_content: Optional[str] = None
    additional_info: Optional[str] = None


class EstimateCreate(EstimateBase):
    """견적서 제출"""
    project_id: UUID4
    item_id: Optional[UUID4] = None
    supplier_id: UUID4
    estimate_items: Optional[List[EstimateItemCreate]] = Field(default_factory=list)


class EstimateUpdate(BaseModel):
    """견적서 수정"""
    estimate_type: Optional[str] = None
    total_amount: Optional[Decimal] = None
    status: Optional[str] = None

    sample_date: Optional[date] = None
    mold_completion_date: Optional[date] = None
    estimate_date: Optional[date] = None
    validity_date: Optional[date] = None

    file_url: Optional[str] = None
    file_description: Optional[str] = None

    client_name: Optional[str] = None
    client_business_number: Optional[str] = None
    client_address: Optional[str] = None
    contact_name: Optional[str] = None
    business_type: Optional[str] = None
    business_category: Optional[str] = None
    manager_name: Optional[str] = None
    manager_phone: Optional[str] = None

    location: Optional[str] = None
    domestic_foreign: Optional[str] = None
    special_notes: Optional[str] = None
    order_content: Optional[str] = None
    additional_info: Optional[str] = None
    rejection_reason: Optional[str] = None


class EstimateResponse(EstimateBase):
    id: UUID4
    estimate_number: Optional[str] = None
    project_id: UUID4
    item_id: Optional[UUID4] = None
    supplier_id: UUID4
    status: str
    rejection_reason: Optional[str] = None
    manager_id: Optional[str] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    # Include relationships
    estimate_items: List[EstimateItemResponse] = Field(default_factory=list)

    class Config:
        from_attributes = True


# Estimate Confirm Schemas

class EstimateConfirmRequest(BaseModel):
    """
    견적 확정 요청
    원본 PHP: ajax_common2.php - dotco_comple_ok
    """
    estimate_id: UUID4


class PaymentInfo(BaseModel):
    """결제 정보"""
    total_amount: Decimal  # 총 금액 (VAT 포함)
    down_payment: Decimal  # 착수금 (30%)
    mid_payment: Decimal  # 중도금 (40%)
    balance_payment: Decimal  # 잔금 (30%)


class EstimateConfirmResponse(BaseModel):
    """견적 확정 결과"""
    success: bool
    message: str
    estimate_id: Optional[UUID4] = None
    payment_info: Optional[PaymentInfo] = None
    merged_specification: bool = False  # 시방서 병합 여부

    class Config:
        from_attributes = True


# Estimate Reject Schemas

class EstimateRejectRequest(BaseModel):
    """견적 거절 요청"""
    estimate_id: UUID4
    rejection_reason: str


class EstimateRejectResponse(BaseModel):
    """견적 거절 결과"""
    success: bool
    message: str
    estimate_id: Optional[UUID4] = None

    class Config:
        from_attributes = True

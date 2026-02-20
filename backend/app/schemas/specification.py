from pydantic import BaseModel, UUID4, Field
from uuid import UUID
from typing import Optional, Dict, List, Any
from datetime import datetime
from decimal import Decimal

# Specification Schemas (닷코 시방서)

class SpecificationBase(BaseModel):
    # 제품 정보
    product_number: Optional[str] = None
    product_name: Optional[str] = None
    material: Optional[str] = None  # 재료재질
    thickness: Optional[str] = None  # 소재두께

    # 재료 정보
    material_width: Optional[str] = None  # 소재폭
    gravity: Optional[str] = None  # 비중
    length: Optional[str] = None  # 장변
    width: Optional[str] = None  # 단변

    # 중량 정보
    net_weight: Optional[str] = None
    unit_weight: Optional[str] = None  # EA중량

    # 공정 정보
    cvt: Optional[str] = None
    process_names: Optional[List[str]] = Field(default_factory=list)  # JSON
    process_specs: Optional[List[str]] = Field(default_factory=list)  # JSON

    # 설비/기능 정보
    warranty_shot: Optional[str] = None
    warranty_shot2: Optional[str] = None
    continuous_production_qty: Optional[str] = None
    continuous_production_qty2: Optional[str] = None

    # 금형 제작 공정
    mold_cavity_product: Optional[str] = None
    mold_core_product: Optional[str] = None
    mold_material: Optional[str] = None
    mold_size: Optional[str] = None
    mold_weight: Optional[str] = None
    mold_type: Optional[str] = None

    # 공정 세부 정보
    programming: Optional[str] = None
    transport: Optional[str] = None
    robot: Optional[str] = None
    assembly: Optional[str] = None
    inspection: Optional[str] = None
    packaging: Optional[str] = None

    # 품질 정보
    tolerance: Optional[str] = None
    surface_treatment: Optional[str] = None
    heat_treatment: Optional[str] = None
    hardness: Optional[str] = None

    # 생산 정보
    cycle_time: Optional[str] = None
    cavity_count: Optional[int] = None
    runner_type: Optional[str] = None
    gate_type: Optional[str] = None
    cooling_time: Optional[str] = None

    # 설비 사양
    press_tonnage: Optional[str] = None
    injection_machine: Optional[str] = None
    welding_spec: Optional[str] = None

    # 비용 관련
    unit_price: Optional[Decimal] = None
    mold_cost: Optional[Decimal] = None

    # 일정 정보
    lead_time: Optional[str] = None
    mold_lead_time: Optional[str] = None

    # 구조 정보 (sp_struc1~sp_struc27)
    struc1: Optional[str] = None
    struc2: Optional[str] = None
    struc3: Optional[str] = None
    struc4: Optional[str] = None
    struc5: Optional[str] = None
    struc6: Optional[str] = None
    struc7: Optional[str] = None
    struc8: Optional[str] = None
    struc9: Optional[str] = None
    struc10: Optional[str] = None
    struc11: Optional[str] = None
    struc12: Optional[str] = None
    struc13: Optional[str] = None
    struc14: Optional[str] = None
    struc15: Optional[str] = None
    struc16: Optional[str] = None
    struc17: Optional[str] = None
    struc18: Optional[str] = None
    struc19: Optional[str] = None
    struc20: Optional[str] = None
    struc21: Optional[str] = None
    struc22: Optional[str] = None
    struc23: Optional[str] = None
    struc24: Optional[str] = None
    struc25: Optional[str] = None
    struc26: Optional[str] = None
    struc27: Optional[str] = None

    # 서술 정보 (sp_des1~sp_des8)
    des1: Optional[str] = None
    des2: Optional[str] = None
    des3: Optional[str] = None
    des4: Optional[str] = None
    des5: Optional[str] = None
    des6: Optional[str] = None
    des7: Optional[str] = None
    des8: Optional[str] = None

    # 도면/이미지
    drawings: Optional[List[str]] = Field(default_factory=list)  # JSON
    images: Optional[List[str]] = Field(default_factory=list)  # JSON

    # 기타
    notes: Optional[str] = None

class SpecificationCreate(SpecificationBase):
    item_id: UUID4

class SpecificationUpdate(BaseModel):
    # 모든 필드 Optional
    product_number: Optional[str] = None
    product_name: Optional[str] = None
    material: Optional[str] = None
    thickness: Optional[str] = None
    material_width: Optional[str] = None
    gravity: Optional[str] = None
    length: Optional[str] = None
    width: Optional[str] = None
    net_weight: Optional[str] = None
    unit_weight: Optional[str] = None
    cvt: Optional[str] = None
    process_names: Optional[List[str]] = None
    process_specs: Optional[List[str]] = None
    warranty_shot: Optional[str] = None
    warranty_shot2: Optional[str] = None
    continuous_production_qty: Optional[str] = None
    continuous_production_qty2: Optional[str] = None

    # 금형 제작 공정
    mold_cavity_product: Optional[str] = None
    mold_core_product: Optional[str] = None
    mold_material: Optional[str] = None
    mold_size: Optional[str] = None
    mold_weight: Optional[str] = None
    mold_type: Optional[str] = None

    # 공정 세부 정보
    programming: Optional[str] = None
    transport: Optional[str] = None
    robot: Optional[str] = None
    assembly: Optional[str] = None
    inspection: Optional[str] = None
    packaging: Optional[str] = None

    # 품질 정보
    tolerance: Optional[str] = None
    surface_treatment: Optional[str] = None
    heat_treatment: Optional[str] = None
    hardness: Optional[str] = None

    # 생산 정보
    cycle_time: Optional[str] = None
    cavity_count: Optional[int] = None
    runner_type: Optional[str] = None
    gate_type: Optional[str] = None
    cooling_time: Optional[str] = None

    # 설비 사양
    press_tonnage: Optional[str] = None
    injection_machine: Optional[str] = None
    welding_spec: Optional[str] = None

    # 비용 관련
    unit_price: Optional[Decimal] = None
    mold_cost: Optional[Decimal] = None

    # 일정 정보
    lead_time: Optional[str] = None
    mold_lead_time: Optional[str] = None

    # 구조 정보
    struc1: Optional[str] = None
    struc2: Optional[str] = None
    struc3: Optional[str] = None
    struc4: Optional[str] = None
    struc5: Optional[str] = None
    struc6: Optional[str] = None
    struc7: Optional[str] = None
    struc8: Optional[str] = None
    struc9: Optional[str] = None
    struc10: Optional[str] = None
    struc11: Optional[str] = None
    struc12: Optional[str] = None
    struc13: Optional[str] = None
    struc14: Optional[str] = None
    struc15: Optional[str] = None
    struc16: Optional[str] = None
    struc17: Optional[str] = None
    struc18: Optional[str] = None
    struc19: Optional[str] = None
    struc20: Optional[str] = None
    struc21: Optional[str] = None
    struc22: Optional[str] = None
    struc23: Optional[str] = None
    struc24: Optional[str] = None
    struc25: Optional[str] = None
    struc26: Optional[str] = None
    struc27: Optional[str] = None

    # 서술 정보
    des1: Optional[str] = None
    des2: Optional[str] = None
    des3: Optional[str] = None
    des4: Optional[str] = None
    des5: Optional[str] = None
    des6: Optional[str] = None
    des7: Optional[str] = None
    des8: Optional[str] = None

    drawings: Optional[List[str]] = None
    images: Optional[List[str]] = None
    notes: Optional[str] = None

class SpecificationResponse(SpecificationBase):
    id: UUID4
    item_id: UUID4
    process_count: Optional[int] = None
    version: int
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Supplier Specification Schemas (공급사 시방서)

class SupplSpecificationBase(BaseModel):
    spec_type: Optional[str] = None  # 작업 타입
    cvt: Optional[str] = None
    thickness: Optional[str] = None
    length: Optional[str] = None
    width: Optional[str] = None
    unit_weight: Optional[str] = None
    process_names: Optional[List[str]] = Field(default_factory=list)  # JSON
    process_specs: Optional[List[str]] = Field(default_factory=list)  # JSON
    price: Optional[Decimal] = None  # 견적 금액

class SupplSpecificationCreate(SupplSpecificationBase):
    item_id: UUID4
    supplier_id: UUID4

class SupplSpecificationUpdate(BaseModel):
    spec_type: Optional[str] = None
    cvt: Optional[str] = None
    thickness: Optional[str] = None
    length: Optional[str] = None
    width: Optional[str] = None
    unit_weight: Optional[str] = None
    process_names: Optional[List[str]] = None
    process_specs: Optional[List[str]] = None
    price: Optional[Decimal] = None

class SupplSpecificationResponse(SupplSpecificationBase):
    id: UUID4
    item_id: UUID4
    supplier_id: UUID4
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Specification Merge Schemas (시방서 병합)

class SpecificationMergeRequest(BaseModel):
    """
    시방서 병합 요청
    공급사 시방서 → 닷코 시방서로 데이터 병합
    """
    supplier_spec_id: UUID4  # 공급사 시방서 ID

class SpecificationMergeResponse(BaseModel):
    """시방서 병합 결과"""
    success: bool
    message: str
    specification_id: Optional[UUID4] = None
    merged_fields: Optional[List[str]] = None  # 병합된 필드 목록

    class Config:
        from_attributes = True

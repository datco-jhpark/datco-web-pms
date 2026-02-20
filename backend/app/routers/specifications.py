from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.core.storage import storage
from app.models.user import User
from app.models.project import Specification, SupplSpecification, Item
from app.schemas.specification import (
    SpecificationCreate,
    SpecificationUpdate,
    SpecificationResponse,
    SupplSpecificationCreate,
    SupplSpecificationUpdate,
    SupplSpecificationResponse,
    SpecificationMergeRequest,
    SpecificationMergeResponse
)

router = APIRouter(prefix="/api/specifications", tags=["specifications"])


# ==================== 닷코 시방서 API ====================

@router.post("", response_model=SpecificationResponse, status_code=status.HTTP_201_CREATED)
def create_specification(
    spec_data: SpecificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    닷코 시방서 생성
    """
    # 아이템 존재 확인
    item = db.query(Item).filter(Item.id == spec_data.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # 이미 시방서가 있는지 확인
    existing = db.query(Specification).filter(Specification.item_id == spec_data.item_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Specification already exists for this item")

    # 공정 개수 계산 (빈 문자열 제외)
    process_count = 0
    if spec_data.process_names:
        process_count = len([name for name in spec_data.process_names if name and name.strip()])

    # 시방서 생성
    specification = Specification(
        **spec_data.model_dump(exclude={'item_id'}),
        item_id=spec_data.item_id,
        process_count=process_count,
        created_by=current_user.id
    )

    db.add(specification)

    # 아이템의 has_specification 플래그 업데이트
    item.has_specification = True

    db.commit()
    db.refresh(specification)

    return specification


@router.get("/{spec_id}", response_model=SpecificationResponse)
def get_specification(
    spec_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    시방서 조회
    """
    specification = db.query(Specification).filter(Specification.id == spec_id).first()
    if not specification:
        raise HTTPException(status_code=404, detail="Specification not found")

    return specification


@router.get("/item/{item_id}", response_model=SpecificationResponse)
def get_specification_by_item(
    item_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    아이템 ID로 시방서 조회
    """
    specification = db.query(Specification).filter(Specification.item_id == item_id).first()
    if not specification:
        raise HTTPException(status_code=404, detail="Specification not found for this item")

    return specification


@router.patch("/{spec_id}", response_model=SpecificationResponse)
def update_specification(
    spec_id: UUID,
    spec_data: SpecificationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    시방서 수정
    """
    specification = db.query(Specification).filter(Specification.id == spec_id).first()
    if not specification:
        raise HTTPException(status_code=404, detail="Specification not found")

    # 업데이트할 데이터 준비
    update_data = spec_data.model_dump(exclude_unset=True)

    # 공정명이 변경되면 공정 개수 재계산
    if 'process_names' in update_data:
        process_names = update_data['process_names']
        if process_names:
            process_count = len([name for name in process_names if name and name.strip()])
            update_data['process_count'] = process_count

    # 버전 증가
    update_data['version'] = specification.version + 1

    for key, value in update_data.items():
        setattr(specification, key, value)

    db.commit()
    db.refresh(specification)

    return specification


# ==================== 공급사 시방서 API ====================

@router.post("/supplier", response_model=SupplSpecificationResponse, status_code=status.HTTP_201_CREATED)
def create_supplier_specification(
    spec_data: SupplSpecificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    공급사 시방서 생성
    """
    # 아이템 존재 확인
    item = db.query(Item).filter(Item.id == spec_data.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # 같은 공급사의 시방서가 이미 있는지 확인
    existing = db.query(SupplSpecification).filter(
        SupplSpecification.item_id == spec_data.item_id,
        SupplSpecification.supplier_id == spec_data.supplier_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Supplier specification already exists for this item and supplier"
        )

    # 공급사 시방서 생성
    supplier_spec = SupplSpecification(**spec_data.model_dump())

    db.add(supplier_spec)
    db.commit()
    db.refresh(supplier_spec)

    return supplier_spec


@router.get("/supplier/{spec_id}", response_model=SupplSpecificationResponse)
def get_supplier_specification(
    spec_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    공급사 시방서 조회
    """
    supplier_spec = db.query(SupplSpecification).filter(SupplSpecification.id == spec_id).first()
    if not supplier_spec:
        raise HTTPException(status_code=404, detail="Supplier specification not found")

    return supplier_spec


@router.get("/supplier/item/{item_id}", response_model=List[SupplSpecificationResponse])
def get_supplier_specifications_by_item(
    item_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    아이템의 모든 공급사 시방서 조회
    """
    supplier_specs = db.query(SupplSpecification).filter(
        SupplSpecification.item_id == item_id
    ).all()

    return supplier_specs


@router.patch("/supplier/{spec_id}", response_model=SupplSpecificationResponse)
def update_supplier_specification(
    spec_id: UUID,
    spec_data: SupplSpecificationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    공급사 시방서 수정
    """
    supplier_spec = db.query(SupplSpecification).filter(SupplSpecification.id == spec_id).first()
    if not supplier_spec:
        raise HTTPException(status_code=404, detail="Supplier specification not found")

    # 업데이트
    update_data = spec_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(supplier_spec, key, value)

    db.commit()
    db.refresh(supplier_spec)

    return supplier_spec


# ==================== 시방서 병합 API ====================

@router.post("/merge", response_model=SpecificationMergeResponse)
def merge_specifications(
    merge_request: SpecificationMergeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    시방서 병합: 공급사 시방서 → 닷코 시방서

    원본 PHP 로직 (ajax_common2.php):
    - 공급사 시방서의 일부 필드를 닷코 시방서로 복사
    - 병합 필드: length, width, thickness, unit_weight, cvt, process_names, process_specs
    - 공정 개수는 process_names에서 빈 값 제외하고 계산
    """
    # 공급사 시방서 조회
    supplier_spec = db.query(SupplSpecification).filter(
        SupplSpecification.id == merge_request.supplier_spec_id
    ).first()

    if not supplier_spec:
        raise HTTPException(status_code=404, detail="Supplier specification not found")

    # 닷코 시방서 조회 (같은 아이템)
    specification = db.query(Specification).filter(
        Specification.item_id == supplier_spec.item_id
    ).first()

    if not specification:
        raise HTTPException(
            status_code=404,
            detail="Datco specification not found for this item. Please create it first."
        )

    # 병합할 필드 목록
    merged_fields = []

    # 공급사 시방서 → 닷코 시방서 병합
    if supplier_spec.length:
        specification.length = supplier_spec.length
        merged_fields.append("length")

    if supplier_spec.width:
        specification.width = supplier_spec.width
        merged_fields.append("width")

    if supplier_spec.thickness:
        specification.thickness = supplier_spec.thickness
        merged_fields.append("thickness")

    if supplier_spec.unit_weight:
        specification.unit_weight = supplier_spec.unit_weight
        merged_fields.append("unit_weight")

    if supplier_spec.cvt:
        specification.cvt = supplier_spec.cvt
        merged_fields.append("cvt")

    if supplier_spec.process_names:
        specification.process_names = supplier_spec.process_names
        merged_fields.append("process_names")

        # 공정 개수 계산 (빈 문자열 제외)
        process_count = len([name for name in supplier_spec.process_names if name and name.strip()])
        specification.process_count = process_count
        merged_fields.append("process_count")

    if supplier_spec.process_specs:
        specification.process_specs = supplier_spec.process_specs
        merged_fields.append("process_specs")

    # 버전 증가
    specification.version += 1

    # 아이템 정보도 업데이트 (원본 PHP 로직과 동일)
    item = db.query(Item).filter(Item.id == supplier_spec.item_id).first()
    if item:
        if supplier_spec.thickness:
            item.thickness = supplier_spec.thickness
        if supplier_spec.length:
            item.length = supplier_spec.length
        if supplier_spec.width:
            item.width = supplier_spec.width
        if supplier_spec.unit_weight:
            item.weight_per_unit = supplier_spec.unit_weight

    db.commit()
    db.refresh(specification)

    return SpecificationMergeResponse(
        success=True,
        message=f"Successfully merged {len(merged_fields)} fields from supplier specification",
        specification_id=specification.id,
        merged_fields=merged_fields
    )


# ==================== 파일 업로드 API ====================

@router.post("/{spec_id}/upload-images")
async def upload_specification_images(
    spec_id: UUID,
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    시방서 이미지 업로드 (최대 8개)
    """
    # 시방서 조회
    specification = db.query(Specification).filter(Specification.id == spec_id).first()
    if not specification:
        raise HTTPException(status_code=404, detail="Specification not found")

    # 파일 개수 제한
    if len(files) > 8:
        raise HTTPException(status_code=400, detail="Maximum 8 images allowed")

    # 기존 이미지 배열 가져오기
    existing_images = specification.images if specification.images else []

    # 새로운 이미지 업로드 후 URL 수집
    uploaded_urls = []
    for file in files:
        result = await storage.upload_image(file, folder="specifications")
        uploaded_urls.append(result["url"])

    # 기존 이미지와 새 이미지 병합 (최대 8개까지)
    all_images = existing_images + uploaded_urls
    specification.images = all_images[:8]

    # 버전 증가
    specification.version += 1

    db.commit()
    db.refresh(specification)

    return {
        "success": True,
        "message": f"Successfully uploaded {len(uploaded_urls)} images",
        "images": specification.images,
        "total_images": len(specification.images)
    }

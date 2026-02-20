from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import datetime, date
from pydantic import BaseModel

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.core.storage import storage
from app.models.user import User
from app.models.project import Item, Project, Specification, ItemSupplier

router = APIRouter()

# Pydantic Models
class ItemCreate(BaseModel):
    item_name: str
    part_number: Optional[str] = None
    item_category: Optional[str] = None
    item_types: Optional[str] = None
    thickness: Optional[str] = None
    length: Optional[str] = None
    width: Optional[str] = None
    weight_per_unit: Optional[str] = None
    quantity: int = 1
    unit: Optional[str] = None
    has_sample: bool = False
    sample_date: Optional[str] = None
    notes: Optional[str] = None

class ItemUpdate(BaseModel):
    item_name: Optional[str] = None
    part_number: Optional[str] = None
    item_category: Optional[str] = None
    item_types: Optional[str] = None
    thickness: Optional[str] = None
    length: Optional[str] = None
    width: Optional[str] = None
    weight_per_unit: Optional[str] = None
    quantity: Optional[int] = None
    unit: Optional[str] = None
    has_sample: Optional[bool] = None
    sample_date: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class ItemResponse(BaseModel):
    id: UUID
    project_id: UUID
    item_number: str
    item_name: str | None
    part_number: str | None
    item_category: str | None
    item_types: str | None
    thickness: str | None
    length: str | None
    width: str | None
    weight_per_unit: str | None
    quantity: int
    unit: str | None
    has_sample: bool
    sample_date: date | None
    photo_url: str | None
    photo2_url: str | None
    drawing_2d_url: str | None
    drawing_3d_url: str | None
    has_specification: bool
    status: str | None
    is_closed: bool
    notes: str | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class SupplierInvite(BaseModel):
    supplier_id: UUID

class ItemSupplierResponse(BaseModel):
    id: UUID
    item_id: UUID
    supplier_id: UUID
    status: str
    invited_at: datetime
    responded_at: datetime | None
    supplier: dict  # User 정보 포함

    class Config:
        from_attributes = True


def generate_item_number(db: Session, project_id: UUID) -> str:
    """Generate unique item number for a project"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Count existing items in project
    item_count = db.query(Item).filter(Item.project_id == project_id).count()

    # Generate item number: PROJECT_NUMBER-ITEM_COUNT+1
    item_num = f"{project.project_number}-{item_count + 1:03d}"
    return item_num


@router.get("/projects/{project_id}/items", response_model=List[ItemResponse])
async def list_items(
    project_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all items for a project"""
    # Verify project exists and user has access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    items = db.query(Item).filter(Item.project_id == project_id).all()
    return items


@router.post("/projects/{project_id}/items", response_model=ItemResponse)
async def create_item(
    project_id: UUID,
    item: ItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new item for a project"""
    # Verify project exists and user has access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Generate item number
    item_number = generate_item_number(db, project_id)

    # Parse sample_date if provided
    parsed_sample_date = None
    if item.sample_date:
        try:
            parsed_sample_date = datetime.strptime(item.sample_date, "%Y-%m-%d").date()
        except ValueError:
            pass

    # Create item
    new_item = Item(
        project_id=project_id,
        item_number=item_number,
        item_name=item.item_name,
        part_number=item.part_number,
        item_category=item.item_category,
        item_types=item.item_types,
        thickness=item.thickness,
        length=item.length,
        width=item.width,
        weight_per_unit=item.weight_per_unit,
        quantity=item.quantity,
        unit=item.unit,
        has_sample=item.has_sample,
        sample_date=parsed_sample_date,
        notes=item.notes
    )

    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    return new_item


@router.get("/items/{item_id}", response_model=ItemResponse)
async def get_item(
    item_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get item by ID"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Check permissions
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    return item


@router.patch("/items/{item_id}", response_model=ItemResponse)
async def update_item(
    item_id: UUID,
    item_update: ItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update item"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Check permissions
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Update fields
    update_data = item_update.model_dump(exclude_unset=True)

    # Parse sample_date if provided
    if "sample_date" in update_data and update_data["sample_date"]:
        try:
            update_data["sample_date"] = datetime.strptime(update_data["sample_date"], "%Y-%m-%d").date()
        except ValueError:
            update_data["sample_date"] = None

    for key, value in update_data.items():
        setattr(item, key, value)

    db.commit()
    db.refresh(item)

    return item


@router.delete("/items/{item_id}")
async def delete_item(
    item_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete item and its specification"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Check permissions
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Delete item (specification will be deleted via cascade)
    db.delete(item)
    db.commit()

    return {"success": True, "message": "Item deleted"}


@router.post("/items/{item_id}/upload-photo")
async def upload_item_photo(
    item_id: UUID,
    file: UploadFile = File(...),
    photo_type: str = "primary",  # "primary" or "secondary"
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload item photo"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Check permissions
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Upload to MinIO
    result = await storage.upload_image(file, folder="items")

    # Update item with photo URL
    if photo_type == "primary":
        item.photo_url = result["url"]
    else:
        item.photo2_url = result["url"]

    db.commit()
    db.refresh(item)

    return {
        "success": True,
        "message": "Photo uploaded successfully",
        "url": result["url"],
        "filename": result["filename"]
    }


@router.post("/items/{item_id}/upload-drawing")
async def upload_item_drawing(
    item_id: UUID,
    file: UploadFile = File(...),
    drawing_type: str = "2d",  # "2d" or "3d"
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload item drawing (2D/3D)"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Check permissions
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Upload based on type
    if drawing_type == "2d":
        # 2D drawings are usually PDFs or images
        result = await storage.upload_document(file, folder="drawings")
        item.drawing_2d_url = result["url"]
    else:
        # 3D models
        result = await storage.upload_model(file, folder="models")
        item.drawing_3d_url = result["url"]

    db.commit()
    db.refresh(item)

    return {
        "success": True,
        "message": f"{drawing_type.upper()} drawing uploaded successfully",
        "url": result["url"],
        "filename": result["filename"]
    }


# ==================== 공급사 연결 API ====================

@router.get("/items/{item_id}/suppliers")
async def get_item_suppliers(
    item_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """아이템에 연결된 공급사 목록 조회"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # 권한 확인
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # 연결된 공급사 조회
    item_suppliers = db.query(ItemSupplier).filter(ItemSupplier.item_id == item_id).all()

    result = []
    for item_supplier in item_suppliers:
        supplier = db.query(User).filter(User.id == item_supplier.supplier_id).first()
        result.append({
            "id": item_supplier.id,
            "item_id": item_supplier.item_id,
            "supplier_id": item_supplier.supplier_id,
            "status": item_supplier.status,
            "invited_at": item_supplier.invited_at,
            "responded_at": item_supplier.responded_at,
            "supplier": {
                "id": supplier.id,
                "email": supplier.email,
                "name": supplier.name,
                "company_name": supplier.company_name
            }
        })

    return result


@router.post("/items/{item_id}/suppliers")
async def invite_supplier(
    item_id: UUID,
    invite: SupplierInvite,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """아이템에 공급사 초대"""
    # 관리자만 가능
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can invite suppliers")

    # 아이템 존재 확인
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # 공급사 존재 확인
    supplier = db.query(User).filter(User.id == invite.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    if supplier.role != "supplier":
        raise HTTPException(status_code=400, detail="User is not a supplier")

    # 이미 초대되었는지 확인
    existing = db.query(ItemSupplier).filter(
        ItemSupplier.item_id == item_id,
        ItemSupplier.supplier_id == invite.supplier_id
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Supplier already invited")

    # 공급사 초대
    item_supplier = ItemSupplier(
        item_id=item_id,
        supplier_id=invite.supplier_id,
        status="invited"
    )

    db.add(item_supplier)
    db.commit()
    db.refresh(item_supplier)

    return {
        "success": True,
        "message": f"Supplier {supplier.company_name} invited successfully",
        "item_supplier_id": item_supplier.id
    }


@router.delete("/items/{item_id}/suppliers/{supplier_id}")
async def remove_supplier(
    item_id: UUID,
    supplier_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """아이템에서 공급사 제거"""
    # 관리자만 가능
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can remove suppliers")

    # 아이템-공급사 연결 조회
    item_supplier = db.query(ItemSupplier).filter(
        ItemSupplier.item_id == item_id,
        ItemSupplier.supplier_id == supplier_id
    ).first()

    if not item_supplier:
        raise HTTPException(status_code=404, detail="Supplier not connected to this item")

    # 제거
    db.delete(item_supplier)
    db.commit()

    return {
        "success": True,
        "message": "Supplier removed successfully"
    }


@router.get("/suppliers/available")
async def get_available_suppliers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """초대 가능한 공급사 목록 조회"""
    # 관리자만 가능
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can view suppliers")

    # 모든 공급사 조회
    suppliers = db.query(User).filter(User.role == "supplier").all()

    return [{
        "id": s.id,
        "email": s.email,
        "name": s.full_name,
        "company_name": s.company.name if s.company else None
    } for s in suppliers]


# ==================== 파일 삭제 API ====================

@router.delete("/items/{item_id}/delete-photo")
async def delete_item_photo(
    item_id: UUID,
    photo_type: str = "primary",  # "primary" or "secondary"
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """아이템 사진 삭제"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # 권한 확인
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # 파일 URL 제거
    if photo_type == "primary":
        old_url = item.photo_url
        item.photo_url = None
    else:
        old_url = item.photo2_url
        item.photo2_url = None

    db.commit()

    return {
        "success": True,
        "message": "Photo deleted successfully",
        "deleted_url": old_url
    }


@router.delete("/items/{item_id}/delete-drawing")
async def delete_item_drawing(
    item_id: UUID,
    drawing_type: str = "2d",  # "2d" or "3d"
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """아이템 도면 삭제"""
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # 권한 확인
    project = db.query(Project).filter(Project.id == item.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # 파일 URL 제거
    if drawing_type == "2d":
        old_url = item.drawing_2d_url
        item.drawing_2d_url = None
    else:
        old_url = item.drawing_3d_url
        item.drawing_3d_url = None

    db.commit()

    return {
        "success": True,
        "message": f"{drawing_type.upper()} drawing deleted successfully",
        "deleted_url": old_url
    }

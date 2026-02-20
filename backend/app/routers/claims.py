from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.core.storage import storage
from app.models.user import User
from app.models.project import Project, Item, Contract
from app.models.claim import (
    Claim, ClaimComment, ClaimAction, ClaimFile,
    ClaimType, ClaimStatus, ClaimPriority, ClaimActionType
)

router = APIRouter(prefix="/api/claims")


# Schemas
class ClaimCreate(BaseModel):
    project_id: UUID
    item_id: Optional[UUID] = None
    contract_id: Optional[UUID] = None
    type: str
    priority: str = "medium"
    title: str
    description: str
    occurrence_date: Optional[datetime] = None


class ClaimUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    assigned_to: Optional[UUID] = None
    resolution_notes: Optional[str] = None


class UserInfo(BaseModel):
    id: UUID
    full_name: str
    email: str

    class Config:
        from_attributes = True


class ProjectInfo(BaseModel):
    id: UUID
    project_number: str
    name: str = ""  # Alias for title

    class Config:
        from_attributes = True


class ItemInfo(BaseModel):
    id: UUID
    item_number: str
    name: str = ""  # Alias for item_name

    class Config:
        from_attributes = True


class ContractInfo(BaseModel):
    id: UUID
    contract_number: str

    class Config:
        from_attributes = True


class ClaimResponse(BaseModel):
    id: UUID
    claim_number: str
    project_id: UUID
    item_id: Optional[UUID]
    contract_id: Optional[UUID]
    requester_id: UUID
    supplier_id: Optional[UUID]
    type: str
    priority: str
    status: str
    title: str
    description: str
    occurrence_date: Optional[datetime]
    detected_date: datetime
    assigned_to: Optional[UUID]
    resolved_at: Optional[datetime]
    resolution_notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    # Nested objects
    project: Optional[ProjectInfo] = None
    item: Optional[ItemInfo] = None
    contract: Optional[ContractInfo] = None
    requester: Optional[UserInfo] = None
    supplier: Optional[UserInfo] = None
    assigned_user: Optional[UserInfo] = None

    class Config:
        from_attributes = True


class CommentCreate(BaseModel):
    content: str
    is_internal: bool = False


class CommentResponse(BaseModel):
    id: UUID
    claim_id: UUID
    author_id: UUID
    content: str
    is_internal: bool
    created_at: datetime
    updated_at: datetime
    author: dict  # User info

    class Config:
        from_attributes = True


class ActionCreate(BaseModel):
    action_type: str
    title: str
    description: str
    assigned_to: Optional[UUID] = None
    due_date: Optional[datetime] = None


class ActionUpdate(BaseModel):
    is_completed: Optional[bool] = None
    result_notes: Optional[str] = None


class ActionResponse(BaseModel):
    id: UUID
    claim_id: UUID
    action_type: str
    title: str
    description: str
    assigned_to: Optional[UUID]
    due_date: Optional[datetime]
    completed_at: Optional[datetime]
    is_completed: bool
    result_notes: Optional[str]
    created_by: UUID
    created_at: datetime

    # Nested objects
    assigned_user: Optional[UserInfo] = None
    creator: Optional[UserInfo] = None

    class Config:
        from_attributes = True


class FileResponse(BaseModel):
    id: UUID
    claim_id: UUID
    filename: str
    file_url: str
    file_type: Optional[str]
    file_size: Optional[int]
    description: Optional[str]
    uploaded_by: UUID
    uploaded_at: datetime

    # Nested objects
    uploader: Optional[UserInfo] = None

    class Config:
        from_attributes = True


# ==================== 클레임 CRUD ====================

@router.post("", response_model=ClaimResponse)
async def create_claim(
    claim_data: ClaimCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    클레임 생성
    - 클라이언트 또는 관리자만 가능
    """
    if current_user.role not in ["client", "admin"]:
        raise HTTPException(status_code=403, detail="Only client or admin can create claims")

    # 프로젝트 확인
    project = db.query(Project).filter(Project.id == claim_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 클라이언트인 경우 자신의 프로젝트인지 확인
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized for this project")

    # 클레임 번호 생성
    claim_count = db.query(Claim).count()
    claim_number = f"CLM-{claim_count + 1:05d}"

    # 공급사 찾기 (계약이 있는 경우)
    supplier_id = None
    if claim_data.contract_id:
        from app.models.project import Estimate
        contract = db.query(Contract).filter(Contract.id == claim_data.contract_id).first()
        if contract:
            estimate = db.query(Estimate).filter(Estimate.id == contract.estimate_id).first()
            if estimate:
                supplier_id = estimate.supplier_id

    # 클레임 생성
    claim = Claim(
        claim_number=claim_number,
        project_id=claim_data.project_id,
        item_id=claim_data.item_id,
        contract_id=claim_data.contract_id,
        requester_id=current_user.id,
        requester_role=current_user.role,
        supplier_id=supplier_id,
        type=ClaimType(claim_data.type),
        priority=ClaimPriority(claim_data.priority),
        title=claim_data.title,
        description=claim_data.description,
        occurrence_date=claim_data.occurrence_date
    )

    db.add(claim)
    db.commit()
    db.refresh(claim)

    return claim


@router.get("", response_model=List[ClaimResponse])
async def list_claims(
    project_id: Optional[UUID] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 목록 조회"""
    query = db.query(Claim)

    # 역할별 필터링
    if current_user.role == "client":
        query = query.join(Project).filter(Project.client_id == current_user.id)
    elif current_user.role == "supplier":
        query = query.filter(Claim.supplier_id == current_user.id)

    # 프로젝트 필터
    if project_id:
        query = query.filter(Claim.project_id == project_id)

    # 상태 필터
    if status:
        query = query.filter(Claim.status == status)

    claims = query.order_by(Claim.created_at.desc()).all()
    return claims


@router.get("/{claim_id}", response_model=ClaimResponse)
async def get_claim(
    claim_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 상세 조회"""
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    # 권한 확인
    project = db.query(Project).filter(Project.id == claim.project_id).first()
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    if current_user.role == "supplier" and claim.supplier_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # 응답 데이터 구성
    response_data = ClaimResponse.model_validate(claim)

    # Nested objects 추가
    if project:
        response_data.project = ProjectInfo(
            id=project.id,
            project_number=project.project_number,
            name=project.title
        )

    if claim.item_id:
        item = db.query(Item).filter(Item.id == claim.item_id).first()
        if item:
            response_data.item = ItemInfo(
                id=item.id,
                item_number=item.item_number,
                name=item.item_name
            )

    if claim.contract_id:
        contract = db.query(Contract).filter(Contract.id == claim.contract_id).first()
        if contract:
            response_data.contract = ContractInfo(
                id=contract.id,
                contract_number=contract.contract_number
            )

    # 요청자 정보
    requester = db.query(User).filter(User.id == claim.requester_id).first()
    if requester:
        response_data.requester = UserInfo(
            id=requester.id,
            full_name=requester.full_name,
            email=requester.email
        )

    # 공급사 정보
    if claim.supplier_id:
        supplier = db.query(User).filter(User.id == claim.supplier_id).first()
        if supplier:
            response_data.supplier = UserInfo(
                id=supplier.id,
                full_name=supplier.full_name,
                email=supplier.email
            )

    # 담당자 정보
    if claim.assigned_to:
        assigned_user = db.query(User).filter(User.id == claim.assigned_to).first()
        if assigned_user:
            response_data.assigned_user = UserInfo(
                id=assigned_user.id,
                full_name=assigned_user.full_name,
                email=assigned_user.email
            )

    return response_data


@router.patch("/{claim_id}", response_model=ClaimResponse)
async def update_claim(
    claim_id: UUID,
    claim_update: ClaimUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 수정"""
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    # 권한 확인 (관리자 또는 요청자)
    if current_user.role not in ["admin"] and claim.requester_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # 업데이트
    update_data = claim_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if key == "status":
            claim.status = ClaimStatus(value)
            if value == "resolved":
                claim.resolved_at = datetime.utcnow()
        elif key == "priority":
            claim.priority = ClaimPriority(value)
        else:
            setattr(claim, key, value)

    claim.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(claim)

    return claim


# ==================== 댓글 ====================

@router.get("/{claim_id}/comments", response_model=List[CommentResponse])
async def get_claim_comments(
    claim_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 댓글 목록"""
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    query = db.query(ClaimComment).filter(ClaimComment.claim_id == claim_id)

    # 공급사는 내부 댓글 볼 수 없음
    if current_user.role == "supplier":
        query = query.filter(ClaimComment.is_internal == False)

    comments = query.order_by(ClaimComment.created_at).all()

    return [
        CommentResponse(
            id=comment.id,
            claim_id=comment.claim_id,
            author_id=comment.author_id,
            content=comment.content,
            is_internal=comment.is_internal,
            created_at=comment.created_at,
            updated_at=comment.updated_at,
            author={
                "id": str(comment.author.id),
                "name": comment.author.full_name,
                "role": comment.author.role
            }
        )
        for comment in comments
    ]


@router.post("/{claim_id}/comments", response_model=CommentResponse)
async def create_comment(
    claim_id: UUID,
    comment_data: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """댓글 작성"""
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    # 내부 댓글은 관리자와 클라이언트만
    if comment_data.is_internal and current_user.role not in ["admin", "client"]:
        raise HTTPException(status_code=403, detail="Not authorized for internal comments")

    comment = ClaimComment(
        claim_id=claim_id,
        author_id=current_user.id,
        content=comment_data.content,
        is_internal=comment_data.is_internal
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return CommentResponse(
        id=comment.id,
        claim_id=comment.claim_id,
        author_id=comment.author_id,
        content=comment.content,
        is_internal=comment.is_internal,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        author={
            "id": str(current_user.id),
            "name": current_user.full_name,
            "role": current_user.role
        }
    )


# ==================== 조치 사항 ====================

@router.get("/{claim_id}/actions", response_model=List[ActionResponse])
async def get_claim_actions(
    claim_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 조치 사항 목록"""
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    actions = db.query(ClaimAction).filter(
        ClaimAction.claim_id == claim_id
    ).order_by(ClaimAction.created_at).all()

    # 응답 데이터 구성
    response_data = []
    for action in actions:
        action_response = ActionResponse.model_validate(action)

        # Creator 정보
        creator = db.query(User).filter(User.id == action.created_by).first()
        if creator:
            action_response.creator = UserInfo(
                id=creator.id,
                full_name=creator.full_name,
                email=creator.email
            )

        # Assigned user 정보
        if action.assigned_to:
            assigned_user = db.query(User).filter(User.id == action.assigned_to).first()
            if assigned_user:
                action_response.assigned_user = UserInfo(
                    id=assigned_user.id,
                    full_name=assigned_user.full_name,
                    email=assigned_user.email
                )

        response_data.append(action_response)

    return response_data


@router.post("/{claim_id}/actions", response_model=ActionResponse)
async def create_action(
    claim_id: UUID,
    action_data: ActionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """조치 사항 추가 (관리자만)"""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create actions")

    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    action = ClaimAction(
        claim_id=claim_id,
        action_type=ClaimActionType(action_data.action_type),
        title=action_data.title,
        description=action_data.description,
        assigned_to=action_data.assigned_to,
        due_date=action_data.due_date,
        created_by=current_user.id
    )

    db.add(action)

    # 클레임 상태 업데이트
    if claim.status == ClaimStatus.SUBMITTED:
        claim.status = ClaimStatus.ACTION_REQUIRED

    db.commit()
    db.refresh(action)

    return action


@router.patch("/{claim_id}/actions/{action_id}", response_model=ActionResponse)
async def update_action(
    claim_id: UUID,
    action_id: UUID,
    action_update: ActionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """조치 사항 업데이트"""
    action = db.query(ClaimAction).filter(
        ClaimAction.id == action_id,
        ClaimAction.claim_id == claim_id
    ).first()

    if not action:
        raise HTTPException(status_code=404, detail="Action not found")

    # 업데이트
    update_data = action_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(action, key, value)

    if action_update.is_completed and not action.completed_at:
        action.completed_at = datetime.utcnow()

    action.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(action)

    return action


# ==================== 파일 ====================

@router.get("/{claim_id}/files", response_model=List[FileResponse])
async def get_claim_files(
    claim_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 첨부 파일 목록"""
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    files = db.query(ClaimFile).filter(
        ClaimFile.claim_id == claim_id
    ).order_by(ClaimFile.uploaded_at).all()

    # 응답 데이터 구성
    response_data = []
    for file in files:
        file_response = FileResponse.model_validate(file)

        # Uploader 정보
        uploader = db.query(User).filter(User.id == file.uploaded_by).first()
        if uploader:
            file_response.uploader = UserInfo(
                id=uploader.id,
                full_name=uploader.full_name,
                email=uploader.email
            )

        response_data.append(file_response)

    return response_data


@router.post("/{claim_id}/upload")
async def upload_claim_file(
    claim_id: UUID,
    file: UploadFile = File(...),
    description: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 파일 업로드"""
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    # 파일 타입 판별
    content_type = file.content_type or ""
    if content_type.startswith("image/"):
        result = await storage.upload_image(file, folder="claims")
        file_type = "image"
    else:
        result = await storage.upload_document(file, folder="claims")
        file_type = "document"

    # DB에 저장
    claim_file = ClaimFile(
        claim_id=claim_id,
        filename=result["filename"],
        file_url=result["url"],
        file_type=file_type,
        file_size=file.size if hasattr(file, 'size') else None,
        description=description,
        uploaded_by=current_user.id
    )

    db.add(claim_file)
    db.commit()
    db.refresh(claim_file)

    return {
        "success": True,
        "message": "File uploaded successfully",
        "file": FileResponse.model_validate(claim_file)
    }


@router.delete("/{claim_id}/files/{file_id}")
async def delete_claim_file(
    claim_id: UUID,
    file_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """클레임 파일 삭제"""
    claim_file = db.query(ClaimFile).filter(
        ClaimFile.id == file_id,
        ClaimFile.claim_id == claim_id
    ).first()

    if not claim_file:
        raise HTTPException(status_code=404, detail="File not found")

    # 관리자 또는 업로드한 사람만 삭제 가능
    if current_user.role != "admin" and claim_file.uploaded_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    db.delete(claim_file)
    db.commit()

    return {"success": True, "message": "File deleted successfully"}

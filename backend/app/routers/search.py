from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.project import Project, Item, Estimate, Contract
from app.models.claim import Claim

router = APIRouter(prefix="/api/search")


# Response schemas
class ProjectSearchResult(BaseModel):
    id: UUID
    project_number: str
    title: str
    description: Optional[str]
    status: str
    created_at: str

    class Config:
        from_attributes = True


class ItemSearchResult(BaseModel):
    id: UUID
    item_number: str
    item_name: str
    material: Optional[str]
    project_id: UUID
    project_title: str

    class Config:
        from_attributes = True


class EstimateSearchResult(BaseModel):
    id: UUID
    estimate_number: str
    project_id: UUID
    project_title: str
    supplier_name: str
    status: str
    total_amount: float

    class Config:
        from_attributes = True


class ContractSearchResult(BaseModel):
    id: UUID
    contract_number: str
    project_id: UUID
    project_title: str
    status: str
    total_amount: float
    client_signed: bool
    supplier_signed: bool

    class Config:
        from_attributes = True


class ClaimSearchResult(BaseModel):
    id: UUID
    claim_number: str
    project_id: UUID
    project_title: str
    title: str
    type: str
    priority: str
    status: str
    created_at: str

    class Config:
        from_attributes = True


class SearchResults(BaseModel):
    projects: List[ProjectSearchResult]
    items: List[ItemSearchResult]
    estimates: List[EstimateSearchResult]
    contracts: List[ContractSearchResult]
    claims: List[ClaimSearchResult]
    total_count: int


@router.get("/projects", response_model=List[ProjectSearchResult])
async def search_projects(
    q: str = Query(..., min_length=1, description="검색어"),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    프로젝트 검색
    - 프로젝트 번호, 제목, 설명에서 검색
    """
    query = db.query(Project)

    # 역할별 필터링
    if current_user.role == "client":
        query = query.filter(Project.client_id == current_user.id)
    elif current_user.role == "supplier":
        # 공급사는 자신이 견적을 제출한 프로젝트만
        supplier_project_ids = db.query(Estimate.project_id).filter(
            Estimate.supplier_id == current_user.id
        ).distinct().subquery()
        query = query.filter(Project.id.in_(supplier_project_ids))

    # 검색 조건
    search_filter = or_(
        Project.project_number.ilike(f"%{q}%"),
        Project.title.ilike(f"%{q}%"),
        Project.description.ilike(f"%{q}%")
    )
    query = query.filter(search_filter)

    projects = query.order_by(Project.created_at.desc()).limit(limit).all()

    return [
        ProjectSearchResult(
            id=p.id,
            project_number=p.project_number,
            title=p.title,
            description=p.description,
            status=p.status.value,
            created_at=p.created_at.isoformat()
        )
        for p in projects
    ]


@router.get("/items", response_model=List[ItemSearchResult])
async def search_items(
    q: str = Query(..., min_length=1, description="검색어"),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    아이템 검색
    - 품번, 품명, 재질에서 검색
    """
    query = db.query(Item).join(Project)

    # 역할별 필터링
    if current_user.role == "client":
        query = query.filter(Project.client_id == current_user.id)
    elif current_user.role == "supplier":
        supplier_project_ids = db.query(Estimate.project_id).filter(
            Estimate.supplier_id == current_user.id
        ).distinct().subquery()
        query = query.filter(Project.id.in_(supplier_project_ids))

    # 검색 조건
    search_filter = or_(
        Item.item_number.ilike(f"%{q}%"),
        Item.item_name.ilike(f"%{q}%"),
        Item.material.ilike(f"%{q}%")
    )
    query = query.filter(search_filter)

    items = query.order_by(Item.created_at.desc()).limit(limit).all()

    return [
        ItemSearchResult(
            id=item.id,
            item_number=item.item_number,
            item_name=item.item_name,
            material=item.material,
            project_id=item.project_id,
            project_title=item.project.title
        )
        for item in items
    ]


@router.get("/estimates", response_model=List[EstimateSearchResult])
async def search_estimates(
    q: str = Query(..., min_length=1, description="검색어"),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    견적 검색
    - 견적 번호에서 검색
    """
    query = db.query(Estimate).join(Project).join(User, Estimate.supplier_id == User.id)

    # 역할별 필터링
    if current_user.role == "client":
        query = query.filter(Project.client_id == current_user.id)
    elif current_user.role == "supplier":
        query = query.filter(Estimate.supplier_id == current_user.id)

    # 검색 조건
    search_filter = or_(
        Estimate.estimate_number.ilike(f"%{q}%")
    )
    query = query.filter(search_filter)

    estimates = query.order_by(Estimate.created_at.desc()).limit(limit).all()

    return [
        EstimateSearchResult(
            id=est.id,
            estimate_number=est.estimate_number,
            project_id=est.project_id,
            project_title=est.project.title,
            supplier_name=est.supplier.full_name,
            status=est.status.value,
            total_amount=float(est.total_amount) if est.total_amount else 0
        )
        for est in estimates
    ]


@router.get("/contracts", response_model=List[ContractSearchResult])
async def search_contracts(
    q: str = Query(..., min_length=1, description="검색어"),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    계약 검색
    - 계약 번호에서 검색
    """
    query = db.query(Contract).join(Project)

    # 역할별 필터링
    if current_user.role == "client":
        query = query.filter(Project.client_id == current_user.id)
    elif current_user.role == "supplier":
        query = query.join(Estimate).filter(Estimate.supplier_id == current_user.id)

    # 검색 조건
    search_filter = or_(
        Contract.contract_number.ilike(f"%{q}%")
    )
    query = query.filter(search_filter)

    contracts = query.order_by(Contract.created_at.desc()).limit(limit).all()

    return [
        ContractSearchResult(
            id=c.id,
            contract_number=c.contract_number,
            project_id=c.project_id,
            project_title=c.project.title,
            status=c.status.value,
            total_amount=float(c.total_amount) if c.total_amount else 0,
            client_signed=c.client_signed,
            supplier_signed=c.supplier_signed
        )
        for c in contracts
    ]


@router.get("/claims", response_model=List[ClaimSearchResult])
async def search_claims(
    q: str = Query(..., min_length=1, description="검색어"),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    클레임 검색
    - 클레임 번호, 제목에서 검색
    """
    query = db.query(Claim).join(Project)

    # 역할별 필터링
    if current_user.role == "client":
        query = query.filter(Project.client_id == current_user.id)
    elif current_user.role == "supplier":
        query = query.filter(
            or_(
                Claim.supplier_id == current_user.id,
                Claim.assigned_to == current_user.id
            )
        )

    # 검색 조건
    search_filter = or_(
        Claim.claim_number.ilike(f"%{q}%"),
        Claim.title.ilike(f"%{q}%"),
        Claim.description.ilike(f"%{q}%")
    )
    query = query.filter(search_filter)

    claims = query.order_by(Claim.created_at.desc()).limit(limit).all()

    return [
        ClaimSearchResult(
            id=claim.id,
            claim_number=claim.claim_number,
            project_id=claim.project_id,
            project_title=claim.project.title,
            title=claim.title,
            type=claim.type.value,
            priority=claim.priority.value,
            status=claim.status.value,
            created_at=claim.created_at.isoformat()
        )
        for claim in claims
    ]


@router.get("", response_model=SearchResults)
async def global_search(
    q: str = Query(..., min_length=1, description="검색어"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    전역 검색
    - 프로젝트, 아이템, 견적, 계약, 클레임을 모두 검색
    """
    # 각 카테고리별로 검색 (최대 5개씩)
    projects = await search_projects(q=q, limit=5, current_user=current_user, db=db)
    items = await search_items(q=q, limit=5, current_user=current_user, db=db)
    estimates = await search_estimates(q=q, limit=5, current_user=current_user, db=db)
    contracts = await search_contracts(q=q, limit=5, current_user=current_user, db=db)
    claims = await search_claims(q=q, limit=5, current_user=current_user, db=db)

    return SearchResults(
        projects=projects,
        items=items,
        estimates=estimates,
        contracts=contracts,
        claims=claims,
        total_count=len(projects) + len(items) + len(estimates) + len(contracts) + len(claims)
    )

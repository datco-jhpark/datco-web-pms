from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.project import Contract, Estimate, Project, Item, ContractStatus, EstimateStatus, Payment, PaymentType, PaymentStatus
from pydantic import BaseModel
from datetime import datetime, timedelta
from decimal import Decimal
from app.services.notification_helpers import (
    notify_contract_created,
    notify_contract_signed,
    notify_contract_signature_requested
)
from app.services.pdf_service import pdf_service

router = APIRouter()

class ContractCreate(BaseModel):
    estimate_id: UUID

class ContractSign(BaseModel):
    pass  # 서명은 현재 사용자 기반으로 처리

class ContractResponse(BaseModel):
    id: UUID
    project_id: UUID
    estimate_id: UUID
    contract_number: str
    total_amount: Decimal
    status: str
    client_signed: bool
    client_signed_at: datetime | None
    supplier_signed: bool
    supplier_signed_at: datetime | None
    pdf_url: str | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

@router.get("/", response_model=List[ContractResponse])
async def list_contracts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List contracts"""
    contracts = db.query(Contract).all()
    return contracts

@router.get("/{contract_id}", response_model=ContractResponse)
async def get_contract(
    contract_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get contract by ID"""
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    return contract


@router.post("/", response_model=ContractResponse)
async def create_contract(
    contract_data: ContractCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    계약서 생성 (관리자만 가능)
    견적 확정 후 계약서 생성
    """
    # 관리자만 가능
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create contracts")

    # 견적 조회
    estimate = db.query(Estimate).filter(Estimate.id == contract_data.estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    # 견적이 확정 상태인지 확인
    if estimate.status != EstimateStatus.CONFIRMED:
        raise HTTPException(status_code=400, detail="Estimate must be confirmed first")

    # 이미 계약서가 있는지 확인
    existing = db.query(Contract).filter(Contract.estimate_id == estimate.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Contract already exists for this estimate")

    # 계약 번호 생성
    contract_count = db.query(Contract).count()
    contract_number = f"CT-{contract_count + 1:05d}"

    # 계약서 생성
    contract = Contract(
        project_id=estimate.project_id,
        estimate_id=estimate.id,
        contract_number=contract_number,
        total_amount=estimate.total_amount,
        status=ContractStatus.DRAFT
    )

    db.add(contract)
    db.commit()
    db.refresh(contract)

    # 프로젝트 조회
    project = db.query(Project).filter(Project.id == estimate.project_id).first()

    # 알림 발송: 계약 생성됨 (→ 모든 당사자)
    if project:
        notify_contract_created(db=db, contract=contract, project=project, estimate=estimate)

    return contract


@router.patch("/{contract_id}/sign", response_model=ContractResponse)
async def sign_contract(
    contract_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    계약서 서명
    - 클라이언트: client_signed = True
    - 공급사: supplier_signed = True
    - 양측 서명 완료 시 상태를 'signed'로 변경
    """
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    # 프로젝트 조회 (클라이언트 확인용)
    project = db.query(Project).filter(Project.id == contract.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 견적 조회 (공급사 확인용)
    estimate = db.query(Estimate).filter(Estimate.id == contract.estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    # 현재 사용자가 클라이언트인지 공급사인지 확인
    if current_user.role == "client" and project.client_id == current_user.id:
        # 클라이언트 서명
        if contract.client_signed:
            raise HTTPException(status_code=400, detail="Client already signed")
        contract.client_signed = True
        contract.client_signed_at = datetime.utcnow()

    elif current_user.role == "supplier" and estimate.supplier_id == current_user.id:
        # 공급사 서명
        if contract.supplier_signed:
            raise HTTPException(status_code=400, detail="Supplier already signed")
        contract.supplier_signed = True
        contract.supplier_signed_at = datetime.utcnow()

    elif current_user.role == "admin":
        # 관리자는 양측 중 하나로 서명 가능 (테스트용)
        if not contract.client_signed:
            contract.client_signed = True
            contract.client_signed_at = datetime.utcnow()
        elif not contract.supplier_signed:
            contract.supplier_signed = True
            contract.supplier_signed_at = datetime.utcnow()
        else:
            raise HTTPException(status_code=400, detail="Both parties already signed")

    else:
        raise HTTPException(status_code=403, detail="Not authorized to sign this contract")

    # 양측 서명 완료 시 계약 활성화 및 결제 정보 자동 생성
    all_signed = contract.client_signed and contract.supplier_signed
    if all_signed:
        contract.status = ContractStatus.SIGNED

        # 결제 정보가 아직 생성되지 않았다면 자동 생성
        existing_payments = db.query(Payment).filter(Payment.contract_id == contract_id).count()
        if existing_payments == 0:
            total_amount = contract.total_amount
            now = datetime.utcnow()

            # 착수금 30% (즉시 지불)
            deposit_payment = Payment(
                contract_id=contract_id,
                payment_type=PaymentType.DEPOSIT,
                amount=total_amount * Decimal('0.3'),
                status=PaymentStatus.PENDING,
                requested_at=now
            )

            # 중도금 40% (계약 후 30일)
            progress_payment = Payment(
                contract_id=contract_id,
                payment_type=PaymentType.PROGRESS,
                amount=total_amount * Decimal('0.4'),
                status=PaymentStatus.PENDING,
                requested_at=now + timedelta(days=30)
            )

            # 잔금 30% (계약 후 60일, 납품 시)
            final_payment = Payment(
                contract_id=contract_id,
                payment_type=PaymentType.FINAL,
                amount=total_amount * Decimal('0.3'),
                status=PaymentStatus.PENDING,
                requested_at=now + timedelta(days=60)
            )

            db.add(deposit_payment)
            db.add(progress_payment)
            db.add(final_payment)

    # 상태 업데이트 (draft → pending → signed)
    if contract.status == ContractStatus.DRAFT and (contract.client_signed or contract.supplier_signed):
        contract.status = ContractStatus.PENDING

    db.commit()
    db.refresh(contract)

    # 알림 발송: 계약 체결 완료 (→ 모든 당사자)
    if all_signed:
        notify_contract_signed(db=db, contract=contract, project=project, estimate=estimate)

    return contract


@router.get("/project/{project_id}", response_model=List[ContractResponse])
async def get_project_contracts(
    project_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """프로젝트의 계약서 목록 조회"""
    # 프로젝트 존재 확인 및 권한 확인
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # 계약서 목록 조회
    contracts = db.query(Contract).filter(Contract.project_id == project_id).all()
    return contracts


@router.get("/{contract_id}/pdf")
async def download_contract_pdf(
    contract_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """계약서 PDF 다운로드"""
    # 계약서 조회
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    # 프로젝트 조회
    project = db.query(Project).filter(Project.id == contract.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 권한 확인
    if current_user.role != "admin":
        if current_user.role == "client" and project.client_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")
        # 공급사 확인은 견적서를 통해
        estimate = db.query(Estimate).filter(Estimate.id == contract.estimate_id).first()
        if current_user.role == "supplier" and estimate and estimate.supplier_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")

    # 견적서 조회
    estimate = db.query(Estimate).filter(Estimate.id == contract.estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    # 아이템 조회
    item = db.query(Item).filter(Item.id == estimate.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # 공급사 정보
    supplier = db.query(User).filter(User.id == estimate.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    # 클라이언트 정보
    client = db.query(User).filter(User.id == project.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # PDF 생성
    try:
        pdf_bytes = pdf_service.generate_contract_pdf(
            contract={
                'contract_number': contract.contract_number,
                'client_signed_at': contract.client_signed_at.strftime('%Y년 %m월 %d일') if contract.client_signed_at else None,
                'supplier_signed_at': contract.supplier_signed_at.strftime('%Y년 %m월 %d일') if contract.supplier_signed_at else None,
                'admin_signed_at': contract.admin_signed_at.strftime('%Y년 %m월 %d일') if contract.admin_signed_at else None,
                'delivery_days': None,
                'warranty_period': '1년'
            },
            estimate={
                'estimate_number': estimate.estimate_number,
                'quantity': estimate.quantity,
                'unit_price': estimate.unit_price,
                'total_price': estimate.total_price,
                'vat_amount': estimate.vat_amount,
                'total_amount': estimate.total_amount
            },
            project={
                'project_number': project.project_number,
                'title': project.title
            },
            item={
                'item_number': item.item_number,
                'item_name': item.item_name
            },
            supplier={
                'full_name': supplier.full_name,
                'email': supplier.email,
                'phone': supplier.phone,
                'company_name': getattr(supplier.company, 'name', None) if supplier.company else None
            },
            client={
                'full_name': client.full_name,
                'email': client.email,
                'phone': client.phone,
                'company_name': getattr(client.company, 'name', None) if client.company else None
            }
        )

        # PDF 응답 반환
        filename = f"계약서_{contract.contract_number}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )

    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=f"PDF template not found: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")

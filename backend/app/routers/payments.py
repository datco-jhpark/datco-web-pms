from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.project import Payment, Contract, PaymentStatus, Project, Estimate, Item
from pydantic import BaseModel
from datetime import datetime
from decimal import Decimal
from app.services.notification_helpers import (
    notify_payment_approved,
    notify_payment_paid
)
from app.services.pdf_service import pdf_service

router = APIRouter()

class PaymentUpdate(BaseModel):
    status: str | None = None
    receipt_url: str | None = None
    notes: str | None = None
    paid_at: datetime | None = None

class PaymentResponse(BaseModel):
    id: UUID
    contract_id: UUID
    payment_type: str
    amount: Decimal
    status: str
    receipt_url: str | None
    notes: str | None
    requested_at: datetime | None
    approved_at: datetime | None
    paid_at: datetime | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

@router.get("/", response_model=List[PaymentResponse])
async def list_payments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all payments"""
    payments = db.query(Payment).all()
    return payments

@router.get("/{payment_id}", response_model=PaymentResponse)
async def get_payment(
    payment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get payment by ID"""
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    return payment

@router.get("/contract/{contract_id}", response_model=List[PaymentResponse])
async def get_contract_payments(
    contract_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all payments for a specific contract"""
    # Verify contract exists
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    # Get payments
    payments = db.query(Payment).filter(Payment.contract_id == contract_id).order_by(Payment.created_at).all()
    return payments

@router.patch("/{payment_id}", response_model=PaymentResponse)
async def update_payment(
    payment_id: UUID,
    payment_update: PaymentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update payment status
    - Admin/Client can update status to 'paid'
    - Automatically set paid_at timestamp when status changes to 'paid'
    """
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    # 상태 변경 추적 (알림용)
    old_status = payment.status
    new_status = None

    # Update fields
    update_data = payment_update.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        if key == "status" and value:
            # Validate status
            if value not in [s.value for s in PaymentStatus]:
                raise HTTPException(status_code=400, detail=f"Invalid status: {value}")

            # Auto-set timestamps based on status
            if value == PaymentStatus.APPROVED.value and not payment.approved_at:
                payment.approved_at = datetime.utcnow()
            elif value == PaymentStatus.PAID.value and not payment.paid_at:
                payment.paid_at = datetime.utcnow()

            new_status = PaymentStatus(value)
            payment.status = new_status
        else:
            setattr(payment, key, value)

    db.commit()
    db.refresh(payment)

    # 알림 발송 (상태가 변경된 경우)
    if new_status and new_status != old_status:
        # 계약, 프로젝트, 견적 정보 조회
        contract = db.query(Contract).filter(Contract.id == payment.contract_id).first()
        if contract:
            project = db.query(Project).filter(Project.id == contract.project_id).first()
            estimate = db.query(Estimate).filter(Estimate.id == contract.estimate_id).first()

            if project and estimate:
                # 승인 → 공급사에게 알림
                if new_status == PaymentStatus.APPROVED:
                    notify_payment_approved(
                        db=db,
                        payment=payment,
                        contract=contract,
                        project=project,
                        estimate=estimate
                    )
                # 완료 → 모든 당사자에게 알림
                elif new_status == PaymentStatus.PAID:
                    notify_payment_paid(
                        db=db,
                        payment=payment,
                        contract=contract,
                        project=project,
                        estimate=estimate
                    )

    return payment


@router.get("/{payment_id}/pdf")
async def download_invoice_pdf(
    payment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """청구서/인보이스 PDF 다운로드"""
    # 결제 정보 조회
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    # 계약서 조회
    contract = db.query(Contract).filter(Contract.id == payment.contract_id).first()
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
        # 공급사 확인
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
        pdf_bytes = pdf_service.generate_invoice_pdf(
            payment={
                'payment_number': f"INV-{payment.id}",
                'payment_type': payment.payment_type.value,
                'amount': payment.amount,
                'status': payment.status.value,
                'due_date': payment.due_date.strftime('%Y년 %m월 %d일') if payment.due_date else None,
                'paid_at': payment.paid_at.strftime('%Y년 %m월 %d일') if payment.paid_at else None
            },
            contract={
                'contract_number': contract.contract_number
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
                'company_name': getattr(supplier.company, 'name', None) if supplier.company else None,
                'bank_name': None,
                'account_number': None,
                'account_holder': supplier.full_name
            },
            client={
                'full_name': client.full_name,
                'email': client.email,
                'phone': client.phone,
                'company_name': getattr(client.company, 'name', None) if client.company else None
            }
        )

        # PDF 응답 반환
        payment_type_kr = {
            'down_payment': '착수금',
            'interim_payment': '중도금',
            'final_payment': '잔금'
        }.get(payment.payment_type.value, payment.payment_type.value)

        filename = f"청구서_{contract.contract_number}_{payment_type_kr}.pdf"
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

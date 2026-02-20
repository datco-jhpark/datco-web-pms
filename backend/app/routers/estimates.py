from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import Response
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from decimal import Decimal
from datetime import datetime

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.core.storage import storage
from app.models.user import User
from app.services.pdf_service import pdf_service
from app.models.project import (
    Estimate, EstimateItem, EstimateStatus, EstimateType,
    Item, Project, ProjectStatus, SupplSpecification
)
from app.schemas.estimate import (
    EstimateCreate,
    EstimateUpdate,
    EstimateResponse,
    EstimateConfirmRequest,
    EstimateConfirmResponse,
    EstimateRejectRequest,
    EstimateRejectResponse,
    PaymentInfo
)
from app.services.notification_helpers import (
    notify_estimate_submitted,
    notify_estimate_confirmed,
    notify_estimate_rejected
)

router = APIRouter(prefix="/api/estimates", tags=["estimates"])


# ==================== 견적 CRUD ====================

@router.post("", response_model=EstimateResponse, status_code=status.HTTP_201_CREATED)
def create_estimate(
    estimate_data: EstimateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    견적서 제출 (공급사)
    """
    # 프로젝트 확인
    project = db.query(Project).filter(Project.id == estimate_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 견적 번호 생성
    estimate_count = db.query(Estimate).filter(
        Estimate.project_id == estimate_data.project_id
    ).count()
    estimate_number = f"{project.project_number}-EST-{estimate_count + 1:03d}"

    # 견적서 생성
    estimate = Estimate(
        **estimate_data.model_dump(exclude={'estimate_items', 'project_id', 'supplier_id', 'item_id'}),
        project_id=estimate_data.project_id,
        item_id=estimate_data.item_id,
        supplier_id=current_user.id,
        estimate_number=estimate_number,
        status=EstimateStatus.SENT,  # 견적발송 상태
        submitted_at=datetime.utcnow()
    )

    db.add(estimate)
    db.flush()  # ID 생성

    # 견적 아이템 추가
    if estimate_data.estimate_items:
        for item_data in estimate_data.estimate_items:
            estimate_item = EstimateItem(
                **item_data.model_dump(),
                estimate_id=estimate.id
            )
            db.add(estimate_item)

    db.commit()
    db.refresh(estimate)

    # 알림 발송: 견적 제출됨 (→ 클라이언트 + 관리자)
    notify_estimate_submitted(db=db, estimate=estimate, project=project)

    return estimate


@router.get("", response_model=List[EstimateResponse])
def list_estimates(
    project_id: UUID = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    견적 목록 조회
    """
    query = db.query(Estimate)

    if project_id:
        query = query.filter(Estimate.project_id == project_id)

    # 공급사는 자신의 견적만 조회
    if current_user.role == "supplier":
        query = query.filter(Estimate.supplier_id == current_user.id)

    estimates = query.order_by(Estimate.created_at.desc()).all()
    return estimates


@router.get("/{estimate_id}", response_model=EstimateResponse)
def get_estimate(
    estimate_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    견적 상세 조회
    """
    estimate = db.query(Estimate).filter(Estimate.id == estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    return estimate


@router.patch("/{estimate_id}", response_model=EstimateResponse)
def update_estimate(
    estimate_id: UUID,
    estimate_data: EstimateUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    견적 수정
    """
    estimate = db.query(Estimate).filter(Estimate.id == estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    # 공급사는 자신의 견적만 수정 가능
    if current_user.role == "supplier" and estimate.supplier_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this estimate")

    # 업데이트
    update_data = estimate_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(estimate, key, value)

    db.commit()
    db.refresh(estimate)

    return estimate


# ==================== 견적 확정 ====================

@router.post("/confirm", response_model=EstimateConfirmResponse)
def confirm_estimate(
    request: EstimateConfirmRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    견적 확정 (관리자/발주사)

    원본 PHP: ajax_common2.php - dotco_comple_ok 케이스

    처리 내용:
    1. 기존 확정 견적 상태 변경 (있다면)
    2. 신규 견적 확정
    3. 시방서 병합
    4. 결제 정보 계산 및 저장
    5. 아이템/프로젝트 상태 업데이트
    """
    # 관리자 또는 클라이언트만 가능
    if current_user.role not in ["admin", "client"]:
        raise HTTPException(status_code=403, detail="Only admin or client can confirm estimates")

    # 견적서 조회
    estimate = db.query(Estimate).filter(Estimate.id == request.estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    if not estimate.total_amount:
        raise HTTPException(status_code=400, detail="Estimate total amount is required")

    # 1. 기존 확정 견적이 있다면 상태 변경
    if estimate.item_id:
        item = db.query(Item).filter(Item.id == estimate.item_id).first()
        if item and item.confirmed_estimate_id:
            old_estimate = db.query(Estimate).filter(Estimate.id == item.confirmed_estimate_id).first()
            if old_estimate:
                old_estimate.status = EstimateStatus.REQUESTING  # 견적요청중으로 변경

    # 2. 신규 견적 확정
    estimate.status = EstimateStatus.CONFIRMED
    estimate.manager_id = current_user.email  # 담당자 기록

    # 3. 결제 정보 계산
    # 원본 PHP: ss_price2 = ss_price × 1.1 (VAT 10%)
    total_with_vat = estimate.total_amount * Decimal('1.1')
    total_with_vat = total_with_vat.quantize(Decimal('0.01'))  # 소수점 2자리

    # 착수금 30%, 중도금 40%, 잔금 30%
    down_payment = (total_with_vat * Decimal('0.3')).quantize(Decimal('0.01'))
    mid_payment = (total_with_vat * Decimal('0.4')).quantize(Decimal('0.01'))
    balance_payment = (total_with_vat * Decimal('0.3')).quantize(Decimal('0.01'))

    payment_info = PaymentInfo(
        total_amount=total_with_vat,
        down_payment=down_payment,
        mid_payment=mid_payment,
        balance_payment=balance_payment
    )

    # 4. 아이템 업데이트
    merged_specification = False
    if estimate.item_id:
        item = db.query(Item).filter(Item.id == estimate.item_id).first()
        if item:
            # 확정된 견적 ID 저장
            item.confirmed_estimate_id = estimate.id

            # 결제 정보 저장
            item.payment_status = "착수금대기"
            item.payment_calculate = "착수금"
            item.down_payment = down_payment
            item.deposit = down_payment
            item.mid_payment = mid_payment
            item.balance_payment = balance_payment

            # 5. 시방서 병합 (공급사 시방서가 있다면)
            supplier_spec = db.query(SupplSpecification).filter(
                SupplSpecification.item_id == estimate.item_id,
                SupplSpecification.supplier_id == estimate.supplier_id
            ).first()

            if supplier_spec:
                # 시방서 병합 API를 직접 호출하는 대신 여기서 처리
                from app.models.project import Specification

                specification = db.query(Specification).filter(
                    Specification.item_id == estimate.item_id
                ).first()

                if specification:
                    # 병합 로직
                    if supplier_spec.length:
                        specification.length = supplier_spec.length
                        item.length = supplier_spec.length
                    if supplier_spec.width:
                        specification.width = supplier_spec.width
                        item.width = supplier_spec.width
                    if supplier_spec.thickness:
                        specification.thickness = supplier_spec.thickness
                        item.thickness = supplier_spec.thickness
                    if supplier_spec.unit_weight:
                        specification.unit_weight = supplier_spec.unit_weight
                        item.weight_per_unit = supplier_spec.unit_weight
                    if supplier_spec.cvt:
                        specification.cvt = supplier_spec.cvt
                    if supplier_spec.process_names:
                        specification.process_names = supplier_spec.process_names
                        # 공정 개수 계산
                        process_count = len([name for name in supplier_spec.process_names if name and name.strip()])
                        specification.process_count = process_count
                    if supplier_spec.process_specs:
                        specification.process_specs = supplier_spec.process_specs

                    specification.version += 1
                    merged_specification = True

    # 6. 프로젝트 상태 업데이트
    project = db.query(Project).filter(Project.id == estimate.project_id).first()
    if project and project.status == ProjectStatus.ESTIMATING:
        project.status = ProjectStatus.CONTRACTED

    db.commit()

    # 알림 발송: 견적 확정됨 (→ 공급사)
    notify_estimate_confirmed(db=db, estimate=estimate, project=project)

    return EstimateConfirmResponse(
        success=True,
        message="견적이 확정되었습니다.",
        estimate_id=estimate.id,
        payment_info=payment_info,
        merged_specification=merged_specification
    )


# ==================== 견적 거절 ====================

@router.post("/reject", response_model=EstimateRejectResponse)
def reject_estimate(
    request: EstimateRejectRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    견적 거절 (관리자/발주사)

    원본 PHP: ajax_common2.php - dotco_comple_no 케이스
    """
    # 관리자 또는 클라이언트만 가능
    if current_user.role not in ["admin", "client"]:
        raise HTTPException(status_code=403, detail="Only admin or client can reject estimates")

    # 견적서 조회
    estimate = db.query(Estimate).filter(Estimate.id == request.estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    # 상태 변경
    estimate.status = EstimateStatus.RE_REQUEST  # 재요청
    estimate.rejection_reason = request.rejection_reason

    db.commit()

    # 알림 발송: 견적 반려됨 (→ 공급사)
    project = db.query(Project).filter(Project.id == estimate.project_id).first()
    if project:
        notify_estimate_rejected(
            db=db,
            estimate=estimate,
            project=project,
            rejection_reason=request.rejection_reason
        )

    return EstimateRejectResponse(
        success=True,
        message="견적이 거절되었습니다.",
        estimate_id=estimate.id
    )


# ==================== 파일 업로드 API ====================

@router.post("/{estimate_id}/upload-file")
async def upload_estimate_file(
    estimate_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    견적서 파일 업로드 (PDF, Excel 등)
    자사 양식(cp) 견적서인 경우 사용
    """
    # 견적서 조회
    estimate = db.query(Estimate).filter(Estimate.id == estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    # 공급사는 자신의 견적서만 업로드 가능
    if current_user.role == "supplier" and estimate.supplier_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to upload file for this estimate")

    # 파일 업로드
    result = await storage.upload_document(file, folder="estimates")

    # 견적서 파일 URL 업데이트
    estimate.file_url = result["url"]

    db.commit()
    db.refresh(estimate)

    return {
        "success": True,
        "message": "Estimate file uploaded successfully",
        "url": result["url"],
        "filename": result["filename"]
    }


@router.get("/{estimate_id}/pdf")
async def download_estimate_pdf(
    estimate_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """견적서 PDF 다운로드"""
    # 견적서 조회
    estimate = db.query(Estimate).filter(Estimate.id == estimate_id).first()
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")

    # 권한 확인
    item = db.query(Item).filter(Item.id == estimate.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    project = db.query(Project).filter(Project.id == item.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 권한 체크 (관리자, 발주사, 해당 공급사만 다운로드 가능)
    if current_user.role != "admin":
        if current_user.role == "client" and project.client_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")
        if current_user.role == "supplier" and estimate.supplier_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")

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
        pdf_bytes = pdf_service.generate_estimate_pdf(
            estimate={
                'estimate_number': estimate.estimate_number,
                'unit_price': estimate.unit_price,
                'quantity': estimate.quantity,
                'total_price': estimate.total_price,
                'vat_amount': estimate.vat_amount,
                'total_amount': estimate.total_amount,
                'valid_until': estimate.valid_until.strftime('%Y년 %m월 %d일') if estimate.valid_until else None,
                'notes': estimate.notes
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
        filename = f"견적서_{estimate.estimate_number}.pdf"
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

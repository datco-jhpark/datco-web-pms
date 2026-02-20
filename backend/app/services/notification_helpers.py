"""
알림 헬퍼 함수

특정 비즈니스 이벤트에 대한 알림을 생성하는 헬퍼 함수들
"""

from typing import List
from uuid import UUID
from sqlalchemy.orm import Session

from app.models.notification import NotificationType
from app.models.project import Project, Estimate, Contract, Payment
from app.models.user import User
from app.services.notification_service import notification_service
from app.services.kakao_service import get_kakao_service


def notify_estimate_requested(
    db: Session,
    project: Project,
    item_id: UUID,
    supplier_ids: List[UUID]
):
    """
    견적 요청 알림 (→ 공급사들)

    Args:
        db: 데이터베이스 세션
        project: 프로젝트
        item_id: 아이템 ID
        supplier_ids: 공급사 ID 목록
    """
    title = f"새로운 견적 요청: {project.title}"
    message = f"{project.project_number} 프로젝트에 대한 견적 요청이 도착했습니다."
    link = f"/projects/{project.id}?tab=estimates"

    notification_service.create_bulk_notifications(
        db=db,
        user_ids=supplier_ids,
        notification_type=NotificationType.ESTIMATE_REQUESTED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        item_id=item_id
    )

    # 카카오 알림톡 발송
    kakao_service = get_kakao_service()
    if kakao_service:
        client = db.query(User).filter(User.id == project.client_id).first()
        client_name = client.full_name if client else "발주사"

        for supplier_id in supplier_ids:
            supplier = db.query(User).filter(User.id == supplier_id).first()
            if supplier and supplier.phone:
                kakao_service.send_estimate_request(
                    phone_number=supplier.phone.replace("-", "").replace(" ", ""),
                    supplier_name=supplier.full_name,
                    project_title=project.title,
                    client_name=client_name,
                    deadline="7일 이내"  # 실제로는 프로젝트의 deadline 필드 사용
                )


def notify_estimate_submitted(
    db: Session,
    estimate: Estimate,
    project: Project
):
    """
    견적 제출 알림 (→ 클라이언트 + 관리자)

    Args:
        db: 데이터베이스 세션
        estimate: 견적
        project: 프로젝트
    """
    supplier = db.query(User).filter(User.id == estimate.supplier_id).first()
    supplier_name = supplier.full_name if supplier else "공급사"

    title = f"견적 제출: {project.title}"
    message = f"{supplier_name}님이 견적을 제출했습니다. 금액: ₩{estimate.total_amount:,.0f}"
    link = f"/projects/{project.id}?tab=estimates"

    # 클라이언트에게 알림
    recipients = [project.client_id]

    # 관리자에게도 알림
    admins = db.query(User).filter(User.role == "admin").all()
    recipients.extend([admin.id for admin in admins])

    notification_service.create_bulk_notifications(
        db=db,
        user_ids=recipients,
        notification_type=NotificationType.ESTIMATE_SUBMITTED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        estimate_id=estimate.id
    )

    # 카카오 알림톡 발송 (클라이언트에게만)
    kakao_service = get_kakao_service()
    if kakao_service:
        client = db.query(User).filter(User.id == project.client_id).first()
        if client and client.phone:
            amount_formatted = f"{estimate.total_amount:,.0f}원"
            kakao_service.send_estimate_submitted(
                phone_number=client.phone.replace("-", "").replace(" ", ""),
                client_name=client.full_name,
                project_title=project.title,
                supplier_name=supplier_name,
                amount=amount_formatted
            )


def notify_estimate_confirmed(
    db: Session,
    estimate: Estimate,
    project: Project
):
    """
    견적 확정 알림 (→ 공급사)

    Args:
        db: 데이터베이스 세션
        estimate: 견적
        project: 프로젝트
    """
    title = f"견적 확정: {project.title}"
    message = f"축하합니다! 귀하의 견적이 확정되었습니다. 계약 진행을 준비해 주세요."
    link = f"/projects/{project.id}?tab=estimates"

    notification_service.create_notification(
        db=db,
        user_id=estimate.supplier_id,
        notification_type=NotificationType.ESTIMATE_CONFIRMED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        estimate_id=estimate.id
    )


def notify_estimate_rejected(
    db: Session,
    estimate: Estimate,
    project: Project,
    rejection_reason: str
):
    """
    견적 반려 알림 (→ 공급사)

    Args:
        db: 데이터베이스 세션
        estimate: 견적
        project: 프로젝트
        rejection_reason: 반려 사유
    """
    title = f"견적 반려: {project.title}"
    message = f"견적이 반려되었습니다. 사유: {rejection_reason}"
    link = f"/projects/{project.id}?tab=estimates"

    notification_service.create_notification(
        db=db,
        user_id=estimate.supplier_id,
        notification_type=NotificationType.ESTIMATE_REJECTED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        estimate_id=estimate.id
    )


def notify_contract_created(
    db: Session,
    contract: Contract,
    project: Project,
    estimate: Estimate
):
    """
    계약 생성 알림 (→ 모든 당사자)

    Args:
        db: 데이터베이스 세션
        contract: 계약
        project: 프로젝트
        estimate: 견적
    """
    title = f"계약 생성: {project.title}"
    message = f"계약서가 생성되었습니다. 계약번호: {contract.contract_number}"
    link = f"/projects/{project.id}?tab=contracts"

    # 클라이언트, 공급사, 관리자 모두에게 알림
    recipients = [project.client_id, estimate.supplier_id]

    admins = db.query(User).filter(User.role == "admin").all()
    recipients.extend([admin.id for admin in admins])

    notification_service.create_bulk_notifications(
        db=db,
        user_ids=recipients,
        notification_type=NotificationType.CONTRACT_CREATED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        contract_id=contract.id
    )


def notify_contract_signature_requested(
    db: Session,
    contract: Contract,
    project: Project,
    user_id: UUID,
    role_name: str
):
    """
    계약 서명 요청 알림 (→ 해당 역할)

    Args:
        db: 데이터베이스 세션
        contract: 계약
        project: 프로젝트
        user_id: 서명해야 할 사용자 ID
        role_name: 역할명 (한글)
    """
    title = f"서명 요청: {project.title}"
    message = f"{role_name} 서명이 필요합니다. 계약번호: {contract.contract_number}"
    link = f"/projects/{project.id}?tab=contracts"

    notification_service.create_notification(
        db=db,
        user_id=user_id,
        notification_type=NotificationType.CONTRACT_SIGNATURE_REQUESTED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        contract_id=contract.id
    )


def notify_contract_signed(
    db: Session,
    contract: Contract,
    project: Project,
    estimate: Estimate
):
    """
    계약 체결 완료 알림 (→ 모든 당사자)

    Args:
        db: 데이터베이스 세션
        contract: 계약
        project: 프로젝트
        estimate: 견적
    """
    title = f"계약 체결 완료: {project.title}"
    message = f"모든 서명이 완료되어 계약이 체결되었습니다. 계약번호: {contract.contract_number}"
    link = f"/projects/{project.id}?tab=contracts"

    # 클라이언트, 공급사, 관리자 모두에게 알림
    recipients = [project.client_id, estimate.supplier_id]

    admins = db.query(User).filter(User.role == "admin").all()
    recipients.extend([admin.id for admin in admins])

    notification_service.create_bulk_notifications(
        db=db,
        user_ids=recipients,
        notification_type=NotificationType.CONTRACT_SIGNED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        contract_id=contract.id
    )


def notify_payment_requested(
    db: Session,
    payment: Payment,
    contract: Contract,
    project: Project
):
    """
    결제 요청 알림 (→ 클라이언트)

    Args:
        db: 데이터베이스 세션
        payment: 결제
        contract: 계약
        project: 프로젝트
    """
    payment_type_names = {
        "deposit": "착수금",
        "progress": "중도금",
        "balance": "잔금"
    }
    payment_type_name = payment_type_names.get(payment.payment_type.value, payment.payment_type.value)

    title = f"결제 요청: {payment_type_name}"
    message = f"{project.title} - {payment_type_name} 결제가 요청되었습니다. 금액: ₩{payment.amount:,.0f}"
    link = f"/projects/{project.id}?tab=payments"

    notification_service.create_notification(
        db=db,
        user_id=project.client_id,
        notification_type=NotificationType.PAYMENT_REQUESTED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        payment_id=payment.id,
        contract_id=contract.id
    )


def notify_payment_approved(
    db: Session,
    payment: Payment,
    contract: Contract,
    project: Project,
    estimate: Estimate
):
    """
    결제 승인 알림 (→ 공급사)

    Args:
        db: 데이터베이스 세션
        payment: 결제
        contract: 계약
        project: 프로젝트
        estimate: 견적
    """
    payment_type_names = {
        "deposit": "착수금",
        "progress": "중도금",
        "balance": "잔금"
    }
    payment_type_name = payment_type_names.get(payment.payment_type.value, payment.payment_type.value)

    title = f"결제 승인: {payment_type_name}"
    message = f"{project.title} - {payment_type_name} 결제가 승인되었습니다. 금액: ₩{payment.amount:,.0f}"
    link = f"/projects/{project.id}?tab=payments"

    notification_service.create_notification(
        db=db,
        user_id=estimate.supplier_id,
        notification_type=NotificationType.PAYMENT_APPROVED,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        payment_id=payment.id,
        contract_id=contract.id
    )


def notify_payment_paid(
    db: Session,
    payment: Payment,
    contract: Contract,
    project: Project,
    estimate: Estimate
):
    """
    결제 완료 알림 (→ 모든 당사자)

    Args:
        db: 데이터베이스 세션
        payment: 결제
        contract: 계약
        project: 프로젝트
        estimate: 견적
    """
    payment_type_names = {
        "deposit": "착수금",
        "progress": "중도금",
        "balance": "잔금"
    }
    payment_type_name = payment_type_names.get(payment.payment_type.value, payment.payment_type.value)

    title = f"결제 완료: {payment_type_name}"
    message = f"{project.title} - {payment_type_name} 결제가 완료되었습니다. 금액: ₩{payment.amount:,.0f}"
    link = f"/projects/{project.id}?tab=payments"

    # 클라이언트, 공급사 모두에게 알림
    recipients = [project.client_id, estimate.supplier_id]

    notification_service.create_bulk_notifications(
        db=db,
        user_ids=recipients,
        notification_type=NotificationType.PAYMENT_PAID,
        title=title,
        message=message,
        link=link,
        project_id=project.id,
        payment_id=payment.id,
        contract_id=contract.id
    )

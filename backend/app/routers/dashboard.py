from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, extract, case
from datetime import datetime, timedelta
from typing import List

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.project import (
    Project, Estimate, Contract, Payment,
    ProjectStatus, EstimateStatus, ContractStatus, PaymentStatus
)
from app.models.claim import Claim, ClaimStatus, ClaimPriority
from pydantic import BaseModel
from decimal import Decimal

router = APIRouter()

class DashboardStats(BaseModel):
    # 프로젝트 통계
    total_projects: int
    active_projects: int
    completed_projects: int

    # 견적 통계
    total_estimates: int
    pending_estimates: int
    confirmed_estimates: int

    # 계약 통계
    total_contracts: int
    signed_contracts: int

    # 결제 통계
    total_payments: int
    pending_payments: int
    paid_payments: int
    total_amount_pending: Decimal
    total_amount_paid: Decimal

    # 클레임 통계
    total_claims: int
    open_claims: int
    resolved_claims: int
    urgent_claims: int

    # 역할별 추가 정보
    role_specific: dict

@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    대시보드 통계 조회
    역할별로 다른 통계 제공
    """

    # 기본 쿼리
    project_query = db.query(Project)
    estimate_query = db.query(Estimate)
    contract_query = db.query(Contract)
    payment_query = db.query(Payment)
    claim_query = db.query(Claim)

    # 역할별 필터링
    if current_user.role == "client":
        # 클라이언트: 자신의 프로젝트만
        project_query = project_query.filter(Project.client_id == current_user.id)
        # 견적은 자신의 프로젝트에 대한 것만
        estimate_query = estimate_query.join(Project).filter(Project.client_id == current_user.id)
        contract_query = contract_query.join(Project).filter(Project.client_id == current_user.id)
        payment_query = payment_query.join(Contract).join(Project).filter(Project.client_id == current_user.id)
        # 클레임은 자신의 프로젝트에 대한 것만
        claim_query = claim_query.join(Project).filter(Project.client_id == current_user.id)

    elif current_user.role == "supplier":
        # 공급사: 자신이 제출한 견적만
        estimate_query = estimate_query.filter(Estimate.supplier_id == current_user.id)
        # 계약은 자신의 견적이 확정된 것만
        contract_query = contract_query.join(Estimate).filter(Estimate.supplier_id == current_user.id)
        payment_query = payment_query.join(Contract).join(Estimate).filter(Estimate.supplier_id == current_user.id)
        # 프로젝트는 자신이 참여한 것만 (견적 제출한 프로젝트)
        supplier_project_ids = db.query(Estimate.project_id).filter(
            Estimate.supplier_id == current_user.id
        ).distinct().subquery()
        project_query = project_query.filter(Project.id.in_(supplier_project_ids))
        # 클레임은 자신이 담당하거나 공급사로 지정된 것만
        claim_query = claim_query.filter(
            (Claim.supplier_id == current_user.id) | (Claim.assigned_to == current_user.id)
        )

    # 프로젝트 통계
    total_projects = project_query.count()
    active_projects = project_query.filter(
        Project.status.in_([
            ProjectStatus.PREPARING,
            ProjectStatus.ESTIMATING,
            ProjectStatus.DEVELOPING,
            ProjectStatus.SHIPPING
        ])
    ).count()
    completed_projects = project_query.filter(
        Project.status == ProjectStatus.COMPLETED
    ).count()

    # 견적 통계
    total_estimates = estimate_query.count()
    pending_estimates = estimate_query.filter(
        Estimate.status.in_([EstimateStatus.REQUESTING, EstimateStatus.SENT])
    ).count()
    confirmed_estimates = estimate_query.filter(
        Estimate.status == EstimateStatus.CONFIRMED
    ).count()

    # 계약 통계
    total_contracts = contract_query.count()
    signed_contracts = contract_query.filter(
        Contract.status.in_([ContractStatus.SIGNED, ContractStatus.ACTIVE])
    ).count()

    # 결제 통계
    total_payments = payment_query.count()
    pending_payments = payment_query.filter(
        Payment.status == PaymentStatus.PENDING
    ).count()
    paid_payments = payment_query.filter(
        Payment.status == PaymentStatus.PAID
    ).count()

    # 결제 금액 합계
    total_amount_pending = db.query(func.sum(Payment.amount)).filter(
        Payment.id.in_(payment_query.filter(Payment.status == PaymentStatus.PENDING).with_entities(Payment.id))
    ).scalar() or Decimal('0')

    total_amount_paid = db.query(func.sum(Payment.amount)).filter(
        Payment.id.in_(payment_query.filter(Payment.status == PaymentStatus.PAID).with_entities(Payment.id))
    ).scalar() or Decimal('0')

    # 클레임 통계
    total_claims = claim_query.count()
    open_claims = claim_query.filter(
        Claim.status.in_([
            ClaimStatus.SUBMITTED.value,
            ClaimStatus.REVIEWING.value,
            ClaimStatus.ACTION_REQUIRED.value,
            ClaimStatus.IN_PROGRESS.value
        ])
    ).count()
    resolved_claims = claim_query.filter(
        Claim.status.in_([ClaimStatus.RESOLVED.value, ClaimStatus.CLOSED.value])
    ).count()
    urgent_claims = claim_query.filter(
        and_(
            Claim.priority == ClaimPriority.URGENT.value,
            Claim.status.notin_([
                ClaimStatus.RESOLVED.value,
                ClaimStatus.CLOSED.value,
                ClaimStatus.REJECTED.value
            ])
        )
    ).count()

    # 역할별 추가 정보
    role_specific = {}

    if current_user.role == "admin":
        # 관리자: 전체 시스템 통계
        role_specific = {
            "total_users": db.query(User).count(),
            "total_clients": db.query(User).filter(User.role == "client").count(),
            "total_suppliers": db.query(User).filter(User.role == "supplier").count(),
            "recent_projects": project_query.order_by(Project.created_at.desc()).limit(5).count()
        }
    elif current_user.role == "client":
        # 클라이언트: 최근 활동
        role_specific = {
            "pending_actions": pending_estimates,  # 확정 대기 중인 견적
            "recent_estimates": estimate_query.order_by(Estimate.created_at.desc()).limit(5).count()
        }
    elif current_user.role == "supplier":
        # 공급사: 제출 현황
        role_specific = {
            "my_estimates": total_estimates,
            "won_contracts": signed_contracts,
            "win_rate": round((signed_contracts / total_estimates * 100) if total_estimates > 0 else 0, 1)
        }

    return DashboardStats(
        total_projects=total_projects,
        active_projects=active_projects,
        completed_projects=completed_projects,
        total_estimates=total_estimates,
        pending_estimates=pending_estimates,
        confirmed_estimates=confirmed_estimates,
        total_contracts=total_contracts,
        signed_contracts=signed_contracts,
        total_payments=total_payments,
        pending_payments=pending_payments,
        paid_payments=paid_payments,
        total_amount_pending=total_amount_pending,
        total_amount_paid=total_amount_paid,
        total_claims=total_claims,
        open_claims=open_claims,
        resolved_claims=resolved_claims,
        urgent_claims=urgent_claims,
        role_specific=role_specific
    )


class MonthlyRevenue(BaseModel):
    """월별 매출 데이터"""
    month: str  # YYYY-MM
    revenue: Decimal
    count: int


class ProjectStatusDistribution(BaseModel):
    """프로젝트 상태별 분포"""
    status: str
    count: int
    percentage: float


class SupplierPerformance(BaseModel):
    """공급사별 성과"""
    supplier_id: str
    supplier_name: str
    total_estimates: int
    confirmed_estimates: int
    total_revenue: Decimal
    win_rate: float


@router.get("/charts/monthly-revenue", response_model=List[MonthlyRevenue])
async def get_monthly_revenue(
    months: int = 12,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    월별 매출 추이 (최근 N개월)
    """
    # 관리자만 접근 가능
    if current_user.role != "admin":
        return []

    # 최근 N개월 계산
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=30 * months)

    # 월별 매출 집계 (완료된 결제만)
    results = db.query(
        func.to_char(Payment.paid_at, 'YYYY-MM').label('month'),
        func.sum(Payment.amount).label('revenue'),
        func.count(Payment.id).label('count')
    ).filter(
        Payment.status == PaymentStatus.PAID,
        Payment.paid_at >= start_date,
        Payment.paid_at <= end_date
    ).group_by(
        func.to_char(Payment.paid_at, 'YYYY-MM')
    ).order_by(
        func.to_char(Payment.paid_at, 'YYYY-MM')
    ).all()

    # 모든 월을 포함하도록 데이터 채우기
    monthly_data = {}
    current = start_date
    while current <= end_date:
        month_key = current.strftime('%Y-%m')
        monthly_data[month_key] = {'revenue': Decimal('0'), 'count': 0}
        current = current + timedelta(days=32)
        current = current.replace(day=1)

    # 실제 데이터로 업데이트
    for row in results:
        if row.month in monthly_data:
            monthly_data[row.month] = {
                'revenue': row.revenue or Decimal('0'),
                'count': row.count or 0
            }

    # 정렬된 리스트로 변환
    return [
        MonthlyRevenue(month=month, revenue=data['revenue'], count=data['count'])
        for month, data in sorted(monthly_data.items())
    ]


@router.get("/charts/project-status-distribution", response_model=List[ProjectStatusDistribution])
async def get_project_status_distribution(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    프로젝트 상태별 분포
    """
    query = db.query(Project)

    # 역할별 필터링
    if current_user.role == "client":
        query = query.filter(Project.client_id == current_user.id)
    elif current_user.role == "supplier":
        supplier_project_ids = db.query(Estimate.project_id).filter(
            Estimate.supplier_id == current_user.id
        ).distinct().subquery()
        query = query.filter(Project.id.in_(supplier_project_ids))

    # 상태별 집계
    total = query.count()
    if total == 0:
        return []

    results = db.query(
        Project.status,
        func.count(Project.id).label('count')
    ).filter(
        Project.id.in_(query.with_entities(Project.id))
    ).group_by(
        Project.status
    ).all()

    return [
        ProjectStatusDistribution(
            status=row.status.value,
            count=row.count,
            percentage=round(row.count / total * 100, 1)
        )
        for row in results
    ]


@router.get("/charts/supplier-performance", response_model=List[SupplierPerformance])
async def get_supplier_performance(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    공급사별 성과 (관리자만)
    """
    if current_user.role != "admin":
        return []

    # 공급사별 견적 및 매출 집계
    results = db.query(
        User.id,
        User.full_name,
        func.count(Estimate.id).label('total_estimates'),
        func.sum(
            case(
                (Estimate.status == EstimateStatus.CONFIRMED, 1),
                else_=0
            )
        ).label('confirmed_estimates'),
        func.coalesce(
            func.sum(
                case(
                    (Estimate.status == EstimateStatus.CONFIRMED, Estimate.total_amount),
                    else_=0
                )
            ),
            Decimal('0')
        ).label('total_revenue')
    ).join(
        Estimate, User.id == Estimate.supplier_id
    ).filter(
        User.role == "supplier"
    ).group_by(
        User.id, User.full_name
    ).order_by(
        func.count(Estimate.id).desc()
    ).limit(limit).all()

    return [
        SupplierPerformance(
            supplier_id=str(row.id),
            supplier_name=row.full_name,
            total_estimates=row.total_estimates,
            confirmed_estimates=row.confirmed_estimates,
            total_revenue=row.total_revenue,
            win_rate=round(
                (row.confirmed_estimates / row.total_estimates * 100) if row.total_estimates > 0 else 0,
                1
            )
        )
        for row in results
    ]

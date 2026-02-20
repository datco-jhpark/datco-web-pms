from sqlalchemy import Column, String, Text, Date, DateTime, Enum, ForeignKey, Integer, DECIMAL, Boolean
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum

from app.core.database import Base

class ProjectStatus(str, enum.Enum):
    PREPARING = "preparing"
    ESTIMATING = "estimating"
    CONTRACTED = "contracted"
    DEVELOPING = "developing"
    SHIPPING = "shipping"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class EstimateStatus(str, enum.Enum):
    """견적 상태 (se_state)"""
    REQUESTING = "견적요청중"  # 견적 요청중
    SENT = "견적발송"  # 견적 발송됨
    CONFIRMED = "확정"  # 견적 확정
    RE_REQUEST = "재요청"  # 재요청 (거절됨)

class EstimateType(str, enum.Enum):
    """견적 타입 (se_type)"""
    CP = "cp"  # 자사 양식
    DC = "dc"  # 닷코 양식
    CPDC = "cpdc"  # 혼합 (공정확정/직수)

class ContractStatus(str, enum.Enum):
    DRAFT = "draft"
    PENDING = "pending"
    SIGNED = "signed"
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class PaymentType(str, enum.Enum):
    DEPOSIT = "deposit"
    PROGRESS = "progress"
    FINAL = "final"

class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    PAID = "paid"
    REJECTED = "rejected"

class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_number = Column(String(50), unique=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    client_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    status = Column(Enum(ProjectStatus, name='project_status', create_constraint=False, values_callable=lambda x: [e.value for e in x]), default=ProjectStatus.PREPARING)
    expected_completion_date = Column(Date)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    client = relationship("User", back_populates="projects", foreign_keys=[client_id])
    items = relationship("Item", back_populates="project", cascade="all, delete-orphan")
    estimates = relationship("Estimate", back_populates="project")
    contracts = relationship("Contract", back_populates="project")

class Specification(Base):
    __tablename__ = "specifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    item_id = Column(UUID(as_uuid=True), ForeignKey("items.id"), unique=True, nullable=False)

    # 제품 정보
    product_number = Column(String(100))
    product_name = Column(String(255))
    material = Column(String(100))  # sp_mma - 재료재질
    thickness = Column(String(50))  # sp_mth - 소재두께

    # 재료 정보 (BLK)
    material_width = Column(String(50))  # sp_mwi - 소재폭
    gravity = Column(String(50))  # sp_gravity - 비중
    length = Column(String(50))  # sp_Lside - 장변(mm)
    width = Column(String(50))  # sp_Sside - 단변(mm)

    # 중량 정보
    net_weight = Column(String(50))  # sp_net - net중량
    unit_weight = Column(String(50))  # sp_ea - EA중량

    # 공정 정보
    cvt = Column(String(50))  # sp_cvt - CVT (공정 유형)
    process_names = Column(JSONB)  # sp_opname - 공정명 배열 (JSON)
    process_specs = Column(JSONB)  # sp_op - 설비사양 배열 (JSON)
    process_count = Column(Integer)  # 공정 개수 (자동 계산)

    # 설비/기능 정보
    warranty_shot = Column(String(50))  # sp_wsh - 보증 SHOT
    warranty_shot2 = Column(String(50))  # sp_wsh2 - 보증 SHOT2
    continuous_production_qty = Column(String(50))  # sp_cpq - 연속 생산 가능수량
    continuous_production_qty2 = Column(String(50))  # sp_cpq2

    # 금형 제작 공정 (sp_mcp)
    mold_cavity_product = Column(String(50))  # sp_mcp - 금형 Cavity 제품
    mold_core_product = Column(String(50))  # sp_mcp2 - 금형 Core 제품
    mold_material = Column(String(100))  # sp_mmaterial - 금형 재질
    mold_size = Column(String(100))  # sp_msize - 금형 크기
    mold_weight = Column(String(50))  # sp_mweight - 금형 중량
    mold_type = Column(String(100))  # sp_mtype - 금형 타입

    # 공정 세부 정보
    programming = Column(String(100))  # sp_prg - 프로그래밍
    transport = Column(String(100))  # sp_tra - 운반/이송
    robot = Column(String(100))  # sp_rob - 로봇
    assembly = Column(String(100))  # sp_asm - 조립
    inspection = Column(String(100))  # sp_insp - 검사
    packaging = Column(String(100))  # sp_pack - 포장

    # 품질 정보
    tolerance = Column(String(100))  # sp_tol - 공차
    surface_treatment = Column(String(100))  # sp_surf - 표면처리
    heat_treatment = Column(String(100))  # sp_heat - 열처리
    hardness = Column(String(50))  # sp_hard - 경도

    # 생산 정보
    cycle_time = Column(String(50))  # sp_cycle - 사이클 타임
    cavity_count = Column(Integer)  # sp_cavity - 캐비티 수
    runner_type = Column(String(100))  # sp_runner - 러너 타입
    gate_type = Column(String(100))  # sp_gate - 게이트 타입
    cooling_time = Column(String(50))  # sp_cool - 냉각시간

    # 설비 사양
    press_tonnage = Column(String(50))  # sp_press - 프레스 톤수
    injection_machine = Column(String(100))  # sp_inject - 사출기
    welding_spec = Column(String(100))  # sp_weld - 용접 사양

    # 비용 관련
    unit_price = Column(DECIMAL(15, 2))  # sp_uprice - 단가
    mold_cost = Column(DECIMAL(15, 2))  # sp_mcost - 금형 비용

    # 일정 정보
    lead_time = Column(String(50))  # sp_lead - 리드타임
    mold_lead_time = Column(String(50))  # sp_mlead - 금형 제작 기간

    # 구조 정보 (sp_struc1~sp_struc27)
    struc1 = Column(String(100))  # 구조 필드 1
    struc2 = Column(String(100))  # 구조 필드 2
    struc3 = Column(String(100))  # 구조 필드 3
    struc4 = Column(String(100))  # 구조 필드 4
    struc5 = Column(String(100))  # 구조 필드 5
    struc6 = Column(String(100))  # 구조 필드 6
    struc7 = Column(String(100))  # 구조 필드 7
    struc8 = Column(String(100))  # 구조 필드 8
    struc9 = Column(String(100))  # 구조 필드 9
    struc10 = Column(String(100))  # 구조 필드 10
    struc11 = Column(String(100))  # 구조 필드 11
    struc12 = Column(String(100))  # 구조 필드 12
    struc13 = Column(String(100))  # 구조 필드 13
    struc14 = Column(String(100))  # 구조 필드 14
    struc15 = Column(String(100))  # 구조 필드 15
    struc16 = Column(String(100))  # 구조 필드 16
    struc17 = Column(String(100))  # 구조 필드 17
    struc18 = Column(String(100))  # 구조 필드 18
    struc19 = Column(String(100))  # 구조 필드 19
    struc20 = Column(String(100))  # 구조 필드 20
    struc21 = Column(String(100))  # 구조 필드 21
    struc22 = Column(String(100))  # 구조 필드 22
    struc23 = Column(String(100))  # 구조 필드 23
    struc24 = Column(String(100))  # 구조 필드 24
    struc25 = Column(String(100))  # 구조 필드 25
    struc26 = Column(String(100))  # 구조 필드 26
    struc27 = Column(String(100))  # 구조 필드 27

    # 서술 정보 (sp_des1~sp_des8) - 이미지 설명
    des1 = Column(Text)  # 설명 1
    des2 = Column(Text)  # 설명 2
    des3 = Column(Text)  # 설명 3
    des4 = Column(Text)  # 설명 4
    des5 = Column(Text)  # 설명 5
    des6 = Column(Text)  # 설명 6
    des7 = Column(Text)  # 설명 7
    des8 = Column(Text)  # 설명 8

    # 도면/이미지 (JSON)
    drawings = Column(JSONB)  # 도면 파일 경로 배열
    images = Column(JSONB)    # sp_img - 이미지 파일 경로 배열 (JSON)

    # 기타 정보
    notes = Column(Text)  # sp_oth - 기타사항
    version = Column(Integer, default=1)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    item = relationship("Item", back_populates="specification", uselist=False)
    creator = relationship("User")
    supplier_specifications = relationship("SupplSpecification",
                                         back_populates="specification",
                                         foreign_keys="SupplSpecification.item_id",
                                         primaryjoin="Specification.item_id == SupplSpecification.item_id",
                                         viewonly=True)

class SupplSpecification(Base):
    """공급사 시방서 (suppl_specification)"""
    __tablename__ = "supplier_specifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    item_id = Column(UUID(as_uuid=True), ForeignKey("items.id"), nullable=False)
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    # 시방서 타입
    spec_type = Column(String(50))  # ss_type - 작업 타입

    # 기본 정보
    cvt = Column(String(50))  # ss_cvt - CVT
    thickness = Column(String(50))  # ss_mth - 소재두께
    length = Column(String(50))  # ss_Lside - 장변(mm)
    width = Column(String(50))  # ss_Sside - 단변(mm)
    unit_weight = Column(String(50))  # ss_ea - EA중량

    # 공정 정보 (JSON)
    process_names = Column(JSONB)  # ss_opname - 공정명 (JSON)
    process_specs = Column(JSONB)  # ss_op - 설비사양 (JSON)

    # 견적 정보
    price = Column(DECIMAL(15, 2))  # ss_price - 견적 금액

    # 타임스탬프
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    item = relationship("Item", back_populates="supplier_specifications")
    supplier = relationship("User", foreign_keys=[supplier_id])
    specification = relationship("Specification", back_populates="supplier_specifications",
                                 foreign_keys=[item_id],
                                 primaryjoin="SupplSpecification.item_id == Specification.item_id",
                                 viewonly=True)

class ItemSupplier(Base):
    """아이템-공급사 연결 테이블 (다대다 관계)"""
    __tablename__ = "item_suppliers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    item_id = Column(UUID(as_uuid=True), ForeignKey("items.id"), nullable=False)
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    # 상태 관리
    status = Column(String(50), default="invited")  # invited, accepted, rejected
    invited_at = Column(DateTime, default=datetime.utcnow)
    responded_at = Column(DateTime)

    # Relationships
    item = relationship("Item", back_populates="item_suppliers")
    supplier = relationship("User")

    # 중복 방지 제약조건
    __table_args__ = (
        {'extend_existing': True},
    )

class Item(Base):
    __tablename__ = "items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    item_number = Column(String(100), unique=True, nullable=False)

    # 기본 정보 (원본: di_name, di_num, di_divide)
    item_name = Column(String(255))  # di_name - 품명
    part_number = Column(String(100))  # di_num - 품번
    item_category = Column(String(100))  # di_divide - 분류
    item_types = Column(Text)  # di_type - 타입 (쉼표 구분)

    # 기술 사양 (원본: di_thick, di_Lside, di_Sside, di_ea_weight)
    thickness = Column(String(50))  # di_thick - 두께
    length = Column(String(50))  # di_Lside - 장변
    width = Column(String(50))  # di_Sside - 단변
    weight_per_unit = Column(String(50))  # di_ea_weight - EA중량

    # 수량 및 단위
    quantity = Column(Integer, default=1)
    unit = Column(String(50))

    # 샘플 정보 (원본: di_sample, di_sample_date)
    has_sample = Column(Boolean, default=False)  # di_sample
    sample_date = Column(Date)  # di_sample_date

    # 파일 경로 (원본: di_photo, di_photo2)
    photo_url = Column(Text)  # di_photo
    photo2_url = Column(Text)  # di_photo2
    drawing_2d_url = Column(Text)  # 2D 도면
    drawing_3d_url = Column(Text)  # 3D 모델 (obj, stl, step)

    # 시방서 연동 (원본: di_sibang)
    has_specification = Column(Boolean, default=False)  # di_sibang = 'on'/'off'

    # 상태 관리 (원본: di_state, item_close_state)
    status = Column(String(50))  # di_state
    is_closed = Column(Boolean, default=False)  # item_close_state = 'closed'

    # 확정된 견적 (원본: di_comple)
    confirmed_estimate_id = Column(UUID(as_uuid=True), ForeignKey("estimates.id"))  # di_comple

    # 결제 정보 (원본: di_in_*)
    payment_status = Column(String(50))  # di_in_state - 착수금대기, 중도금대기, 잔금대기
    payment_calculate = Column(String(50))  # di_in_calculate - 계산방식
    down_payment = Column(DECIMAL(15, 2))  # di_in_downPay - 착수금 (30%)
    deposit = Column(DECIMAL(15, 2))  # di_in_deposit - 선금 (30%)
    mid_payment = Column(DECIMAL(15, 2))  # di_in_middlePay - 중도금 (40%)
    balance_payment = Column(DECIMAL(15, 2))  # di_in_balance - 잔금 (30%)

    # 비고
    notes = Column(Text)

    # 타임스탬프
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    project = relationship("Project", back_populates="items")
    specification = relationship("Specification", back_populates="item", uselist=False, cascade="all, delete-orphan")
    supplier_specifications = relationship("SupplSpecification", back_populates="item", cascade="all, delete-orphan")
    estimates = relationship("Estimate", back_populates="item", foreign_keys="Estimate.item_id")
    confirmed_estimate = relationship("Estimate", foreign_keys=[confirmed_estimate_id], post_update=True)
    estimate_items = relationship("EstimateItem", back_populates="item")
    item_suppliers = relationship("ItemSupplier", back_populates="item", cascade="all, delete-orphan")

class Estimate(Base):
    """공급사 견적서 (suppl_estimate)"""
    __tablename__ = "estimates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    estimate_number = Column(String(100), unique=True)  # se_no - 견적서 번호

    # FK
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    item_id = Column(UUID(as_uuid=True), ForeignKey("items.id"))  # item_num
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)  # mb_no

    # 견적 타입 및 상태
    estimate_type = Column(Enum(EstimateType, name='estimate_type', create_constraint=False, values_callable=lambda x: [e.value for e in x]))  # se_type
    status = Column(Enum(EstimateStatus, name='estimate_status', create_constraint=False, values_callable=lambda x: [e.value for e in x]), default=EstimateStatus.REQUESTING)  # se_state

    # 금액
    total_amount = Column(DECIMAL(15, 2))  # se_price - 견적 총액

    # 날짜 정보
    sample_date = Column(Date)  # se_sdate - 샘플 입고일
    mold_completion_date = Column(Date)  # se_gdate - 금형 완료일
    estimate_date = Column(Date)  # se_edate - 견적일자
    validity_date = Column(Date)  # se_edate2 - 견적 유효기간

    # 파일 정보 (자사양식인 경우)
    file_url = Column(Text)  # se_file - 견적서 파일 경로
    file_description = Column(Text)  # se_file_etc - 파일 설명

    # 발주처 정보 (닷코양식인 경우)
    client_name = Column(String(255))  # se_cname - 발주처명
    client_business_number = Column(String(50))  # se_cnum - 사업자번호
    client_address = Column(Text)  # se_addr - 주소
    contact_name = Column(String(100))  # se_dname - 담당자명
    business_type = Column(String(100))  # se_upte - 업태
    business_category = Column(String(100))  # se_zong - 종목
    manager_name = Column(String(100))  # se_mname - 매니저명
    manager_phone = Column(String(50))  # se_hpem - 휴대폰

    # 기타 정보
    location = Column(String(100))  # se_loca - 공급처 위치
    domestic_foreign = Column(String(50))  # se_cond - 국내/해외
    special_notes = Column(Text)  # se_etc - 특이사항
    order_content = Column(Text)  # se_order - 주문내용
    additional_info = Column(Text)  # se_info - 추가정보
    rejection_reason = Column(Text)  # se_sayu - 거절 사유

    # 담당자
    manager_id = Column(String(100))  # se_incharge - 담당자 ID

    # 타임스탬프
    submitted_at = Column(DateTime)  # se_date - 견적서 작성일시
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    project = relationship("Project", back_populates="estimates")
    item = relationship("Item", back_populates="estimates", foreign_keys=[item_id])
    supplier = relationship("User", back_populates="estimates")
    estimate_items = relationship("EstimateItem", back_populates="estimate", cascade="all, delete-orphan")
    contracts = relationship("Contract", back_populates="estimate")

class EstimateItem(Base):
    __tablename__ = "estimate_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    estimate_id = Column(UUID(as_uuid=True), ForeignKey("estimates.id"), nullable=False)
    item_id = Column(UUID(as_uuid=True), ForeignKey("items.id"))
    unit_price = Column(DECIMAL(15, 2), nullable=False)
    quantity = Column(Integer, nullable=False)
    subtotal = Column(DECIMAL(15, 2), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    estimate = relationship("Estimate", back_populates="estimate_items")
    item = relationship("Item", back_populates="estimate_items")

class Contract(Base):
    __tablename__ = "contracts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    estimate_id = Column(UUID(as_uuid=True), ForeignKey("estimates.id"), nullable=False)
    contract_number = Column(String(50), unique=True, nullable=False)
    total_amount = Column(DECIMAL(15, 2), nullable=False)
    client_signed = Column(Boolean, default=False)
    client_signed_at = Column(DateTime)
    supplier_signed = Column(Boolean, default=False)
    supplier_signed_at = Column(DateTime)
    pdf_url = Column(Text)
    status = Column(Enum(ContractStatus, name='contract_status', create_constraint=False, values_callable=lambda x: [e.value for e in x]), default=ContractStatus.DRAFT)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    project = relationship("Project", back_populates="contracts")
    estimate = relationship("Estimate", back_populates="contracts")
    payments = relationship("Payment", back_populates="contract")

class Payment(Base):
    __tablename__ = "payments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    contract_id = Column(UUID(as_uuid=True), ForeignKey("contracts.id"), nullable=False)
    payment_type = Column(Enum(PaymentType, name='payment_type', create_constraint=False, values_callable=lambda x: [e.value for e in x]), nullable=False)
    amount = Column(DECIMAL(15, 2), nullable=False)
    status = Column(Enum(PaymentStatus, name='payment_status', create_constraint=False, values_callable=lambda x: [e.value for e in x]), default=PaymentStatus.PENDING)
    receipt_url = Column(Text)
    notes = Column(Text)
    requested_at = Column(DateTime)
    approved_at = Column(DateTime)
    paid_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    contract = relationship("Contract", back_populates="payments")

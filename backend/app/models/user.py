from sqlalchemy import Column, String, Boolean, DateTime, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum

from app.core.database import Base

class UserRole(str, enum.Enum):
    CLIENT = "client"
    SUPPLIER = "supplier"
    ADMIN = "admin"

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    phone = Column(String(50))
    role = Column(Enum(UserRole, name='user_role', create_constraint=False, values_callable=lambda x: [e.value for e in x]), nullable=False, default=UserRole.CLIENT)
    company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id"))
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    email_verified_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    company = relationship("Company", back_populates="users")
    projects = relationship("Project", back_populates="client", foreign_keys="Project.client_id")
    estimates = relationship("Estimate", back_populates="supplier")
    # Note: notifications relationship removed to avoid circular import issues
    # Access notifications via: session.query(Notification).filter_by(user_id=user.id)

class Company(Base):
    __tablename__ = "companies"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    business_number = Column(String(50), unique=True)
    type = Column(String(50))
    address = Column(String)
    phone = Column(String(50))
    email = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    users = relationship("User", back_populates="company")

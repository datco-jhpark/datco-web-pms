# Import all models to register them with SQLAlchemy
from app.models.user import User, Company, UserRole
from app.models.project import (
    Project, Item, Specification, SupplSpecification,
    Estimate, EstimateItem, Contract, Payment, ItemSupplier,
    ProjectStatus, EstimateStatus, EstimateType, ContractStatus, PaymentStatus, PaymentType
)
from app.models.notification import (
    Notification, NotificationSetting,
    NotificationType, NotificationChannel
)
from app.models.claim import (
    Claim, ClaimComment, ClaimAction, ClaimFile,
    ClaimType, ClaimStatus, ClaimPriority, ClaimActionType
)

__all__ = [
    # User models
    "User",
    "Company",
    "UserRole",

    # Project models
    "Project",
    "Item",
    "Specification",
    "SupplSpecification",
    "Estimate",
    "EstimateItem",
    "Contract",
    "Payment",
    "ItemSupplier",
    "ProjectStatus",
    "EstimateStatus",
    "EstimateType",
    "ContractStatus",
    "PaymentStatus",
    "PaymentType",

    # Notification models
    "Notification",
    "NotificationSetting",
    "NotificationType",
    "NotificationChannel",

    # Claim models
    "Claim",
    "ClaimComment",
    "ClaimAction",
    "ClaimFile",
    "ClaimType",
    "ClaimStatus",
    "ClaimPriority",
    "ClaimActionType",
]

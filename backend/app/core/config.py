from pydantic_settings import BaseSettings
from typing import List
import json

class Settings(BaseSettings):
    # Project
    PROJECT_NAME: str = "DATCO PMS API"
    VERSION: str = "1.0.0"

    # Database
    DATABASE_URL: str = "postgresql://datco_user:datco_password@localhost:5432/datco"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # Security
    SECRET_KEY: str = "your-secret-key-change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost"]

    # File Upload
    MAX_UPLOAD_SIZE: int = 100 * 1024 * 1024  # 100MB
    ALLOWED_EXTENSIONS: List[str] = [
        "pdf", "doc", "docx", "xls", "xlsx",
        "jpg", "jpeg", "png", "gif",
        "dwg", "dxf", "step", "stl"
    ]

    # Email (optional)
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    FROM_EMAIL: str = "noreply@datco.kr"
    FROM_NAME: str = "DATCO PMS"

    # Kakao Alimtalk (optional)
    KAKAO_API_KEY: str = ""
    KAKAO_SENDER_KEY: str = ""
    KAKAO_API_URL: str = "https://api.kakao.com/v2/api/talk/send"

    # Frontend
    FRONTEND_URL: str = "http://localhost:3000"

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    class Config:
        env_file = ".env"
        case_sensitive = True

        @classmethod
        def parse_env_var(cls, field_name: str, raw_val: str):
            if field_name == 'BACKEND_CORS_ORIGINS':
                return json.loads(raw_val)
            return cls.json_loads(raw_val)

settings = Settings()

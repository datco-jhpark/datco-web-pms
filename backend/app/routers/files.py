"""
파일 관리 API
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from typing import Optional

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.core.storage import storage, BUCKET_IMAGES, BUCKET_DOCUMENTS, BUCKET_MODELS, BUCKET_THUMBNAILS
from app.models.user import User
from app.models.project import Item, Specification, SupplSpecification, Estimate, Contract
from pydantic import BaseModel
from fastapi.responses import RedirectResponse

router = APIRouter(prefix="/api/files", tags=["files"])


class FileDeleteRequest(BaseModel):
    """파일 삭제 요청"""
    object_name: str
    bucket: str = BUCKET_IMAGES  # 기본값: images


class FileDeleteResponse(BaseModel):
    """파일 삭제 응답"""
    success: bool
    message: str


@router.delete("", response_model=FileDeleteResponse)
async def delete_file(
    request: FileDeleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    파일 삭제

    권한:
    - 관리자: 모든 파일 삭제 가능
    - 일반 사용자: 자신이 업로드한 파일만 삭제 가능

    Args:
        request: 파일 삭제 요청 (object_name, bucket)
        current_user: 현재 로그인한 사용자

    Returns:
        파일 삭제 결과
    """
    # 관리자는 모든 파일 삭제 가능
    if current_user.role == "admin":
        result = storage.delete_file(request.object_name, request.bucket)
        return FileDeleteResponse(
            success=True,
            message="파일이 삭제되었습니다."
        )

    # 일반 사용자는 권한 확인 필요
    # object_name에서 파일 정보 추출
    # 예: "items/uuid.jpg", "specifications/uuid.pdf"
    parts = request.object_name.split("/")
    if len(parts) < 2:
        raise HTTPException(
            status_code=400,
            detail="Invalid object name format"
        )

    folder = parts[0]

    # 권한 검증 로직
    authorized = False

    # items 폴더: 자신의 프로젝트의 아이템인지 확인
    if folder == "items":
        # 아이템 조회 (DB에서 object_name으로 찾기는 어려우므로 간소화)
        # 실제 구현에서는 파일 메타데이터 테이블이 필요
        # 임시로 관리자만 삭제 가능하도록 제한
        authorized = False

    # specifications, estimates, contracts 등도 마찬가지

    if not authorized:
        raise HTTPException(
            status_code=403,
            detail="이 파일을 삭제할 권한이 없습니다. 관리자에게 문의하세요."
        )

    # 파일 삭제
    result = storage.delete_file(request.object_name, request.bucket)
    return FileDeleteResponse(
        success=True,
        message="파일이 삭제되었습니다."
    )


@router.delete("/by-url", response_model=FileDeleteResponse)
async def delete_file_by_url(
    url: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    URL로 파일 삭제

    MinIO presigned URL에서 object_name과 bucket을 추출하여 삭제합니다.

    Args:
        url: MinIO presigned URL
        current_user: 현재 로그인한 사용자

    Returns:
        파일 삭제 결과
    """
    # 관리자만 가능 (간소화)
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="파일 삭제는 관리자만 가능합니다."
        )

    # URL에서 object_name 추출
    # 예: http://minio:9000/datco-images/items/abc123.jpg?X-Amz-...
    try:
        # URL 파싱
        from urllib.parse import urlparse
        parsed = urlparse(url)
        path = parsed.path

        # /bucket/object-name 형식에서 bucket과 object_name 추출
        parts = path.strip("/").split("/", 1)
        if len(parts) < 2:
            raise ValueError("Invalid URL format")

        bucket = parts[0]
        object_name = parts[1]

        # 파일 삭제
        result = storage.delete_file(object_name, bucket)
        return FileDeleteResponse(
            success=True,
            message="파일이 삭제되었습니다."
        )

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"URL 파싱 실패: {str(e)}"
        )


@router.get("/thumbnail")
async def get_thumbnail(
    object_name: str,
    current_user: User = Depends(get_current_user)
):
    """
    썸네일 URL 가져오기

    Args:
        object_name: 원본 이미지 object_name (예: items/abc123.jpg)
        current_user: 현재 로그인한 사용자

    Returns:
        썸네일 URL로 리다이렉트 또는 에러
    """
    thumbnail_url = storage.get_thumbnail_url(object_name)

    if not thumbnail_url:
        raise HTTPException(
            status_code=404,
            detail="Thumbnail not found"
        )

    # 썸네일 URL로 리다이렉트
    return RedirectResponse(url=thumbnail_url)

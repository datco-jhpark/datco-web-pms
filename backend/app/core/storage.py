"""
MinIO Storage Utility
S3-compatible file storage for images, documents, and 3D models
"""

from minio import Minio
from minio.error import S3Error
from fastapi import UploadFile, HTTPException
from typing import Optional, List
import os
import uuid
from datetime import timedelta
from pathlib import Path
from PIL import Image
import io

# MinIO 설정
MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT", "minio:9000")
MINIO_ACCESS_KEY = os.getenv("MINIO_ROOT_USER", "minioadmin")
MINIO_SECRET_KEY = os.getenv("MINIO_ROOT_PASSWORD", "minioadmin123")
MINIO_SECURE = os.getenv("MINIO_SECURE", "false").lower() == "true"

# 버킷 이름
BUCKET_IMAGES = "datco-images"
BUCKET_DOCUMENTS = "datco-documents"
BUCKET_MODELS = "datco-models"
BUCKET_THUMBNAILS = "datco-thumbnails"

# 허용 파일 타입
ALLOWED_IMAGE_TYPES = {
    "image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"
}

ALLOWED_DOCUMENT_TYPES = {
    "application/pdf",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
}

ALLOWED_MODEL_TYPES = {
    "application/octet-stream",  # Generic binary (for .stl, .step, .obj)
    "model/stl",
    "model/obj",
    "application/step",
    "application/sla"
}

# 파일 확장자 매핑
MODEL_EXTENSIONS = {".stl", ".step", ".stp", ".obj", ".catpart"}

# 최대 파일 크기 (50MB)
MAX_FILE_SIZE = 50 * 1024 * 1024


class MinIOStorage:
    """MinIO Storage Manager"""

    def __init__(self):
        self.client = Minio(
            MINIO_ENDPOINT,
            access_key=MINIO_ACCESS_KEY,
            secret_key=MINIO_SECRET_KEY,
            secure=MINIO_SECURE
        )
        self._ensure_buckets()

    def _ensure_buckets(self):
        """버킷이 없으면 생성"""
        buckets = [BUCKET_IMAGES, BUCKET_DOCUMENTS, BUCKET_MODELS, BUCKET_THUMBNAILS]
        for bucket in buckets:
            try:
                if not self.client.bucket_exists(bucket):
                    self.client.make_bucket(bucket)
                    print(f"✓ Bucket created: {bucket}")
            except S3Error as e:
                print(f"Error creating bucket {bucket}: {e}")

    def _generate_filename(self, original_filename: str) -> str:
        """고유한 파일명 생성"""
        ext = Path(original_filename).suffix.lower()
        return f"{uuid.uuid4()}{ext}"

    def _validate_file_size(self, file: UploadFile):
        """파일 크기 검증"""
        file.file.seek(0, 2)  # 파일 끝으로 이동
        size = file.file.tell()
        file.file.seek(0)  # 처음으로 되돌림

        if size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail=f"File too large. Maximum size is {MAX_FILE_SIZE / 1024 / 1024}MB"
            )

    def _validate_file_type(self, file: UploadFile, allowed_types: set, file_category: str):
        """파일 타입 검증 (확장자 및 MIME 타입 기반)"""
        ext = Path(file.filename).suffix.lower()
        mime = file.content_type or "application/octet-stream"

        # 3D 모델 파일의 경우 확장자로 검증
        if file_category == "model":
            if ext not in MODEL_EXTENSIONS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid file extension. Allowed: {', '.join(MODEL_EXTENSIONS)}"
                )
            return  # 3D 모델은 MIME 타입 검사 생략

        # 이미지와 문서는 MIME 타입 또는 확장자로 검증
        valid = False
        if mime in allowed_types:
            valid = True
        elif file_category == "image" and ext in {'.jpg', '.jpeg', '.png', '.gif', '.webp'}:
            valid = True
        elif file_category == "document" and ext in {'.pdf', '.xls', '.xlsx', '.doc', '.docx'}:
            valid = True

        if not valid:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type: {mime}. Allowed types for {file_category}"
            )

    def _create_thumbnail(self, image_content: bytes, max_width: int = 200) -> bytes:
        """
        이미지 썸네일 생성

        Args:
            image_content: 원본 이미지 바이트
            max_width: 썸네일 최대 너비 (기본 200px)

        Returns:
            bytes: 썸네일 이미지 바이트
        """
        try:
            # 원본 이미지 열기
            image = Image.open(io.BytesIO(image_content))

            # RGBA를 RGB로 변환 (PNG 투명도 처리)
            if image.mode in ('RGBA', 'LA', 'P'):
                background = Image.new('RGB', image.size, (255, 255, 255))
                if image.mode == 'P':
                    image = image.convert('RGBA')
                background.paste(image, mask=image.split()[-1] if image.mode == 'RGBA' else None)
                image = background

            # 비율 유지하며 리사이징
            original_width, original_height = image.size
            if original_width > max_width:
                ratio = max_width / original_width
                new_height = int(original_height * ratio)
                image = image.resize((max_width, new_height), Image.LANCZOS)

            # JPEG로 저장 (품질 85)
            output = io.BytesIO()
            image.save(output, format='JPEG', quality=85, optimize=True)
            output.seek(0)

            return output.getvalue()
        except Exception as e:
            print(f"Thumbnail creation failed: {e}")
            return None

    async def upload_image(
        self,
        file: UploadFile,
        folder: str = "general",
        create_thumbnail: bool = True
    ) -> dict:
        """
        이미지 업로드

        Args:
            file: 업로드할 파일
            folder: 저장할 폴더 (예: items, specifications, projects)
            create_thumbnail: 썸네일 생성 여부 (기본 True)

        Returns:
            dict: {url, filename, size, content_type, thumbnail_url}
        """
        self._validate_file_size(file)
        self._validate_file_type(file, ALLOWED_IMAGE_TYPES, "image")

        filename = self._generate_filename(file.filename)
        object_name = f"{folder}/{filename}"

        try:
            # 파일 업로드
            content = await file.read()
            self.client.put_object(
                BUCKET_IMAGES,
                object_name,
                data=content,
                length=len(content),
                content_type=file.content_type
            )

            # URL 생성 (7일 유효)
            url = self.client.presigned_get_object(
                BUCKET_IMAGES,
                object_name,
                expires=timedelta(days=7)
            )

            result = {
                "url": url,
                "filename": filename,
                "object_name": object_name,
                "size": len(content),
                "content_type": file.content_type
            }

            # 썸네일 생성 및 업로드
            if create_thumbnail:
                thumbnail_content = self._create_thumbnail(content)
                if thumbnail_content:
                    thumbnail_object_name = f"{folder}/thumbnails/{filename}"
                    self.client.put_object(
                        BUCKET_THUMBNAILS,
                        thumbnail_object_name,
                        data=thumbnail_content,
                        length=len(thumbnail_content),
                        content_type="image/jpeg"
                    )

                    thumbnail_url = self.client.presigned_get_object(
                        BUCKET_THUMBNAILS,
                        thumbnail_object_name,
                        expires=timedelta(days=7)
                    )
                    result["thumbnail_url"] = thumbnail_url
                    result["thumbnail_object_name"] = thumbnail_object_name

            return result

        except S3Error as e:
            raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

    async def upload_document(
        self,
        file: UploadFile,
        folder: str = "general"
    ) -> dict:
        """
        문서 업로드 (PDF, Excel, Word 등)
        """
        self._validate_file_size(file)
        self._validate_file_type(file, ALLOWED_DOCUMENT_TYPES, "document")

        filename = self._generate_filename(file.filename)
        object_name = f"{folder}/{filename}"

        try:
            content = await file.read()
            self.client.put_object(
                BUCKET_DOCUMENTS,
                object_name,
                data=content,
                length=len(content),
                content_type=file.content_type
            )

            url = self.client.presigned_get_object(
                BUCKET_DOCUMENTS,
                object_name,
                expires=timedelta(days=7)
            )

            return {
                "url": url,
                "filename": filename,
                "object_name": object_name,
                "size": len(content),
                "content_type": file.content_type
            }

        except S3Error as e:
            raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

    async def upload_model(
        self,
        file: UploadFile,
        folder: str = "general"
    ) -> dict:
        """
        3D 모델 업로드 (.stl, .step, .obj 등)
        """
        self._validate_file_size(file)
        self._validate_file_type(file, ALLOWED_MODEL_TYPES, "model")

        filename = self._generate_filename(file.filename)
        object_name = f"{folder}/{filename}"

        try:
            content = await file.read()
            self.client.put_object(
                BUCKET_MODELS,
                object_name,
                data=content,
                length=len(content),
                content_type="application/octet-stream"
            )

            url = self.client.presigned_get_object(
                BUCKET_MODELS,
                object_name,
                expires=timedelta(days=7)
            )

            return {
                "url": url,
                "filename": filename,
                "object_name": object_name,
                "size": len(content),
                "content_type": file.content_type
            }

        except S3Error as e:
            raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

    def delete_file(self, object_name: str, bucket: str = BUCKET_IMAGES):
        """파일 삭제"""
        try:
            self.client.remove_object(bucket, object_name)
            return {"success": True, "message": "File deleted"}
        except S3Error as e:
            raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")

    def get_file_url(
        self,
        object_name: str,
        bucket: str = BUCKET_IMAGES,
        expires: timedelta = timedelta(days=7)
    ) -> str:
        """파일 URL 생성"""
        try:
            return self.client.presigned_get_object(bucket, object_name, expires=expires)
        except S3Error as e:
            raise HTTPException(status_code=500, detail=f"URL generation failed: {str(e)}")

    def get_thumbnail_url(
        self,
        object_name: str,
        expires: timedelta = timedelta(days=7)
    ) -> Optional[str]:
        """
        썸네일 URL 가져오기

        Args:
            object_name: 원본 이미지 object_name (예: items/abc123.jpg)
            expires: URL 만료 시간

        Returns:
            str: 썸네일 URL 또는 None (썸네일이 없는 경우)
        """
        try:
            # object_name에서 폴더와 파일명 분리
            parts = object_name.split('/')
            if len(parts) >= 2:
                folder = parts[0]
                filename = '/'.join(parts[1:])
                thumbnail_object_name = f"{folder}/thumbnails/{filename}"
            else:
                thumbnail_object_name = f"thumbnails/{object_name}"

            # 썸네일 존재 확인
            try:
                self.client.stat_object(BUCKET_THUMBNAILS, thumbnail_object_name)
                return self.client.presigned_get_object(
                    BUCKET_THUMBNAILS,
                    thumbnail_object_name,
                    expires=expires
                )
            except S3Error:
                return None

        except Exception as e:
            print(f"Thumbnail URL generation failed: {e}")
            return None


# 싱글톤 인스턴스
storage = MinIOStorage()

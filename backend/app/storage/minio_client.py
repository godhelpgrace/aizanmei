"""MinIO 文件存储客户端"""
from minio import Minio
from minio.error import S3Error
from app.core.config import settings
import uuid
import os
from datetime import timedelta
from typing import Optional, Tuple
import io
from starlette.concurrency import run_in_threadpool


def get_minio_client() -> Minio:
    return Minio(
        settings.MINIO_ENDPOINT,
        access_key=settings.MINIO_ACCESS_KEY,
        secret_key=settings.MINIO_SECRET_KEY,
        secure=settings.MINIO_SECURE,
    )


def ensure_buckets():
    """确保所有 bucket 存在"""
    client = get_minio_client()
    buckets = [
        settings.MINIO_BUCKET_AUDIO,
        settings.MINIO_BUCKET_IMAGES,
        settings.MINIO_BUCKET_SHEETS,
        settings.MINIO_BUCKET_VIDEOS,
    ]
    for bucket in buckets:
        if not client.bucket_exists(bucket):
            client.make_bucket(bucket)
            # 设置公共读取策略
            policy = f'''{{
                "Version": "2012-10-17",
                "Statement": [{{
                    "Effect": "Allow",
                    "Principal": {{"AWS": ["*"]}},
                    "Action": ["s3:GetObject"],
                    "Resource": ["arn:aws:s3:::{bucket}/*"]
                }}]
            }}'''
            client.set_bucket_policy(bucket, policy)


def upload_file(
    bucket: str,
    file_data: bytes,
    filename: str,
    content_type: str,
    folder: str = "",
) -> str:
    """上传文件到 MinIO，返回公共访问 URL"""
    client = get_minio_client()
    ext = os.path.splitext(filename)[1].lower()
    object_name = f"{folder}/{uuid.uuid4()}{ext}" if folder else f"{uuid.uuid4()}{ext}"

    client.put_object(
        bucket,
        object_name,
        io.BytesIO(file_data),
        length=len(file_data),
        content_type=content_type,
    )

    # 构建公共 URL
    scheme = "https" if settings.MINIO_SECURE else "http"
    return f"{scheme}://{settings.MINIO_ENDPOINT}/{bucket}/{object_name}"


async def upload_file_async(
    bucket: str,
    file_data: bytes,
    filename: str,
    content_type: str,
    folder: str = "",
) -> str:
    return await run_in_threadpool(upload_file, bucket, file_data, filename, content_type, folder)


def delete_file(bucket: str, object_name: str) -> bool:
    """删除文件"""
    try:
        client = get_minio_client()
        client.remove_object(bucket, object_name)
        return True
    except S3Error:
        return False


async def delete_file_async(bucket: str, object_name: str) -> bool:
    return await run_in_threadpool(delete_file, bucket, object_name)


def get_presigned_url(bucket: str, object_name: str, expires: int = 3600) -> Optional[str]:
    """生成预签名下载 URL"""
    try:
        client = get_minio_client()
        return client.presigned_get_object(bucket, object_name, expires=timedelta(seconds=expires))
    except S3Error:
        return None


def get_bucket_stats(bucket: str) -> dict:
    """获取 bucket 存储统计"""
    client = get_minio_client()
    total_size = 0
    total_objects = 0
    try:
        objects = client.list_objects(bucket, recursive=True)
        for obj in objects:
            total_size += obj.size or 0
            total_objects += 1
    except S3Error:
        pass
    return {"size_bytes": total_size, "object_count": total_objects}

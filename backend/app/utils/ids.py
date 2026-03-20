"""ID 相关校验工具"""

from typing import Optional
from uuid import UUID


def parse_uuid(value: str) -> Optional[str]:
    """将字符串解析为标准 UUID 字符串，失败返回 None。"""
    try:
        return str(UUID(str(value)))
    except (TypeError, ValueError, AttributeError):
        return None

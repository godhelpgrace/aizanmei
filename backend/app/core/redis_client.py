import redis.asyncio as aioredis
from app.core.config import settings
from typing import Optional, Any
import json

_redis_client: Optional[aioredis.Redis] = None


async def get_redis() -> aioredis.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )
    return _redis_client


async def cache_get(key: str) -> Optional[Any]:
    r = await get_redis()
    value = await r.get(key)
    if value:
        return json.loads(value)
    return None


async def cache_set(key: str, value: Any, ttl: int = 600) -> None:
    r = await get_redis()
    await r.setex(key, ttl, json.dumps(value, ensure_ascii=False, default=str))


async def cache_delete(pattern: str) -> int:
    r = await get_redis()
    keys = await r.keys(pattern)
    if keys:
        return await r.delete(*keys)
    return 0


async def cache_incr(key: str, ttl: int = 86400) -> int:
    r = await get_redis()
    count = await r.incr(key)
    if count == 1:
        await r.expire(key, ttl)
    return count

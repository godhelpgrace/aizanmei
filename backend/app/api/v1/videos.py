from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import Optional
from app.core.database import get_db
from app.models.models import Video
from app.schemas.schemas import VideoOut, PaginationMeta
from app.utils.ids import parse_uuid

router = APIRouter(prefix="/videos", tags=["视频"])


@router.get("")
async def list_videos(
    category: Optional[str] = Query(None),
    skip: int = 0, limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
):
    query = select(Video).options(selectinload(Video.artist))
    if category:
        query = query.where(Video.category == category)
    query = query.order_by(Video.created_at.desc())

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()
    videos = (await db.execute(query.offset(skip).limit(limit))).scalars().all()

    items = [VideoOut.model_validate(v).model_dump() for v in videos]
    return {"items": items, "meta": PaginationMeta(total=total, skip=skip, limit=limit, has_more=skip+limit<total)}


@router.get("/{video_id}")
async def get_video(video_id: str, db: AsyncSession = Depends(get_db)):
    video_uuid = parse_uuid(video_id)
    if not video_uuid:
        raise HTTPException(status_code=404, detail="视频不存在")

    result = await db.execute(
        select(Video)
        .where(Video.id == video_uuid)
        .options(selectinload(Video.artist))
    )
    video = result.scalar_one_or_none()
    if not video:
        raise HTTPException(status_code=404, detail="视频不存在")

    video.view_count = (video.view_count or 0) + 1
    await db.commit()
    return VideoOut.model_validate(video)

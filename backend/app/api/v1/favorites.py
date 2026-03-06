from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func, delete as sql_delete
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import UserFavorite, Song, Playlist, Sheet, Album, Video
from app.utils.ids import parse_uuid

router = APIRouter(prefix="/actions", tags=["用户互动"])

TARGET_MODELS = {
    "song": Song,
    "playlist": Playlist,
    "sheet": Sheet,
    "album": Album,
    "video": Video
}

@router.post("/like/{target_type}/{target_id}")
async def like_item(
    target_type: str,
    target_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """点赞 (Like)"""
    if target_type not in TARGET_MODELS:
        raise HTTPException(status_code=400, detail="不支持的目标类型")
    
    target_uuid = parse_uuid(target_id)
    if not target_uuid:
        raise HTTPException(status_code=404, detail="目标不存在")
        
    model = TARGET_MODELS[target_type]
    
    # Check if target exists
    item = await db.get(model, target_uuid)
    if not item:
        raise HTTPException(status_code=404, detail="目标不存在")

    # Check if already liked
    like_type = f"{target_type}_like"
    existing = await db.execute(
        select(UserFavorite).where(
            UserFavorite.user_id == user.id,
            UserFavorite.target_type == like_type,
            UserFavorite.target_id == target_uuid
        )
    )
    if existing.scalar_one_or_none():
        return {"message": "已点赞"}

    # Add like record
    fav = UserFavorite(
        user_id=user.id,
        target_type=like_type,
        target_id=target_uuid
    )
    db.add(fav)
    
    # Increment counter if model has like_count
    if hasattr(model, "like_count"):
        await db.execute(
            update(model)
            .where(model.id == target_uuid)
            .values(like_count=model.like_count + 1)
        )
    
    await db.commit()
    return {"message": "点赞成功"}


@router.delete("/like/{target_type}/{target_id}")
async def unlike_item(
    target_type: str,
    target_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """取消点赞"""
    if target_type not in TARGET_MODELS:
        raise HTTPException(status_code=400, detail="不支持的目标类型")

    target_uuid = parse_uuid(target_id)
    if not target_uuid:
        raise HTTPException(status_code=404, detail="目标不存在")

    like_type = f"{target_type}_like"
    
    result = await db.execute(
        sql_delete(UserFavorite).where(
            UserFavorite.user_id == user.id,
            UserFavorite.target_type == like_type,
            UserFavorite.target_id == target_uuid
        )
    )
    
    if result.rowcount > 0:
        model = TARGET_MODELS[target_type]
        if hasattr(model, "like_count"):
            # Decrement but keep >= 0
            stmt = (
                update(model)
                .where(model.id == target_uuid)
                .values(like_count=func.greatest(model.like_count - 1, 0))
            )
            await db.execute(stmt)
        await db.commit()
        
    return {"message": "取消点赞成功"}


@router.post("/favorite/{target_type}/{target_id}")
async def favorite_item(
    target_type: str,
    target_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """收藏 (Favorite)"""
    if target_type not in TARGET_MODELS:
        raise HTTPException(status_code=400, detail="不支持的目标类型")
    
    target_uuid = parse_uuid(target_id)
    if not target_uuid:
        raise HTTPException(status_code=404, detail="目标不存在")
        
    model = TARGET_MODELS[target_type]
    item = await db.get(model, target_uuid)
    if not item:
        raise HTTPException(status_code=404, detail="目标不存在")

    # Check if already favorited
    existing = await db.execute(
        select(UserFavorite).where(
            UserFavorite.user_id == user.id,
            UserFavorite.target_type == target_type,
            UserFavorite.target_id == target_uuid
        )
    )
    if existing.scalar_one_or_none():
        return {"message": "已收藏"}

    fav = UserFavorite(
        user_id=user.id,
        target_type=target_type,
        target_id=target_uuid
    )
    db.add(fav)
    await db.commit()
    return {"message": "收藏成功"}


@router.delete("/favorite/{target_type}/{target_id}")
async def unfavorite_item(
    target_type: str,
    target_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """取消收藏"""
    if target_type not in TARGET_MODELS:
        raise HTTPException(status_code=400, detail="不支持的目标类型")

    target_uuid = parse_uuid(target_id)
    
    await db.execute(
        sql_delete(UserFavorite).where(
            UserFavorite.user_id == user.id,
            UserFavorite.target_type == target_type,
            UserFavorite.target_id == target_uuid
        )
    )
    await db.commit()
    return {"message": "取消收藏成功"}

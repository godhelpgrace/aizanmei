from fastapi import APIRouter, Depends, Body, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from starlette.concurrency import run_in_threadpool
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import get_password_hash
from app.models.models import User, UserFavorite, PlayHistory, Song, Album, Artist, Playlist, Sheet
from app.schemas.schemas import UserOut, SongListItem

router = APIRouter(prefix="/users", tags=["用户"])


@router.get("/me", response_model=UserOut)
async def me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.patch("/me")
async def update_me(
    nickname: str = Body(None),
    avatar_url: str = Body(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if nickname is not None:
        current_user.nickname = nickname
    if avatar_url is not None:
        current_user.avatar_url = avatar_url
    await db.commit()
    return UserOut.model_validate(current_user)


@router.post("/me/change-password")
async def change_password(
    old_password: str = Body(...),
    new_password: str = Body(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from app.core.security import verify_password
    is_valid = await run_in_threadpool(verify_password, old_password, current_user.hashed_password)
    if not is_valid:
        raise HTTPException(status_code=400, detail="原密码不正确")
    current_user.hashed_password = await run_in_threadpool(get_password_hash, new_password)
    await db.commit()
    return {"message": "密码已更新"}


@router.get("/me/history")
async def play_history(
    skip: int = 0, limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.execute(
        select(PlayHistory).where(PlayHistory.user_id == current_user.id)
        .order_by(PlayHistory.played_at.desc())
        .options(selectinload(PlayHistory.song).selectinload(Song.artist))
        .offset(skip).limit(limit)
    )).scalars().all()
    return [SongListItem.model_validate(h.song).model_dump() for h in rows if h.song]


@router.get("/me/favorites")
async def favorites(
    fav_type: str = "song",
    skip: int = 0, limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.execute(
        select(UserFavorite).where(
            UserFavorite.user_id == current_user.id,
            UserFavorite.target_type == fav_type
        ).offset(skip).limit(limit)
    )).scalars().all()
    target_ids = [r.target_id for r in rows]

    if fav_type == "song":
        songs = (await db.execute(
            select(Song).where(Song.id.in_(target_ids))
            .options(selectinload(Song.artist), selectinload(Song.album))
        )).scalars().all()
        song_map = {s.id: s for s in songs}
        return [SongListItem.model_validate(song_map[tid]).model_dump() for tid in target_ids if tid in song_map]

    return []


@router.post("/me/favorites/{fav_type}/{target_id}")
async def add_favorite(
    fav_type: str, target_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    existing = (await db.execute(
        select(UserFavorite).where(
            UserFavorite.user_id == current_user.id,
            UserFavorite.target_type == fav_type,
            UserFavorite.target_id == target_id,
        )
    )).scalar_one_or_none()
    if not existing:
        db.add(UserFavorite(user_id=current_user.id, target_type=fav_type, target_id=target_id))
        await db.commit()
    return {"message": "已收藏"}


@router.delete("/me/favorites/{fav_type}/{target_id}")
async def remove_favorite(
    fav_type: str, target_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = (await db.execute(
        select(UserFavorite).where(
            UserFavorite.user_id == current_user.id,
            UserFavorite.target_type == fav_type,
            UserFavorite.target_id == target_id,
        )
    )).scalar_one_or_none()
    if row:
        await db.delete(row)
        await db.commit()
    return {"message": "已取消收藏"}


@router.get("/me/playlists")
async def my_playlists(
    skip: int = 0, limit: int = 30,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """当前用户创建的歌单"""
    rows = (await db.execute(
        select(Playlist)
        .where(Playlist.creator_id == current_user.id, Playlist.is_active == True)
        .order_by(Playlist.created_at.desc())
        .offset(skip).limit(limit)
    )).scalars().all()
    return [{
        "id": p.id,
        "title": p.title,
        "cover_url": p.cover_url,
        "description": p.description,
        "is_official": p.is_official,
        "status": p.status,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    } for p in rows]


@router.get("/me/sheets")
async def my_sheets(
    skip: int = 0, limit: int = 30,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """当前用户上传的歌谱"""
    rows = (await db.execute(
        select(Sheet)
        .where(Sheet.uploader_id == current_user.id)
        .options(selectinload(Sheet.song).selectinload(Song.artist))
        .order_by(Sheet.created_at.desc())
        .offset(skip).limit(limit)
    )).scalars().all()
    return [{
        "id": s.id,
        "title": s.title,
        "category": s.category,
        "status": s.status.value if hasattr(s.status, "value") else s.status,
        "song_id": s.song_id,
        "song_title": s.song.title if s.song else None,
        "view_count": s.view_count,
        "created_at": s.created_at.isoformat() if s.created_at else None,
    } for s in rows]

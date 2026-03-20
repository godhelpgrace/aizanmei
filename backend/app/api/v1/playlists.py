from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete as sql_delete, or_
from sqlalchemy.orm import selectinload
from typing import Optional
from app.core.database import get_db
from app.core.deps import get_current_user, get_current_user_optional
from app.models.models import Playlist, PlaylistSong, Song, PlaylistStatus
from app.schemas.schemas import PlaylistCreate, PlaylistOut, PlaylistDetail, SongListItem, PaginationMeta
from app.utils.ids import parse_uuid

router = APIRouter(prefix="/playlists", tags=["歌单"])


def _serialize_playlist(playlist: Playlist) -> dict:
    return {
        "id": playlist.id,
        "title": playlist.title,
        "cover_url": playlist.cover_url,
        "description": playlist.description,
        "is_official": playlist.is_official,
        "date_label": playlist.date_label,
        "recommend_weight": playlist.recommend_weight,
        "creator_id": playlist.creator_id,
        "play_count": playlist.play_count,
        "like_count": playlist.like_count,
        "status": playlist.status.value if hasattr(playlist.status, "value") else (playlist.status or "pending"),
        "audit_remark": playlist.audit_remark,
        "created_at": playlist.created_at,
    }


@router.get("/my")
async def list_my_playlists(
    skip: int = 0, limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """获取我的歌单 (包括未发布的)"""
    query = select(Playlist).where(Playlist.creator_id == user.id, Playlist.is_active == True)
    query = query.order_by(Playlist.created_at.desc())
    
    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()
    playlists = (await db.execute(query.offset(skip).limit(limit))).scalars().all()
    
    items = []
    for p in playlists:
        d = _serialize_playlist(p)
        song_count = (await db.execute(
            select(func.count()).where(PlaylistSong.playlist_id == p.id)
        )).scalar_one()
        d["song_count"] = song_count
        items.append(d)
        
    return {"items": items, "meta": PaginationMeta(total=total, skip=skip, limit=limit, has_more=skip+limit<total)}


@router.post("/{playlist_id}/submit")
async def submit_playlist(
    playlist_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """提交歌单审核"""
    playlist_uuid = parse_uuid(playlist_id)
    if not playlist_uuid:
        raise HTTPException(status_code=404, detail="歌单不存在")
        
    playlist = await db.get(Playlist, playlist_uuid)
    if not playlist:
        raise HTTPException(status_code=404, detail="歌单不存在")
        
    if playlist.creator_id != user.id:
        raise HTTPException(status_code=403, detail="无权操作")
        
    if playlist.status == "pending":
        return {"message": "已在审核中"}
    
    playlist.status = "pending"
    await db.commit()
    return {"message": "提交成功，请等待审核"}


@router.get("")
async def list_playlists(
    q: Optional[str] = Query(None),
    is_official: Optional[bool] = Query(None),
    sort: str = Query("recommended"),
    skip: int = 0, limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user_optional),
):
    # Only show active playlists
    query = select(Playlist).where(Playlist.is_active == True)
    
    if is_official is not None:
        query = query.where(Playlist.is_official == is_official)
    else:
        # Default: Show approved playlists OR playlists created by current user (even if pending)
        if user:
            query = query.where(
                or_(
                    Playlist.status == "approved",
                    Playlist.creator_id == user.id
                )
            )
        else:
            query = query.where(Playlist.status == "approved")

    if q:
        query = query.where(
            or_(
                Playlist.title.ilike(f"%{q}%"),
                Playlist.description.ilike(f"%{q}%"),
            )
        )

    if sort == "popular":
        query = query.order_by(Playlist.play_count.desc(), Playlist.created_at.desc())
    elif sort == "latest":
        query = query.order_by(Playlist.created_at.desc())
    else:
        query = query.order_by(Playlist.recommend_weight.desc(), Playlist.created_at.desc())

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()
    playlists = (await db.execute(query.offset(skip).limit(limit))).scalars().all()

    items = []
    for p in playlists:
        d = _serialize_playlist(p)
        song_count = (await db.execute(
            select(func.count()).where(PlaylistSong.playlist_id == p.id)
        )).scalar_one()
        d["song_count"] = song_count
        items.append(d)

    return {"items": items, "meta": PaginationMeta(total=total, skip=skip, limit=limit, has_more=skip+limit<total)}


@router.get("/{playlist_id}", response_model=PlaylistDetail)
async def get_playlist(playlist_id: str, db: AsyncSession = Depends(get_db)):
    playlist_uuid = parse_uuid(playlist_id)
    if not playlist_uuid:
        raise HTTPException(status_code=404, detail="歌单不存在")

    result = await db.execute(
        select(Playlist).where(Playlist.id == playlist_uuid, Playlist.is_active == True)
        .options(
            selectinload(Playlist.songs).selectinload(PlaylistSong.song).selectinload(Song.artist),
            selectinload(Playlist.songs).selectinload(PlaylistSong.song).selectinload(Song.album),
        )
    )
    playlist = result.scalar_one_or_none()
    if not playlist:
        raise HTTPException(status_code=404, detail="歌单不存在")

    data = _serialize_playlist(playlist)
    data["songs"] = []
    for ps in sorted(playlist.songs, key=lambda x: x.order_idx):
        s = ps.song
        if s and s.is_active:
            data["songs"].append({
                "id": s.id, "title": s.title,
                "artist_name": s.artist.name if s.artist else None,
                "artist_id": s.artist_id,
                "album_title": s.album.title if s.album else None,
                "album_cover_url": s.album.cover_url if s.album else None,
                "audio_url": s.audio_url, "duration": s.duration,
                "has_audio": s.has_audio, "play_count": s.play_count,
                "allow_download": s.allow_download,
                "has_sheet": s.has_sheet, "has_lrc": s.has_lrc,
                "has_lyrics_text": s.has_lyrics_text,
                "language": s.language, "tags": s.tags or [],
                "created_at": s.created_at,
            })
    data["song_count"] = len(data["songs"])
    return data


@router.post("", response_model=PlaylistOut)
async def create_playlist(
    data: PlaylistCreate,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    playlist_data = data.model_dump(exclude={"songs"})
    status_value = playlist_data.get("status")
    if status_value:
        try:
            playlist_data["status"] = PlaylistStatus(status_value)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="无效的歌单状态") from exc
    else:
        playlist_data["status"] = PlaylistStatus.pending

    playlist = Playlist(
        **playlist_data,
        creator_id=user.id,
    )
    db.add(playlist)
    await db.commit()
    await db.refresh(playlist)

    if data.songs:
        for i, song_id in enumerate(data.songs):
            song_uuid = parse_uuid(song_id)
            if song_uuid:
                ps = PlaylistSong(
                    playlist_id=playlist.id,
                    song_id=song_uuid,
                    order_idx=i + 1
                )
                db.add(ps)
        await db.commit()
        # Refresh to get song count if needed, but PlaylistOut doesn't include songs list usually unless Detail
        # but song_count property might need update if it was computed column? 
        # Actually song_count in PlaylistOut is often computed manually in list endpoint.
        # But here we return PlaylistOut. 
        # The frontend will probably refetch the list anyway.
    
    return PlaylistOut.model_validate(_serialize_playlist(playlist))


@router.post("/{playlist_id}/songs/{song_id}")
async def add_song_to_playlist(
    playlist_id: str, song_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    playlist_uuid = parse_uuid(playlist_id)
    song_uuid = parse_uuid(song_id)
    if not playlist_uuid or not song_uuid:
        raise HTTPException(status_code=404, detail="歌单或歌曲不存在")

    playlist = (await db.execute(select(Playlist).where(Playlist.id == playlist_uuid))).scalar_one_or_none()
    if not playlist:
        raise HTTPException(status_code=404, detail="歌单不存在")
    if playlist.creator_id != user.id and user.role not in ("editor", "admin"):
        raise HTTPException(status_code=403, detail="无权限")

    # 检查是否已有
    existing = (await db.execute(
        select(PlaylistSong).where(PlaylistSong.playlist_id == playlist_uuid, PlaylistSong.song_id == song_uuid)
    )).scalar_one_or_none()
    if existing:
        return {"message": "已在歌单中"}

    max_order = (await db.execute(
        select(func.max(PlaylistSong.order_idx)).where(PlaylistSong.playlist_id == playlist_uuid)
    )).scalar_one() or 0

    ps = PlaylistSong(playlist_id=playlist_uuid, song_id=song_uuid, order_idx=max_order + 1)
    db.add(ps)
    await db.commit()
    return {"message": "已添加"}


@router.delete("/{playlist_id}/songs/{song_id}")
async def remove_song_from_playlist(
    playlist_id: str, song_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    playlist_uuid = parse_uuid(playlist_id)
    song_uuid = parse_uuid(song_id)
    if not playlist_uuid or not song_uuid:
        raise HTTPException(status_code=404, detail="歌单或歌曲不存在")

    await db.execute(
        sql_delete(PlaylistSong).where(
            PlaylistSong.playlist_id == playlist_uuid,
            PlaylistSong.song_id == song_uuid,
        )
    )
    await db.commit()
    return {"message": "已移除"}

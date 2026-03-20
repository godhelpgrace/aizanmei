from fastapi import APIRouter, Depends, HTTPException, Body, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text, delete
from sqlalchemy.orm import selectinload
from typing import Optional, List
from datetime import datetime, timedelta

from app.core.database import get_db
from app.core.deps import require_admin, require_editor
from app.models.models import (
    User, Song, Album, Artist, Sheet, SheetStatus, Video,
    Playlist, PlayHistory, OperationLog, Feedback, UserRole
)
from app.schemas.schemas import UserOut, SongOut, AlbumOut, ArtistOut, SheetOut, AdminStats, AlbumUpdate, SongUpdate

from app.storage.minio_client import delete_file, delete_file_async
from urllib.parse import urlparse
import logging

logger = logging.getLogger(__name__)

async def _delete_s3_file(url: str):
    if not url:
        return
    try:
        parsed = urlparse(url)
        path_parts = parsed.path.lstrip("/").split("/", 1)
        if len(path_parts) == 2:
            bucket, object_name = path_parts
            await delete_file_async(bucket, object_name)
    except Exception as e:
        logger.error(f"Failed to delete file {url}: {e}")

router = APIRouter(prefix="/admin", tags=["管理员"])


async def _log(db: AsyncSession, admin: User, action: str, target_type: str, target_id: Optional[str], detail: str = ""):
    db.add(OperationLog(
        operator_id=admin.id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        detail=detail,
    ))
    await db.commit()


# ─── 统计概览 ──────────────────────────────────────────────────────────────────
@router.get("/stats", response_model=AdminStats)
async def admin_stats(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    total_users = (await db.execute(select(func.count(User.id)))).scalar_one()
    total_songs = (await db.execute(select(func.count(Song.id)))).scalar_one()
    total_albums = (await db.execute(select(func.count(Album.id)))).scalar_one()
    total_artists = (await db.execute(select(func.count(Artist.id)))).scalar_one()
    pending_sheets = (await db.execute(
        select(func.count(Sheet.id)).where(Sheet.status == SheetStatus.pending)
    )).scalar_one()
    today = datetime.utcnow().date()
    new_users_today = (await db.execute(
        select(func.count(User.id)).where(func.date(User.created_at) == today)
    )).scalar_one()
    plays_today = (await db.execute(
        select(func.count(PlayHistory.id)).where(func.date(PlayHistory.played_at) == today)
    )).scalar_one()
    return AdminStats(
        total_users=total_users,
        total_songs=total_songs,
        total_albums=total_albums,
        total_artists=total_artists,
        total_playlists=0,
        pending_sheets=pending_sheets,
        today_play_count=plays_today,
        week_play_count=0,
        storage_used_mb=0.0,
    )


# ─── 用户管理 ──────────────────────────────────────────────────────────────────
@router.get("/users")
async def admin_list_users(
    q: Optional[str] = None,
    role: Optional[str] = None,
    skip: int = 0, limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = select(User)
    if q:
        query = query.where(User.email.ilike(f"%{q}%") | User.nickname.ilike(f"%{q}%"))
    if role:
        query = query.where(User.role == role)
    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()
    users = (await db.execute(query.offset(skip).limit(limit))).scalars().all()
    return {"total": total, "items": [UserOut.model_validate(u).model_dump() for u in users]}


@router.patch("/users/{user_id}/role")
async def admin_set_role(
    user_id: str,
    role: str = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(404, "用户不存在")
    user.role = role
    await _log(db, admin, "set_role", "user", user_id, f"新角色: {role}")
    return UserOut.model_validate(user)


@router.delete("/users/{user_id}")
async def admin_delete_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(404, "用户不存在")
    await db.delete(user)
    await _log(db, admin, "delete_user", "user", user_id)
    return {"message": "已删除"}


# ─── 歌谱审核 ──────────────────────────────────────────────────────────────────
@router.get("/sheets/pending")
async def admin_pending_sheets(
    skip: int = 0, limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_editor),
):
    sheets = (await db.execute(
        select(Sheet).where(Sheet.status == SheetStatus.pending)
        .offset(skip).limit(limit)
    )).scalars().all()
    
    items = []
    for s in sheets:
        item = SheetOut.model_validate(s).model_dump()
        if s.file_urls and len(s.file_urls) > 0:
            item["file_url"] = s.file_urls[0].get("url")
        items.append(item)
    return items


@router.post("/sheets/{sheet_id}/approve")
async def admin_approve_sheet(
    sheet_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    sheet = (await db.execute(select(Sheet).where(Sheet.id == sheet_id))).scalar_one_or_none()
    if not sheet:
        raise HTTPException(404, "歌谱不存在")
    sheet.status = SheetStatus.approved
    await _log(db, admin, "approve_sheet", "sheet", sheet_id)
    return {"message": "已通过"}


@router.post("/sheets/{sheet_id}/reject")
async def admin_reject_sheet(
    sheet_id: str,
    reason: str = Body("", embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    sheet = (await db.execute(select(Sheet).where(Sheet.id == sheet_id))).scalar_one_or_none()
    if not sheet:
        raise HTTPException(404, "歌谱不存在")
    sheet.status = SheetStatus.rejected
    await _log(db, admin, "reject_sheet", "sheet", sheet_id, reason)
    return {"message": "已拒绝"}


# ─── 歌曲管理 ──────────────────────────────────────────────────────────────────
@router.get("/songs")
async def admin_list_songs(
    q: Optional[str] = None,
    skip: int = 0, limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_editor),
):
    query = select(Song).options(selectinload(Song.artist), selectinload(Song.album))
    if q:
        query = query.where(Song.title.ilike(f"%{q}%"))
    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()
    songs = (await db.execute(query.order_by(Song.created_at.desc()).offset(skip).limit(limit))).scalars().all()
    
    items = []
    for s in songs:
        item = SongOut.model_validate(s).model_dump()
        item["artist_name"] = s.artist.name if s.artist else None
        item["album_title"] = s.album.title if s.album else None
        items.append(item)
        
    return {"total": total, "items": items}


@router.delete("/songs/batch")
async def admin_batch_delete_songs(
    song_ids: List[str] = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """批量删除歌曲（级联删除歌谱）"""
    # 1. 删除关联的 Sheets
    await db.execute(
        delete(Sheet).where(Sheet.song_id.in_(song_ids))
    )
    
    # 2. 删除 Songs
    await db.execute(
        delete(Song).where(Song.id.in_(song_ids))
    )
    
    await db.commit()
    await _log(db, admin, "batch_delete", "song", None, f"deleted {len(song_ids)} songs")
    return {"message": f"已删除 {len(song_ids)} 首歌曲"}


@router.delete("/sheets/batch")
async def admin_batch_delete_sheets(
    sheet_ids: List[str] = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """批量删除歌谱"""
    await db.execute(
        delete(Sheet).where(Sheet.id.in_(sheet_ids))
    )
    await db.commit()
    await _log(db, admin, "batch_delete", "sheet", None, f"deleted {len(sheet_ids)} sheets")
    return {"message": f"已删除 {len(sheet_ids)} 张歌谱"}


@router.post("/sheets/{sheet_id}/associate")
async def admin_associate_sheet(
    sheet_id: str,
    song_id: str = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """关联歌谱到歌曲"""
    sheet = (await db.execute(select(Sheet).where(Sheet.id == sheet_id))).scalar_one_or_none()
    if not sheet:
        raise HTTPException(404, "歌谱不存在")
    
    song = (await db.execute(select(Song).where(Song.id == song_id))).scalar_one_or_none()
    if not song:
        raise HTTPException(404, "歌曲不存在")
        
    sheet.song_id = song.id
    song.has_sheet = True
    await db.commit()
    await _log(db, admin, "associate_sheet", "sheet", sheet_id, f"to song {song_id}")
    return {"message": "已关联"}


@router.patch("/songs/{song_id}/lyrics")
async def admin_update_lyrics(
    song_id: str,
    lyrics_lrc: Optional[str] = Body(None),
    lyrics_text: Optional[str] = Body(None),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """更新歌曲的歌词"""
    song = (await db.execute(select(Song).where(Song.id == song_id))).scalar_one_or_none()
    if not song:
        raise HTTPException(404, "歌曲不存在")
    
    if lyrics_lrc is not None:
        song.lyrics_lrc = lyrics_lrc
        song.has_lrc = bool(lyrics_lrc)
        
    if lyrics_text is not None:
        song.lyrics_text = lyrics_text
        song.has_lyrics_text = bool(lyrics_text)
        
    await db.commit()
    await _log(db, admin, "update_lyrics", "song", song_id)
    return {"message": "歌词已更新"}


@router.get("/songs/{song_id}/details")
async def admin_get_song_details(
    song_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_editor),
):
    """获取歌曲详情（包含所有关联歌谱，不分状态）"""
    song = (await db.execute(
        select(Song)
        .where(Song.id == song_id)
        .options(selectinload(Song.artist), selectinload(Song.album), selectinload(Song.sheets))
    )).scalar_one_or_none()
    
    if not song:
        raise HTTPException(404, "歌曲不存在")
        
    data = SongOut.model_validate(song).model_dump()
    data["lyrics_lrc"] = song.lyrics_lrc
    data["lyrics_text"] = song.lyrics_text
    data["sheets"] = [SheetOut.model_validate(s).model_dump(exclude={"song"}) for s in song.sheets]
    return data


@router.patch("/songs/{song_id}")
async def admin_update_song(
    song_id: str,
    song_in: SongUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    song = (await db.execute(select(Song).where(Song.id == song_id))).scalar_one_or_none()
    if not song:
        raise HTTPException(404, "歌曲不存在")

    update_data = song_in.model_dump(exclude_unset=True)
    if "tags" in update_data and update_data["tags"] is not None:
        update_data["tags"] = [tag.strip() for tag in update_data["tags"] if tag and tag.strip()]

    for field, value in update_data.items():
        setattr(song, field, value)

    await db.commit()
    await _log(db, admin, "update_song", "song", song_id)
    return SongOut.model_validate(song)


@router.patch("/albums/{album_id}")
async def admin_update_album(
    album_id: str,
    album_in: AlbumUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """更新专辑信息"""
    album = (await db.execute(select(Album).where(Album.id == album_id))).scalar_one_or_none()
    if not album:
        raise HTTPException(404, "专辑不存在")

    update_data = album_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(album, field, value)

    await db.commit()
    await _log(db, admin, "update_album", "album", album_id)
    return AlbumOut.model_validate(album)


@router.delete("/albums/batch")
async def admin_batch_delete_albums(
    album_ids: List[str] = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """批量删除专辑（级联删除歌曲、歌谱、歌词文件）"""
    # 1. 查找所有涉及的专辑
    albums = (await db.execute(
        select(Album).where(Album.id.in_(album_ids))
    )).scalars().all()
    
    if not albums:
        return {"message": "未找到指定专辑"}

    deleted_count = 0
    for album in albums:
        # 1.1 获取该专辑下所有歌曲
        songs = (await db.execute(
            select(Song).where(Song.album_id == album.id)
            .options(selectinload(Song.sheets))
        )).scalars().all()

        for song in songs:
            # 1.1.1 删除歌谱文件 & 记录
            for sheet in song.sheets:
                if sheet.file_urls:
                    for file_info in sheet.file_urls:
                        if url := file_info.get("url"):
                            await _delete_s3_file(url)
                await db.delete(sheet)
            
            # 1.1.2 删除歌曲音频 & 歌词文件
            if song.audio_url:
                await _delete_s3_file(song.audio_url)
            
            # 1.1.3 删除歌曲记录
            await db.delete(song)

        # 1.2 删除专辑封面
        if album.cover_url:
            await _delete_s3_file(album.cover_url)

        # 1.3 删除专辑记录
        await db.delete(album)
        deleted_count += 1
    
    await db.commit()
    await _log(db, admin, "batch_delete", "album", None, f"deleted {deleted_count} albums")
    return {"message": f"已删除 {deleted_count} 张专辑"}


@router.delete("/videos/batch")
async def admin_batch_delete_videos(
    video_ids: List[str] = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """批量删除视频"""
    videos = (await db.execute(
        select(Video).where(Video.id.in_(video_ids))
    )).scalars().all()
    
    if not videos:
        return {"message": "未找到指定视频"}

    for video in videos:
        # 删除视频文件（如果是托管的）
        if video.video_url:
            await _delete_s3_file(video.video_url)
        # 删除封面
        if video.thumbnail_url:
            await _delete_s3_file(video.thumbnail_url)
        
        await db.delete(video)
        
    await db.commit()
    await _log(db, admin, "batch_delete", "video", None, f"deleted {len(videos)} videos")
    return {"message": f"已删除 {len(videos)} 个视频"}


@router.delete("/playlists/batch")
async def admin_batch_delete_playlists(
    playlist_ids: List[str] = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """批量删除歌单"""
    playlists = (await db.execute(
        select(Playlist).where(Playlist.id.in_(playlist_ids))
    )).scalars().all()
    
    if not playlists:
        return {"message": "未找到指定歌单"}

    for pl in playlists:
        if pl.cover_url:
            await _delete_s3_file(pl.cover_url)
        await db.delete(pl)
        
    await db.commit()
    await _log(db, admin, "batch_delete", "playlist", None, f"deleted {len(playlists)} playlists")
    return {"message": f"已删除 {len(playlists)} 个歌单"}


@router.delete("/songs/{song_id}")
async def admin_delete_song(
    song_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    song = (await db.execute(select(Song).where(Song.id == song_id))).scalar_one_or_none()
    if not song:
        raise HTTPException(404, "歌曲不存在")
        
    # Cascade delete sheets
    # First delete sheet files if any
    sheets = (await db.execute(select(Sheet).where(Sheet.song_id == song_id))).scalars().all()
    for sheet in sheets:
        if sheet.file_urls:
            for file_info in sheet.file_urls:
                if url := file_info.get("url"):
                    await _delete_s3_file(url)
        await db.delete(sheet)
    
    # Delete song files
    if song.audio_url:
        await _delete_s3_file(song.audio_url)
    
    await db.delete(song)
    await db.commit()
    await _log(db, admin, "delete_song", "song", song_id)
    return {"message": "已删除"}


@router.delete("/albums/{album_id}")
async def admin_delete_album(
    album_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """删除专辑（级联删除歌曲、歌谱、歌词文件）"""
    album = (await db.execute(select(Album).where(Album.id == album_id))).scalar_one_or_none()
    if not album:
        raise HTTPException(404, "专辑不存在")

    # 1. 获取该专辑下所有歌曲
    songs = (await db.execute(
        select(Song).where(Song.album_id == album_id)
        .options(selectinload(Song.sheets))
    )).scalars().all()

    for song in songs:
        # 1.1 删除歌谱文件 & 记录
        for sheet in song.sheets:
            if sheet.file_urls:
                for file_info in sheet.file_urls:
                    if url := file_info.get("url"):
                        await _delete_s3_file(url)
            await db.delete(sheet)
        
        # 1.2 删除歌曲音频 & 歌词文件 (如果有 URL 记录在某些字段，目前 Song 模型有 audio_url)
        if song.audio_url:
            await _delete_s3_file(song.audio_url)
        
        # 1.3 删除歌曲记录
        await db.delete(song)

    # 2. 删除专辑封面
    if album.cover_url:
        await _delete_s3_file(album.cover_url)

    # 3. 删除专辑记录
    await db.delete(album)
    
    await db.commit()
    await _log(db, admin, "delete_album", "album", album_id, f"deleted album and {len(songs)} songs")
    return {"message": f"已删除专辑及 {len(songs)} 首歌曲"}


# ─── 歌手管理 ──────────────────────────────────────────────────────────────────
@router.get("/artists")
async def admin_list_artists(
    q: Optional[str] = None,
    skip: int = 0, limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_editor),
):
    query = select(Artist)
    if q:
        query = query.where(Artist.name.ilike(f"%{q}%"))
    
    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one()
    artists = (await db.execute(query.order_by(Artist.created_at.desc()).offset(skip).limit(limit))).scalars().all()
    
    items = []
    for a in artists:
        item = ArtistOut.model_validate(a).model_dump()
        items.append(item)
        
    return {"total": total, "items": items}


@router.get("/artists/{artist_id}")
async def admin_get_artist(
    artist_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_editor),
):
    artist = (await db.execute(select(Artist).where(Artist.id == artist_id))).scalar_one_or_none()
    if not artist:
        raise HTTPException(404, "歌手不存在")
    return ArtistOut.model_validate(artist)


@router.patch("/artists/{artist_id}")
async def admin_update_artist(
    artist_id: str,
    name: Optional[str] = Body(None),
    region: Optional[str] = Body(None),
    gender: Optional[str] = Body(None),
    bio: Optional[str] = Body(None),
    recommend_weight: Optional[int] = Body(None),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    artist = (await db.execute(select(Artist).where(Artist.id == artist_id))).scalar_one_or_none()
    if not artist:
        raise HTTPException(404, "歌手不存在")
    
    if name is not None:
        artist.name = name
    if region is not None:
        artist.region = region
    if gender is not None:
        artist.gender = gender
    if bio is not None:
        artist.bio = bio
    if recommend_weight is not None:
        artist.recommend_weight = recommend_weight
        
    await db.commit()
    await _log(db, admin, "update_artist", "artist", artist_id)
    return {"message": "歌手信息已更新"}


@router.delete("/artists/batch")
async def admin_batch_delete_artists(
    artist_ids: List[str] = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """批量删除歌手（级联删除专辑、歌曲）"""
    # 1. 查找所有涉及的歌手
    artists = (await db.execute(
        select(Artist).where(Artist.id.in_(artist_ids))
    )).scalars().all()
    
    if not artists:
        return {"message": "未找到指定歌手"}

    deleted_count = 0
    for artist in artists:
        # 1.1 删除该歌手的所有专辑 (调用删除专辑的逻辑，这里简化直接删)
        # 先找专辑
        albums = (await db.execute(
            select(Album).where(Album.artist_id == artist.id)
        )).scalars().all()
        
        for album in albums:
            # 删除专辑下的歌
            album_songs = (await db.execute(
                select(Song).where(Song.album_id == album.id)
                .options(selectinload(Song.sheets))
            )).scalars().all()
            
            for song in album_songs:
                # 删歌谱
                for sheet in song.sheets:
                    if sheet.file_urls:
                        for file_info in sheet.file_urls:
                            if url := file_info.get("url"):
                                await _delete_s3_file(url)
                    await db.delete(sheet)
                # 删音频
                if song.audio_url:
                    await _delete_s3_file(song.audio_url)
                await db.delete(song)
            
            # 删专辑封面
            if album.cover_url:
                await _delete_s3_file(album.cover_url)
            await db.delete(album)
            
        # 1.2 删除该歌手的单曲 (没有专辑的)
        singles = (await db.execute(
            select(Song).where(Song.artist_id == artist.id)
            .options(selectinload(Song.sheets))
        )).scalars().all()
        
        for song in singles:
            # 删歌谱
            for sheet in song.sheets:
                if sheet.file_urls:
                    for file_info in sheet.file_urls:
                        if url := file_info.get("url"):
                            await _delete_s3_file(url)
                await db.delete(sheet)
            # 删音频
            if song.audio_url:
                await _delete_s3_file(song.audio_url)
            await db.delete(song)
            
        # 1.3 删除歌手封面/头像
        if artist.avatar_url:
            await _delete_s3_file(artist.avatar_url)
        if artist.cover_url:
            await _delete_s3_file(artist.cover_url)
            
        # 1.4 删除歌手记录
        await db.delete(artist)
        deleted_count += 1
    
    await db.commit()
    await _log(db, admin, "batch_delete", "artist", "", f"deleted {deleted_count} artists")
    return {"message": f"已删除 {deleted_count} 位歌手"}


@router.delete("/artists/{artist_id}")
async def admin_delete_artist(
    artist_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    """删除歌手（级联删除专辑、歌曲）"""
    # 复用批量删除逻辑
    return await admin_batch_delete_artists([artist_id], db, admin)


@router.delete("/videos/{video_id}")
async def admin_delete_video(
    video_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    video = (await db.execute(select(Video).where(Video.id == video_id))).scalar_one_or_none()
    if not video:
        raise HTTPException(404, "视频不存在")

    if video.video_url:
        await _delete_s3_file(video.video_url)
    if video.thumbnail_url:
        await _delete_s3_file(video.thumbnail_url)
    
    await db.delete(video)
    await db.commit()
    await _log(db, admin, "delete_video", "video", video_id)
    return {"message": "已删除"}


@router.delete("/playlists/{playlist_id}")
async def admin_delete_playlist(
    playlist_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_editor),
):
    playlist = (await db.execute(select(Playlist).where(Playlist.id == playlist_id))).scalar_one_or_none()
    if not playlist:
        raise HTTPException(404, "歌单不存在")

    if playlist.cover_url:
        await _delete_s3_file(playlist.cover_url)
    
    await db.delete(playlist)
    await db.commit()
    await _log(db, admin, "delete_playlist", "playlist", playlist_id)
    return {"message": "已删除"}


# ─── 操作日志 ──────────────────────────────────────────────────────────────────
@router.get("/logs")
async def admin_logs(
    skip: int = 0, limit: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    rows = (await db.execute(
        select(OperationLog).order_by(OperationLog.created_at.desc())
        .offset(skip).limit(limit)
    )).scalars().all()
    return [{"id": r.id, "action": r.action, "target_type": r.target_type,
             "target_id": r.target_id, "detail": r.detail,
             "created_at": r.created_at} for r in rows]


# ─── 反馈管理 ──────────────────────────────────────────────────────────────────
@router.get("/feedbacks")
async def admin_feedbacks(
    skip: int = 0, limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    rows = (await db.execute(
        select(Feedback).order_by(Feedback.created_at.desc()).offset(skip).limit(limit)
    )).scalars().all()
    return rows


@router.delete("/feedbacks/{fb_id}")
async def admin_delete_feedback(
    fb_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    row = (await db.execute(select(Feedback).where(Feedback.id == fb_id))).scalar_one_or_none()
    if row:
        await db.delete(row)
        await db.commit()
    return {"message": "已删除"}

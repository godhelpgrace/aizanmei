"""歌曲路由"""

from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks, Body
from fastapi.responses import StreamingResponse, RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, text, cast, String
from sqlalchemy.orm import selectinload
from typing import Optional
from app.core.database import get_db
from app.core.deps import get_current_user_optional, get_current_user
from app.core.redis_client import cache_get, cache_set, cache_incr
from app.models.models import (
    Song,
    Artist,
    Album,
    PlayHistory,
    UserFavorite,
    Sheet,
    SheetStatus,
    Playlist,
    PlaylistSong,
    Video,
)
from app.schemas.schemas import SongOut, SongListItem, SongListResponse, PaginationMeta
import aiohttp

from app.utils.lyrics import parse_txt_lyrics
from app.utils.ids import parse_uuid

router = APIRouter(prefix="/songs", tags=["歌曲"])


def _build_song_list_item(song: Song) -> dict:
    audio_url = song.audio_url
    if audio_url and "minio:9000" in audio_url:
        audio_url = audio_url.replace("minio:9000", "localhost:9000")

    return {
        "id": song.id,
        "title": song.title,
        "artist_name": song.artist.name if song.artist else None,
        "artist_id": song.artist_id,
        "album_title": song.album.title if song.album else None,
        "album_id": song.album_id,
        "album_cover_url": song.album.cover_url if song.album else None,
        "audio_url": audio_url,
        "duration": song.duration,
        "play_count": song.play_count,
        "has_audio": song.has_audio,
        "has_sheet": song.has_sheet,
        "has_lrc": song.has_lrc,
        "has_lyrics_text": song.has_lyrics_text,
        "allow_download": song.allow_download,
        "language": song.language,
        "tags": song.tags or [],
        "created_at": song.created_at,
    }


@router.get("", response_model=SongListResponse)
async def list_songs(
    q: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    letter: Optional[str] = Query(None),
    genre: Optional[str] = Query(None),
    style: Optional[str] = Query(None),
    rhythm: Optional[str] = Query(None),
    sort: str = Query("latest"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user_optional),
):
    query = (
        select(Song)
        .where(Song.is_active == True)
        .options(selectinload(Song.artist), selectinload(Song.album))
    )

    if q:
        query = query.where(
            or_(Song.title.ilike(f"%{q}%"), Song.vocalist.ilike(f"%{q}%"))
        )
    if language:
        query = query.where(Song.language == language)
    if genre:
        query = query.where(cast(Song.tags, String).ilike(f"%{genre}%"))
    if style:
        query = query.where(cast(Song.tags, String).ilike(f"%{style}%"))
    if rhythm:
        query = query.where(cast(Song.tags, String).ilike(f"%{rhythm}%"))
    if letter:
        query = query.join(Artist, Song.artist_id == Artist.id).where(
            Artist.name_initial == letter.upper()
        )

    # 排序
    if sort in ("hottest", "popular"):
        query = query.order_by(Song.play_count.desc())
    elif sort == "alpha":
        query = query.order_by(Song.title)
    elif sort in ("latest", "newest"):
        query = query.order_by(Song.created_at.desc())
    else:
        query = query.order_by(Song.created_at.desc())

    # 总数
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar_one()

    songs = (await db.execute(query.offset(skip).limit(limit))).scalars().all()
    
    # 填充用户交互状态
    items = []
    liked_ids = set()
    favorited_ids = set()

    if user and songs:
        song_ids = [s.id for s in songs]
        
        # Check likes (target_type='song_like')
        liked_res = await db.execute(
            select(UserFavorite.target_id).where(
                UserFavorite.user_id == user.id,
                UserFavorite.target_type == "song_like",
                UserFavorite.target_id.in_(song_ids)
            )
        )
        liked_ids = set(str(uid) for uid in liked_res.scalars().all())

        # Check favorites (target_type='song')
        fav_res = await db.execute(
            select(UserFavorite.target_id).where(
                UserFavorite.user_id == user.id,
                UserFavorite.target_type == "song",
                UserFavorite.target_id.in_(song_ids)
            )
        )
        favorited_ids = set(str(uid) for uid in fav_res.scalars().all())

    for s in songs:
        item = _build_song_list_item(s)
        item["is_liked"] = str(s.id) in liked_ids
        item["is_favorited"] = str(s.id) in favorited_ids
        items.append(SongListItem(**item))

    return SongListResponse(
        items=items,
        meta=PaginationMeta(
            total=total, skip=skip, limit=limit, has_more=skip + limit < total
        ),
    )


@router.get("/{song_id}")
async def get_song(song_id: str, db: AsyncSession = Depends(get_db)):
    song_uuid = parse_uuid(song_id)
    if not song_uuid:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    cache_key = f"song:{song_uuid}"
    cached = await cache_get(cache_key)
    if cached:
        return cached

    result = await db.execute(
        select(Song)
        .where(Song.id == song_uuid, Song.is_active == True)
        .options(
            selectinload(Song.artist),
            selectinload(Song.album),
            selectinload(Song.sheets),
        )
    )
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    data = SongOut.model_validate(song).model_dump()
    
    if data.get("audio_url") and "minio:9000" in data["audio_url"]:
        data["audio_url"] = data["audio_url"].replace("minio:9000", "localhost:9000")
    data["download_allowed"] = bool(data.get("allow_download"))
    data["cover_url"] = song.album.cover_url if song.album else None

    # Add approved sheets to response
    approved_sheets = [s for s in song.sheets if s.status.value == "approved"]
    if approved_sheets:
        data["sheets"] = []
        for sheet in approved_sheets:
            sheet_data = {
                "id": sheet.id,
                "title": sheet.title,
                "category": sheet.category,
                "view_count": sheet.view_count,
                "page_count": len(sheet.file_urls) if sheet.file_urls else 0,
            }
            if sheet.file_urls and len(sheet.file_urls) > 0:
                sheet_data["thumbnail_url"] = sheet.file_urls[0].get("url")
            data["sheets"].append(sheet_data)

    video_query = await db.execute(
        select(Video)
        .where(
            Video.is_active == True,
            or_(
                Video.artist_id == song.artist_id,
                Video.title.ilike(f"%{song.title}%"),
            )
        )
        .order_by(Video.recommend_weight.desc(), Video.view_count.desc(), Video.created_at.desc())
        .limit(8)
        .options(selectinload(Video.artist))
    )
    related_videos = video_query.scalars().all()
    data["videos"] = [
        {
            "id": video.id,
            "title": video.title,
            "category": video.category,
            "thumbnail_url": video.thumbnail_url,
            "video_url": video.video_url,
            "embed_url": video.embed_url,
            "view_count": video.view_count,
            "artist": {
                "id": video.artist.id,
                "name": video.artist.name,
                "song_count": 0,
                "created_at": video.artist.created_at,
            } if video.artist else None,
        }
        for video in related_videos
    ]

    playlist_rows = (
        await db.execute(
            select(Playlist)
            .join(PlaylistSong, PlaylistSong.playlist_id == Playlist.id)
            .where(
                PlaylistSong.song_id == song.id,
                Playlist.is_active == True,
            )
            .order_by(Playlist.recommend_weight.desc(), Playlist.created_at.desc())
            .limit(6)
        )
    ).scalars().all()
    data["related_playlists"] = [
        {
            "id": playlist.id,
            "title": playlist.title,
            "cover_url": playlist.cover_url,
            "song_count": 0,
            "play_count": playlist.play_count,
            "like_count": playlist.like_count,
            "is_official": playlist.is_official,
            "status": playlist.status.value if playlist.status else "approved",
        }
        for playlist in playlist_rows
    ]

    data["related_sheets"] = data.get("sheets", [])[:6]
    data["related_videos"] = data["videos"][:6]

    await cache_set(cache_key, data, ttl=300)
    return data


@router.get("/{song_id}/presentation")
async def get_presentation_data(song_id: str, db: AsyncSession = Depends(get_db)):
    """返回演示模式所需数据（结构化歌词 + 背景配置等）"""
    song_uuid = parse_uuid(song_id)
    if not song_uuid:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    result = await db.execute(
        select(Song)
        .where(Song.id == song_uuid)
        .options(selectinload(Song.artist))
    )
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    text = song.lyrics_text or ""
    # 使用工具函数解析
    slides = parse_txt_lyrics(text, song.title)
    
    audio_url = song.audio_url
    if audio_url and "minio:9000" in audio_url:
        audio_url = audio_url.replace("minio:9000", "localhost:9000")

    return {
        "title": song.title,
        "artist": song.artist.name if song.artist else "",
        "slides": slides,
        "lrc": song.lyrics_lrc,
        "audio_url": audio_url,
    }


@router.get("/{song_id}/stream")
async def stream_song(song_id: str, db: AsyncSession = Depends(get_db)):
    """重定向到音频文件 URL"""
    song_uuid = parse_uuid(song_id)
    if not song_uuid:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    # Only select audio_url to be faster
    result = await db.execute(select(Song.audio_url).where(Song.id == song_uuid))
    audio_url = result.scalar_one_or_none()
    
    if not audio_url:
        raise HTTPException(status_code=404, detail="音频文件不存在")
        
    # Replace internal hostname with localhost for client access
    # This ensures that URLs generated inside Docker (minio:9000) work on the host
    if "minio:9000" in audio_url:
        audio_url = audio_url.replace("minio:9000", "localhost:9000")

    return RedirectResponse(url=audio_url)


@router.post("/{song_id}/play")
async def record_play(
    song_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user_optional),
):
    """记录播放（Redis 原子计数 + 异步写 DB）"""
    song_uuid = parse_uuid(song_id)
    if not song_uuid:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    await cache_incr(f"song:play:{song_uuid}")

    if user:
        background_tasks.add_task(_save_play_history, song_uuid, user.id)

    return {"ok": True}


async def _save_play_history(song_id: str, user_id: str):
    from app.core.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        record = PlayHistory(song_id=song_id, user_id=user_id)
        db.add(record)
        await db.commit()


@router.get("/{song_id}/download")
async def download_song(
    song_id: str,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """歌曲下载（需登录 + 歌曲允许下载）"""
    song_uuid = parse_uuid(song_id)
    if not song_uuid:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    result = await db.execute(select(Song).where(Song.id == song_uuid))
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")
    if not song.allow_download:
        raise HTTPException(status_code=403, detail="该歌曲不允许下载")
    if not song.audio_url:
        raise HTTPException(status_code=404, detail="音频文件不存在")
    return {"download_url": song.audio_url}


@router.get("/{song_id}/stream")
async def stream_song(song_id: str, db: AsyncSession = Depends(get_db)):
    """音频流媒体代理（支持 Range），前端 <audio> 可直接拖拽进度"""
    song_uuid = parse_uuid(song_id)
    if not song_uuid:
        raise HTTPException(status_code=404, detail="音频不存在")

    result = await db.execute(select(Song).where(Song.id == song_uuid))
    song = result.scalar_one_or_none()
    if not song or not song.audio_url:
        raise HTTPException(status_code=404, detail="音频不存在")
    # 直接重定向到 MinIO 公开 URL（生产可换 presigned URL）
    from fastapi.responses import RedirectResponse

    return RedirectResponse(url=song.audio_url)


@router.patch("/{song_id}/lyrics")
async def update_lyrics(
    song_id: str,
    lyrics_text: Optional[str] = Body(None, embed=True),
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """Update lyrics text for presentation mode"""
    song_uuid = parse_uuid(song_id)
    if not song_uuid:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    result = await db.execute(select(Song).where(Song.id == song_uuid))
    song = result.scalar_one_or_none()
    
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    # If the user provides lyrics_text, update it
    if lyrics_text is not None:
        song.lyrics_text = lyrics_text
        song.has_lyrics_text = bool(lyrics_text.strip())
        
        # If lrc is missing, maybe we can use this text as a fallback for lrc too?
        # For now, let's just update lyrics_text as it's the main one for presentation.
        # But if the user wants to "create a file", maybe they mean lrc too.
        # The prompt says "lyrics mode... modify lyrics... create new file".
        # This likely means the text content used for display.
        
    await db.commit()
    return {"ok": True}

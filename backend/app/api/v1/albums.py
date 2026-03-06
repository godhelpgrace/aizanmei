from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import Optional
from app.core.database import get_db
from app.core.redis_client import cache_get, cache_set
from app.models.models import Album, Song
from app.schemas.schemas import AlbumOut, PaginationMeta, SongListItem
from app.utils.ids import parse_uuid

router = APIRouter(prefix="/albums", tags=["专辑"])


@router.get("")
async def list_albums(
    category: Optional[str] = Query(None),
    style: Optional[str] = Query(None),
    artist_id: Optional[str] = Query(None),
    is_ep: Optional[bool] = Query(None),
    sort: str = Query("latest"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
):
    query = select(Album).options(selectinload(Album.artist))
    if category:
        query = query.where(Album.category == category)
    if style:
        query = query.where(Album.style == style)
    if artist_id:
        artist_uuid = parse_uuid(artist_id)
        if not artist_uuid:
            raise HTTPException(status_code=422, detail="artist_id 格式错误")
        query = query.where(Album.artist_id == artist_uuid)
    if is_ep is not None:
        query = query.where(Album.is_ep == is_ep)
    if sort == "hottest":
        query = query.order_by(Album.recommend_weight.desc())
    else:
        query = query.order_by(Album.created_at.desc())

    total = (
        await db.execute(select(func.count()).select_from(query.subquery()))
    ).scalar_one()
    albums = (await db.execute(query.offset(skip).limit(limit))).scalars().all()

    # Get song counts for all albums
    album_ids = [a.id for a in albums]
    song_counts = {}
    if album_ids:
        count_result = await db.execute(
            select(Song.album_id, func.count())
            .where(Song.album_id.in_(album_ids), Song.is_active == True)
            .group_by(Song.album_id)
        )
        song_counts = {row[0]: row[1] for row in count_result.all()}

    items = []
    for a in albums:
        item = AlbumOut.model_validate(a).model_dump()
        if a.release_date:
            item["release_year"] = a.release_date.year
        item["song_count"] = song_counts.get(a.id, 0)
        items.append(item)

    return {
        "items": items,
        "meta": PaginationMeta(
            total=total, skip=skip, limit=limit, has_more=skip + limit < total
        ),
    }


@router.get("/{album_id}")
async def get_album(album_id: str, db: AsyncSession = Depends(get_db)):
    album_uuid = parse_uuid(album_id)
    if not album_uuid:
        raise HTTPException(status_code=404, detail="专辑不存在")

    result = await db.execute(
        select(Album)
        .where(Album.id == album_uuid)
        .options(
            selectinload(Album.artist),
            selectinload(Album.songs).selectinload(Song.artist),
        )
    )
    album = result.scalar_one_or_none()
    if not album:
        raise HTTPException(status_code=404, detail="专辑不存在")

    data = AlbumOut.model_validate(album).model_dump()

    # Use SongListItem to serialize songs properly with all fields
    songs_data = []
    for s in album.songs:
        if not s.is_active:
            continue
        song_dict = {
            "id": s.id,
            "title": s.title,
            "artist_name": s.artist.name if s.artist else None,
            "artist_id": s.artist_id,
            "album_id": album.id,
            "album_title": album.title,
            "album_cover_url": album.cover_url,
            "audio_url": s.audio_url,
            "duration": s.duration,
            "play_count": s.play_count,
            "has_audio": s.has_audio,
            "has_sheet": s.has_sheet,
            "has_lrc": s.has_lrc,
            "has_lyrics_text": s.has_lyrics_text,
            "allow_download": s.allow_download,
            "language": s.language,
            "tags": s.tags or [],
            "created_at": s.created_at,
        }
        songs_data.append(song_dict)

    data["songs"] = songs_data
    data["song_count"] = len(songs_data)
    return data


@router.get("/{album_id}/songs")
async def get_album_songs(album_id: str, db: AsyncSession = Depends(get_db)):
    album_uuid = parse_uuid(album_id)
    if not album_uuid:
        raise HTTPException(status_code=404, detail="专辑不存在")

    result = await db.execute(
        select(Song)
        .where(Song.album_id == album_uuid, Song.is_active == True)
        .options(selectinload(Song.artist))
        .order_by(Song.track_number)
    )
    songs = result.scalars().all()
    return [
        {
            "id": s.id,
            "title": s.title,
            "track_number": s.track_number,
            "audio_url": s.audio_url,
            "duration": s.duration,
            "has_audio": s.has_audio,
            "artist_name": s.artist.name if s.artist else None,
        }
        for s in songs
    ]

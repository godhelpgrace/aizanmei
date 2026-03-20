from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import datetime, timedelta
from typing import Optional
from app.core.database import get_db
from app.core.redis_client import get_redis
from app.models.models import Song, Album, Artist, PlayHistory, Sheet
from app.schemas.schemas import SongListItem, AlbumOut, ArtistOut, SheetOut

router = APIRouter(prefix="/rankings", tags=["排行榜"])


async def _top_songs(
    db: AsyncSession,
    days: Optional[int],
    limit: int = 20,
    older_than_days: Optional[int] = None,
):
    query = select(Song.id, func.count(PlayHistory.id).label("cnt")) \
        .join(PlayHistory, PlayHistory.song_id == Song.id)
    if days:
        since = datetime.utcnow() - timedelta(days=days)
        query = query.where(PlayHistory.played_at >= since)
    if older_than_days:
        until = datetime.utcnow() - timedelta(days=older_than_days)
        query = query.where(PlayHistory.played_at < until)
    query = query.group_by(Song.id).order_by(func.count(PlayHistory.id).desc()).limit(limit)
    rows = (await db.execute(query)).all()
    song_ids = [r[0] for r in rows]
    if not song_ids:
        return []
    songs = (await db.execute(
        select(Song).where(Song.id.in_(song_ids))
        .options(selectinload(Song.artist), selectinload(Song.album))
    )).scalars().all()
    song_map = {s.id: s for s in songs}
    return [SongListItem.model_validate(song_map[sid]).model_dump() for sid in song_ids if sid in song_map]


@router.get("/songs/today")
async def ranking_songs_today(db: AsyncSession = Depends(get_db)):
    return await _top_songs(db, days=1)


@router.get("/songs/week")
async def ranking_songs_week(db: AsyncSession = Depends(get_db)):
    return await _top_songs(db, days=7)


@router.get("/songs/yesterday")
async def ranking_songs_yesterday(db: AsyncSession = Depends(get_db)):
    return await _top_songs(db, days=2, older_than_days=1)


@router.get("/songs/all")
async def ranking_songs_all(db: AsyncSession = Depends(get_db)):
    return await _top_songs(db, days=None)


@router.get("/songs/new")
async def ranking_songs_new(db: AsyncSession = Depends(get_db)):
    """最新上架歌曲"""
    songs = (await db.execute(
        select(Song).order_by(Song.created_at.desc()).limit(20)
        .options(selectinload(Song.artist), selectinload(Song.album))
    )).scalars().all()
    return [SongListItem.model_validate(s).model_dump() for s in songs]


@router.get("/albums")
async def ranking_albums(db: AsyncSession = Depends(get_db)):
    albums = (await db.execute(
        select(Album).order_by(Album.created_at.desc()).limit(20)
        .options(selectinload(Album.artist))
    )).scalars().all()
    return [AlbumOut.model_validate(a).model_dump() for a in albums]


@router.get("/artists")
async def ranking_artists(db: AsyncSession = Depends(get_db)):
    song_count_subq = (
        select(Song.artist_id.label("artist_id"), func.count(Song.id).label("song_count"))
        .where(Song.is_active == True, Song.artist_id.isnot(None))
        .group_by(Song.artist_id)
        .subquery()
    )
    rows = (
        await db.execute(
            select(Artist, func.coalesce(song_count_subq.c.song_count, 0).label("song_count"))
            .outerjoin(song_count_subq, song_count_subq.c.artist_id == Artist.id)
            .order_by(func.coalesce(song_count_subq.c.song_count, 0).desc(), Artist.recommend_weight.desc(), Artist.name)
            .limit(20)
        )
    ).all()

    items = []
    for artist, song_count in rows:
        data = ArtistOut.model_validate(artist).model_dump()
        data["song_count"] = int(song_count or 0)
        items.append(data)
    return items


@router.get("/sheets")
async def ranking_sheets(limit: int = Query(20, ge=1, le=100), db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(
            select(Sheet)
            .order_by(Sheet.view_count.desc(), Sheet.created_at.desc())
            .limit(limit)
        )
    ).scalars().all()
    return [SheetOut.model_validate(sheet).model_dump() for sheet in rows]

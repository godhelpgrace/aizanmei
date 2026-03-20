from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from sqlalchemy.orm import selectinload
from typing import Optional
from app.core.database import get_db
from app.models.models import Song, Album, Artist, Sheet, SheetStatus, Video, Playlist
from app.schemas.schemas import SongListItem, AlbumOut, ArtistOut, SheetOut, VideoOut, PlaylistOut
from app.api.v1.playlists import _serialize_playlist

router = APIRouter(prefix="/search", tags=["搜索"])


@router.get("")
async def search(
    q: str = Query(..., min_length=1),
    types: Optional[str] = Query(None, description="song,album,artist,sheet,video,playlist 逗号分隔"),
    limit: int = Query(10, le=30),
    db: AsyncSession = Depends(get_db),
):
    requested = set(types.split(",")) if types else {"song", "album", "artist", "sheet", "video", "playlist"}
    result: dict = {}

    if "song" in requested:
        rows = (await db.execute(
            select(Song)
            .where(or_(Song.title.ilike(f"%{q}%"), Song.vocalist.ilike(f"%{q}%")))
            .options(selectinload(Song.artist), selectinload(Song.album))
            .limit(limit)
        )).scalars().all()
        result["songs"] = [SongListItem.model_validate(s).model_dump() for s in rows]

    if "album" in requested:
        rows = (await db.execute(
            select(Album).where(Album.title.ilike(f"%{q}%"))
            .options(selectinload(Album.artist))
            .limit(limit)
        )).scalars().all()
        result["albums"] = [AlbumOut.model_validate(a).model_dump() for a in rows]

    if "artist" in requested:
        rows = (await db.execute(
            select(Artist).where(or_(Artist.name.ilike(f"%{q}%"), Artist.slug.ilike(f"%{q}%")))
            .limit(limit)
        )).scalars().all()
        result["artists"] = [ArtistOut.model_validate(a).model_dump() for a in rows]

    if "sheet" in requested:
        rows = (await db.execute(
            select(Sheet)
            .where(Sheet.title.ilike(f"%{q}%"), Sheet.status == SheetStatus.approved)
            .options(selectinload(Sheet.song))
            .limit(limit)
        )).scalars().all()
        result["sheets"] = [SheetOut.model_validate(s).model_dump() for s in rows]

    if "video" in requested:
        rows = (await db.execute(
            select(Video)
            .where(Video.title.ilike(f"%{q}%"))
            .options(selectinload(Video.artist))
            .limit(limit)
        )).scalars().all()
        result["videos"] = [VideoOut.model_validate(v).model_dump() for v in rows]

    if "playlist" in requested:
        rows = (await db.execute(
            select(Playlist)
            .where(Playlist.title.ilike(f"%{q}%"), Playlist.is_active == True)
            .limit(limit)
        )).scalars().all()
        result["playlists"] = [PlaylistOut.model_validate(_serialize_playlist(p)).model_dump() for p in rows]

    return result

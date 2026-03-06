from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import json
from app.core.database import get_db
from app.core.redis_client import cache_get, cache_set
from app.models.models import Song, Album, Artist, Playlist
from app.schemas.schemas import SongListItem, AlbumOut, ArtistOut, PlaylistOut

router = APIRouter(prefix="/home", tags=["首页"])

CACHE_KEY = "home:data"
CACHE_TTL = 600  # 10 min


@router.get("")
async def get_home(db: AsyncSession = Depends(get_db)):
    cached = await cache_get(CACHE_KEY)
    if cached:
        return json.loads(cached)

    new_songs = (await db.execute(
        select(Song).order_by(Song.created_at.desc()).limit(10)
        .options(selectinload(Song.artist), selectinload(Song.album))
    )).scalars().all()

    featured_albums = (await db.execute(
        select(Album).order_by(Album.created_at.desc()).limit(8)
        .options(selectinload(Album.artist))
    )).scalars().all()

    # Calculate song count for artists
    from sqlalchemy import func
    featured_artists_res = (await db.execute(
        select(Artist, func.count(Song.id).label("song_count"))
        .outerjoin(Song, Artist.id == Song.artist_id)
        .group_by(Artist.id)
        .order_by(Artist.recommend_weight.desc())
        .limit(12)
    )).all()
    
    featured_artists = []
    for artist, count in featured_artists_res:
        artist.song_count = count
        featured_artists.append(artist)

    featured_playlists = (await db.execute(
        select(Playlist).where(Playlist.is_active == True).order_by(Playlist.recommend_weight.desc(), Playlist.created_at.desc()).limit(8)
    )).scalars().all()

    data = {
        "new_songs": [SongListItem.model_validate(s).model_dump() for s in new_songs],
        "featured_albums": [AlbumOut.model_validate(a).model_dump() for a in featured_albums],
        "featured_artists": [ArtistOut.model_validate(a).model_dump() for a in featured_artists],
        "featured_playlists": [PlaylistOut.model_validate(p).model_dump() for p in featured_playlists],
    }

    await cache_set(CACHE_KEY, json.dumps(data, default=str), CACHE_TTL)
    return data

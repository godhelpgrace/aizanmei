from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import Optional
from app.core.database import get_db
from app.models.models import Artist, Album, Song
from app.schemas.schemas import ArtistOut, PaginationMeta
from app.utils.ids import parse_uuid

router = APIRouter(prefix="/artists", tags=["音乐人"])


@router.get("")
async def list_artists(
    q: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    gender: Optional[str] = Query(None),
    letter: Optional[str] = Query(None),
    sort: str = Query("popular"),
    skip: int = 0,
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
):
    query = select(Artist)
    if q:
        query = query.where(Artist.name.ilike(f"%{q}%"))
    if region:
        query = query.where(Artist.region == region)
    if gender:
        query = query.where(Artist.gender == gender)
    if letter:
        query = query.where(Artist.name_initial == letter.upper())
    query = query.order_by(Artist.recommend_weight.desc(), Artist.name)

    total = (
        await db.execute(select(func.count()).select_from(query.subquery()))
    ).scalar_one()
    artists = (await db.execute(query.offset(skip).limit(limit))).scalars().all()

    # 获取每个艺术家的歌曲数量
    artist_ids = [a.id for a in artists]
    song_counts = {}
    if artist_ids:
        count_result = await db.execute(
            select(Song.artist_id, func.count())
            .where(Song.artist_id.in_(artist_ids), Song.is_active == True)
            .group_by(Song.artist_id)
        )
        song_counts = {row[0]: row[1] for row in count_result.all()}

    items = []
    for a in artists:
        item = ArtistOut.model_validate(a).model_dump()
        item["song_count"] = song_counts.get(a.id, 0)
        items.append(item)

    return {
        "items": items,
        "meta": PaginationMeta(
            total=total, skip=skip, limit=limit, has_more=skip + limit < total
        ),
    }


@router.get("/{slug}")
async def get_artist(slug: str, db: AsyncSession = Depends(get_db)):
    artist_uuid = parse_uuid(slug)
    where_clause = Artist.slug == slug
    if artist_uuid:
        where_clause = where_clause | (Artist.id == artist_uuid)

    result = await db.execute(
        select(Artist).where(where_clause)
    )
    artist = result.scalar_one_or_none()
    if not artist:
        raise HTTPException(status_code=404, detail="音乐人不存在")

    # 专辑
    albums_q = await db.execute(
        select(Album)
        .where(Album.artist_id == artist.id)
        .order_by(Album.created_at.desc())
        .limit(20)
    )
    albums = albums_q.scalars().all()

    # 歌曲计数
    song_count = (
        await db.execute(
            select(func.count()).where(
                Song.artist_id == artist.id, Song.is_active == True
            )
        )
    ).scalar_one()

    data = ArtistOut.model_validate(artist).model_dump()
    data["song_count"] = song_count
    data["albums"] = [
        {"id": a.id, "title": a.title, "cover_url": a.cover_url, "is_ep": a.is_ep}
        for a in albums
    ]
    return data

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import Optional
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Sheet, SheetStatus, Song, Album, Artist
from app.schemas.schemas import SheetOut, PaginationMeta
from app.utils.ids import parse_uuid
from app.utils.pinyin import get_initial

router = APIRouter(prefix="/sheets", tags=["歌谱"])


@router.get("")
async def list_sheets(
    category: Optional[str] = Query(None),
    song_id: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    letter: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = Query(20, le=500),
    db: AsyncSession = Depends(get_db),
):
    query = select(Sheet).options(
        selectinload(Sheet.song).options(
            selectinload(Song.artist),
            selectinload(Song.album).selectinload(Album.artist)
        )
    )
    if status:
        query = query.where(Sheet.status == status)
    else:
        query = query.where(Sheet.status == SheetStatus.approved)

    if category:
        query = query.where(Sheet.category == category)
    if song_id:
        song_uuid = parse_uuid(song_id)
        if not song_uuid:
            raise HTTPException(status_code=422, detail="song_id 格式错误")
        query = query.where(Sheet.song_id == song_uuid)
    if q:
        query = query.where(Sheet.title.ilike(f"%{q}%"))
    
    # If letter filtering is required, we might need to fetch more to filter in memory
    # But for now, let's keep the query simple.
    # Note: Accurate pinyin filtering requires a DB column or in-memory filtering.
    # Given we don't have a column, we'll fetch a larger set if letter is specified, 
    # but strictly speaking, pagination + in-memory filter is tricky.
    # For now, we will fetch all matching previous criteria, filter in memory, then apply skip/limit.
    # This is inefficient for large datasets but matches the requirement without schema change.
    
    if letter:
        # Fetch all matching candidates (no limit)
        # Warning: Performance impact
        candidates = (await db.execute(query.order_by(Sheet.created_at.desc()))).scalars().all()
        
        filtered_items = []
        target_letter = letter.upper()
        
        for s in candidates:
            initial = get_initial(s.title)
            if initial == target_letter:
                filtered_items.append(s)
        
        total = len(filtered_items)
        # Apply pagination in memory
        sheets = filtered_items[skip : skip + limit]
    else:
        query = query.order_by(Sheet.created_at.desc())
        total = (
            await db.execute(select(func.count()).select_from(query.subquery()))
        ).scalar_one()
        sheets = (await db.execute(query.offset(skip).limit(limit))).scalars().all()

    items = []
    for s in sheets:
        item = SheetOut.model_validate(s).model_dump()
        item["initial"] = get_initial(s.title)
        if s.file_urls and len(s.file_urls) > 0:
            item["thumbnail_url"] = s.file_urls[0].get("url")
        items.append(item)
    return {
        "items": items,
        "meta": PaginationMeta(
            total=total, skip=skip, limit=limit, has_more=skip + limit < total
        ),
    }


@router.get("/{sheet_id}")
async def get_sheet(sheet_id: str, db: AsyncSession = Depends(get_db)):
    sheet_uuid = parse_uuid(sheet_id)
    if not sheet_uuid:
        raise HTTPException(status_code=404, detail="歌谱不存在")

    result = await db.execute(
        select(Sheet)
        .where(Sheet.id == sheet_uuid)
        .options(selectinload(Sheet.song).selectinload(Song.artist))
    )
    sheet = result.scalar_one_or_none()
    if not sheet:
        raise HTTPException(status_code=404, detail="歌谱不存在")

    sheet.view_count = (sheet.view_count or 0) + 1
    await db.commit()
    item = SheetOut.model_validate(sheet).model_dump()
    if sheet.file_urls and len(sheet.file_urls) > 0:
        item["thumbnail_url"] = sheet.file_urls[0].get("url")
    return item

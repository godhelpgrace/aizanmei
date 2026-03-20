"""剩余路由的桩实现（albums/artists/playlists/sheets/videos/search/rankings/home/users）"""
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, desc
from sqlalchemy.orm import selectinload
from typing import Optional, List
from app.core.database import get_db
from app.core.deps import get_current_user_optional, get_current_user
from app.core.redis_client import cache_get, cache_set
from app.models.models import Album, Artist, Playlist, PlaylistSong, Sheet, Video, SheetStatus, Song, UserFavorite
from app.schemas.schemas import AlbumOut, PaginationMeta, SongListItem
import router as _r  # 仅用于分流检测

# ── This file is auto-included via app/api/v1/__init__ imports
# ── Each router is defined in its own file below

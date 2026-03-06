"""上传路由：批量上传歌曲、音频、歌谱、歌词"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import json, os, re
from collections import defaultdict

from app.core.database import get_db
from app.core.deps import require_editor
from app.models.models import Song, Sheet, Artist, Album, SheetStatus, SongStatus, Video
from app.storage.minio_client import upload_file_async as minio_upload
from app.core.config import settings
from app.core.redis_client import cache_delete
from app.utils.lyrics import parse_txt_lyrics
import mutagen

router = APIRouter(prefix="/upload", tags=["上传"])

AUDIO_TYPES = {".mp3", ".m4a", ".flac", ".wav", ".ogg", ".aac"}
VIDEO_TYPES = {".mp4", ".mov", ".avi", ".mkv", ".webm"}
IMAGE_TYPES = {".jpg", ".jpeg", ".png", ".webp"}
DOC_TYPES = {".pdf"}
LRC_TYPES = {".lrc"}
TXT_TYPES = {".txt"}


def _ext(filename: str) -> str:
    return os.path.splitext(filename)[1].lower()


def _detect_content_type(filename: str) -> str:
    ext = _ext(filename)
    mapping = {
        ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".flac": "audio/flac",
        ".wav": "audio/wav", ".ogg": "audio/ogg", ".aac": "audio/aac",
        ".mp4": "video/mp4", ".mov": "video/quicktime", ".avi": "video/x-msvideo",
        ".mkv": "video/x-matroska", ".webm": "video/webm",
        ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
        ".webp": "image/webp", ".pdf": "application/pdf",
    }
    return mapping.get(ext, "application/octet-stream")


def _normalize_stem(stem: str) -> str:
    original = (stem or "").strip()
    if not original:
        return ""

    normalized = original
    normalized = re.sub(r"[（(\[]\s*(和弦谱|简谱|五线谱|鼓谱|钢琴谱|吉他谱|贝斯谱)\s*[）)\]]", "", normalized)
    normalized = re.sub(r"[（(\[][^）)\]]*(调|key|capo|转调|原调|降|升|#|b)[^）)\]]*[）)\]]", "", normalized, flags=re.IGNORECASE)
    normalized = re.sub(r"[-_\s]*(和弦谱|简谱|五线谱|鼓谱|钢琴谱|吉他谱|贝斯谱)$", "", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip(" -_·.")
    return normalized or original


def _parse_filename_artist_title(filename: str) -> tuple[Optional[str], str]:
    """
    Try to parse "Artist - Title.ext"
    Returns (artist_name, title)
    """
    stem = os.path.splitext(filename)[0]
    # Do not normalize yet, as normalization might strip useful info or change separators?
    # Actually _normalize_stem mainly removes " (C Key)" etc. which is at the end.
    # It shouldn't affect "Artist - Title" structure unless artist name has those keywords.
    
    stem = _normalize_stem(stem)
    
    # Check for " - " (standard format)
    if " - " in stem:
        parts = stem.split(" - ", 1)
        return parts[0].strip(), parts[1].strip()
    
    # Maybe just "-" if spaces are missing? "Artist-Title"
    # Be careful not to split hyphenated names. " - " is safer.
    
    return None, stem


def _detect_sheet_category(filename: str, default_category: str = "和弦谱") -> str:
    stem = os.path.splitext(filename)[0]
    if "鼓谱" in stem:
        return "鼓谱"
    if "钢琴谱" in stem or "五线谱" in stem or "钢琴" in stem:
        return "五线谱"
    if "吉他谱" in stem:
        return "吉他谱"
    if "贝斯谱" in stem:
        return "贝斯谱"
    if "简谱" in stem:
        return "简谱"
    if "和弦谱" in stem:
        return "和弦谱"
    return default_category


@router.post("/songs/batch")
async def batch_upload_songs(
    files: List[UploadFile] = File(...),
    metadata_json: str = Form("[]"),
    duplicate_strategy: str = Form("skip"),  # skip/overwrite/rename
    db: AsyncSession = Depends(get_db),
    user=Depends(require_editor),
):
    """
    批量上传：接收多文件 + JSON metadata 数组
    系统自动按文件名分组（音频+歌谱+歌词）
    """
    try:
        metadata_list = json.loads(metadata_json)
    except Exception:
        metadata_list = []

    # 按标准化文件名分组（支持 两件事（C调）.png / 两件事（D调）.png / 两件事.txt 归同一首）
    groups: dict[str, dict] = {}
    for f in files:
        raw_stem = os.path.splitext(f.filename)[0]
        stem = _normalize_stem(raw_stem)
        ext = _ext(f.filename)
        if stem not in groups:
            groups[stem] = {"audio": None, "sheets": [], "lrc": None, "txt": None, "meta": {}, "display_title": stem}
        if ext in AUDIO_TYPES:
            groups[stem]["audio"] = f
        elif ext in IMAGE_TYPES or ext in DOC_TYPES:
            groups[stem]["sheets"].append(f)
        elif ext in LRC_TYPES:
            groups[stem]["lrc"] = f
        elif ext in TXT_TYPES:
            groups[stem]["txt"] = f

    # 找对应 metadata
    meta_by_title = {
        _normalize_stem(m.get("title", "")): m
        for m in metadata_list
        if m.get("title")
    }

    results = []
    for stem, group in groups.items():
        meta = meta_by_title.get(stem, {})
        title = meta.get("title") or group.get("display_title") or stem
        artist_name = meta.get("artist") or "未知歌手"
        album_title = meta.get("album") or "未知专辑"
        album_cover_url = meta.get("album_cover_url") or None
        release_date_str = meta.get("release_date") or None
        track_number = meta.get("track_number") or None
        sheet_category = meta.get("sheet_category", "和弦谱")
        
        # Mutagen metadata extraction
        if group["audio"] and not meta.get("artist"):
             try:
                # We need to read the file to bytes first
                audio_bytes = await group["audio"].read()
                # Reset cursor for MinIO upload later
                await group["audio"].seek(0)
                
                from io import BytesIO
                audio_io = BytesIO(audio_bytes)
                tags = mutagen.File(audio_io, easy=True)
                
                if tags:
                    if 'artist' in tags and tags['artist']:
                        artist_name = tags['artist'][0]
                    if 'album' in tags and tags['album']:
                        album_title = tags['album'][0]
                    if 'title' in tags and tags['title']:
                        title = tags['title'][0]
             except Exception as e:
                 print(f"Mutagen error: {e}")

        # Fallback: Parse filename if artist is still "未知歌手"
        if artist_name == "未知歌手":
            # Try to find a file to parse name from (Audio > Sheet > LRC > TXT)
            target_file = group["audio"]
            if not target_file and group["sheets"]:
                target_file = group["sheets"][0]
            if not target_file and group["lrc"]:
                target_file = group["lrc"]
            if not target_file and group["txt"]:
                target_file = group["txt"]
            
            if target_file:
                fname_artist, fname_title = _parse_filename_artist_title(target_file.filename)
                if fname_artist:
                    artist_name = fname_artist
                    if title == stem: # Only update title if it wasn't set by metadata/tags
                        title = fname_title

        try:
            # 查或创建 artist
            artist = await _get_or_create_artist(db, artist_name)
            # 查或创建 album
            album = await _get_or_create_album(db, album_title, artist.id, album_cover_url, release_date_str)

            # 查重检查
            existing = await db.execute(
                select(Song).where(Song.title == title, Song.artist_id == artist.id)
            )
            existing_song = existing.scalar_one_or_none()

            if existing_song and duplicate_strategy == "skip":
                results.append({"title": title, "status": "skipped", "reason": "已存在"})
                continue

            song = existing_song if (existing_song and duplicate_strategy == "overwrite") else Song(
                title=title,
                artist_id=artist.id,
                album_id=album.id,
                track_number=track_number,
                status=SongStatus.approved,
            )
            if not existing_song:
                db.add(song)
                await db.flush()

            # 上传音频
            if group["audio"]:
                await group["audio"].seek(0)
                audio_bytes = await group["audio"].read()
                audio_url = await minio_upload(
                    settings.MINIO_BUCKET_AUDIO,
                    audio_bytes,
                    group["audio"].filename,
                    _detect_content_type(group["audio"].filename),
                    folder=song.id,
                )
                song.audio_url = audio_url
                song.has_audio = True

            # 上传歌谱
            if group["sheets"]:
                sheets_by_category: dict[str, list[dict]] = defaultdict(list)
                for sheet_file in group["sheets"]:
                    sheet_bytes = await sheet_file.read()
                    sheet_url = await minio_upload(
                        settings.MINIO_BUCKET_SHEETS,
                        sheet_bytes,
                        sheet_file.filename,
                        _detect_content_type(sheet_file.filename),
                        folder=song.id,
                    )
                    category = _detect_sheet_category(sheet_file.filename, sheet_category)
                    sheets_by_category[category].append({"url": sheet_url, "type": _detect_content_type(sheet_file.filename)})

                for category, file_urls in sheets_by_category.items():
                    sheet_record = Sheet(
                        title=title,
                        song_id=song.id,
                        uploader_id=user.id,
                        category=category,
                        file_urls=file_urls,
                        status=SheetStatus.approved,  # editor/admin 直接通过
                    )
                    db.add(sheet_record)
                song.has_sheet = True

            # 上传 LRC 歌词
            if group["lrc"]:
                lrc_content = (await group["lrc"].read()).decode("utf-8", errors="ignore")
                song.lyrics_lrc = lrc_content
                song.has_lrc = True

            # 上传文本歌词
            if group["txt"]:
                txt_content = (await group["txt"].read()).decode("utf-8", errors="ignore")
                song.lyrics_text = txt_content
                song.has_lyrics_text = True

            await db.flush()
            results.append({"title": title, "status": "success", "id": song.id})

        except Exception as e:
            results.append({"title": title, "status": "error", "reason": str(e)})

    await db.commit()
    await cache_delete("cache:home:*")
    return {"results": results}


@router.post("/songs/audio/{song_id}")
async def upload_song_audio(
    song_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_editor),
):
    """补传音频到已有歌曲"""
    result = await db.execute(select(Song).where(Song.id == song_id))
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    audio_bytes = await file.read()
    audio_url = await minio_upload(
        settings.MINIO_BUCKET_AUDIO, audio_bytes, file.filename,
        _detect_content_type(file.filename), folder=song_id,
    )
    song.audio_url = audio_url
    song.has_audio = True
    await db.commit()
    await cache_delete(f"song:{song_id}")
    return {"audio_url": audio_url}


@router.post("/songs/sheet/{song_id}")
async def upload_song_sheet(
    song_id: str,
    files: List[UploadFile] = File(...),
    category: str = Form("简谱"),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_editor),
):
    """补传歌谱到已有歌曲"""
    result = await db.execute(select(Song).where(Song.id == song_id))
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    file_urls = []
    for f in files:
        fb = await f.read()
        url = await minio_upload(
            settings.MINIO_BUCKET_SHEETS, fb, f.filename,
            _detect_content_type(f.filename), folder=song_id,
        )
        file_urls.append({"url": url, "type": _detect_content_type(f.filename)})

    # 新建或追加 Sheet
    sheet = Sheet(
        title=song.title,
        song_id=song_id,
        uploader_id=user.id,
        category=category,
        file_urls=file_urls,
        status=SheetStatus.approved,
    )
    db.add(sheet)
    song.has_sheet = True
    await db.commit()
    return {"sheet_id": sheet.id, "file_urls": file_urls}


@router.post("/songs/lyrics/{song_id}")
async def upload_song_lyrics(
    song_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_editor),
):
    """补传 LRC 歌词"""
    result = await db.execute(select(Song).where(Song.id == song_id))
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    content = (await file.read()).decode("utf-8", errors="ignore")
    song.lyrics_lrc = content
    song.has_lrc = True
    await db.commit()
    await cache_delete(f"song:{song_id}")
    return {"ok": True}


@router.post("/songs/lyrics-text/{song_id}")
async def upload_song_lyrics_text(
    song_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_editor),
):
    """补传纯文本歌词"""
    result = await db.execute(select(Song).where(Song.id == song_id))
    song = result.scalar_one_or_none()
    if not song:
        raise HTTPException(status_code=404, detail="歌曲不存在")

    content = (await file.read()).decode("utf-8", errors="ignore")
    song.lyrics_text = content
    song.has_lyrics_text = True
    await db.commit()
    await cache_delete(f"song:{song_id}")
    return {"ok": True}


@router.post("/videos/batch")
async def batch_upload_videos(
    files: List[UploadFile] = File(...),
    metadata_json: str = Form("[]"),
    category: str = Form("赞美会"),
    duplicate_strategy: str = Form("skip"),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_editor),
):
    """
    批量上传视频
    """
    try:
        metadata_list = json.loads(metadata_json)
    except Exception:
        metadata_list = []

    # Map metadata by filename
    meta_by_filename = {
        m.get("filename"): m
        for m in metadata_list
        if m.get("filename")
    }
    
    results = []
    
    for file in files:
        if _ext(file.filename) not in VIDEO_TYPES:
             results.append({"filename": file.filename, "status": "skipped", "reason": "不支持的格式"})
             continue

        raw_stem = os.path.splitext(file.filename)[0]
        # Try to parse artist from filename first
        fname_artist, fname_title = _parse_filename_artist_title(file.filename)
        
        meta = meta_by_filename.get(file.filename, {})
        title = meta.get("title") or fname_title or raw_stem
        artist_name = meta.get("artist") or fname_artist or "未知歌手"
        video_category = meta.get("category") or category
        
        try:
            # 查或创建 artist
            artist = await _get_or_create_artist(db, artist_name)
            
            # Upload
            file_bytes = await file.read()
            video_url = await minio_upload(
                settings.MINIO_BUCKET_VIDEOS,
                file_bytes,
                file.filename,
                _detect_content_type(file.filename),
                folder="videos"
            )
            
            video = Video(
                title=title,
                artist_id=artist.id,
                category=video_category,
                video_url=video_url,
                is_active=True
            )
            db.add(video)
            await db.flush() # get ID
            
            results.append({"title": title, "status": "success", "id": video.id})
            
        except Exception as e:
            results.append({"title": title, "status": "error", "reason": str(e)})

    await db.commit()
    return {"results": results}


@router.post("/image")
async def upload_image(
    file: UploadFile = File(...),
    folder: str = Form("general"),
    user=Depends(require_editor),
):
    """通用图片上传（专辑封面、音乐人头像等）"""
    ext = _ext(file.filename)
    if ext not in IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="仅支持 jpg/png/webp 图片")
    fb = await file.read()
    url = await minio_upload(
        settings.MINIO_BUCKET_IMAGES, fb, file.filename,
        _detect_content_type(file.filename), folder=folder,
    )
    return {"url": url}


@router.post("/sheet")
async def upload_sheet_standalone(
    files: List[UploadFile] = File(...),
    title: str = Form(...),
    song_id: Optional[str] = Form(None),
    category: str = Form("简谱"),
    db: AsyncSession = Depends(get_db),
    user=Depends(require_editor),
):
    """独立上传歌谱（无需事先有歌曲，status=pending 待审核）"""
    file_urls = []
    for f in files:
        fb = await f.read()
        url = await minio_upload(
            settings.MINIO_BUCKET_SHEETS, fb, f.filename,
            _detect_content_type(f.filename),
        )
        file_urls.append({"url": url, "type": _detect_content_type(f.filename)})

    sheet = Sheet(
        title=title,
        song_id=song_id,
        uploader_id=user.id,
        category=category,
        file_urls=file_urls,
        status=SheetStatus.approved,
    )
    db.add(sheet)
    await db.commit()
    return {"sheet_id": sheet.id, "status": "pending"}


# ─── 内部辅助 ──────────────────────────────────────────────
async def _get_or_create_artist(db: AsyncSession, name: str) -> Artist:
    result = await db.execute(select(Artist).where(Artist.name == name))
    artist = result.scalar_one_or_none()
    if not artist:
        import re
        slug = re.sub(r"[^\w-]", "-", name.lower())
        artist = Artist(name=name, slug=f"{slug}-{os.urandom(3).hex()}")
        db.add(artist)
        await db.flush()
    return artist


async def _get_or_create_album(
    db: AsyncSession,
    title: str,
    artist_id: str,
    cover_url: Optional[str] = None,
    release_date: Optional[str] = None,
) -> Album:
    from datetime import datetime as dt
    result = await db.execute(
        select(Album).where(Album.title == title, Album.artist_id == artist_id)
    )
    album = result.scalar_one_or_none()
    if not album:
        album = Album(title=title, artist_id=artist_id)
        db.add(album)
    if cover_url and not album.cover_url:
        album.cover_url = cover_url
    if release_date and not album.release_date:
        try:
            album.release_date = dt.strptime(release_date, "%Y-%m-%d")
        except ValueError:
            pass
    await db.flush()
    return album

from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List, Any
from datetime import datetime


# ─── Shared ───────────────────────────────────────────────
class PaginationMeta(BaseModel):
    total: int
    skip: int
    limit: int
    has_more: bool


# ─── Auth ─────────────────────────────────────────────────
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    code: Optional[str] = None  # 验证码
    username: Optional[str] = None
    nickname: Optional[str] = None

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        if len(v) < 6:
            raise ValueError("密码至少6位")
        return v


class UserLogin(BaseModel):
    username: str  # 用户名或邮箱
    password: str
    login_type: Optional[str] = "password"


class SendCodeRequest(BaseModel):
    email: EmailStr
    purpose: Optional[str] = "login"


class ForgotPasswordRequest(BaseModel):
    email: EmailStr
    code: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def new_password_strength(cls, v):
        if len(v) < 6:
            raise ValueError("密码至少6位")
        return v


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class RefreshRequest(BaseModel):
    refresh_token: str


# ─── User ─────────────────────────────────────────────────
class UserOut(BaseModel):
    id: str
    username: str
    email: str
    nickname: Optional[str] = None
    avatar_url: Optional[str] = None
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    username: Optional[str] = None
    avatar_url: Optional[str] = None


# ─── Artist ───────────────────────────────────────────────
class ArtistBase(BaseModel):
    name: str
    slug: Optional[str] = None
    name_initial: Optional[str] = None
    region: Optional[str] = None
    gender: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    cover_url: Optional[str] = None
    recommend_weight: int = 0


class ArtistCreate(ArtistBase):
    pass


class ArtistUpdate(ArtistBase):
    name: Optional[str] = None


class ArtistOut(ArtistBase):
    id: str
    song_count: Optional[int] = 0
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Album ────────────────────────────────────────────────
class AlbumBase(BaseModel):
    title: str
    artist_id: Optional[str] = None
    cover_url: Optional[str] = None
    category: Optional[str] = None
    style: Optional[str] = None
    description: Optional[str] = None
    release_date: Optional[datetime] = None
    is_ep: bool = False
    recommend_weight: int = 0


class AlbumCreate(AlbumBase):
    pass


class AlbumUpdate(AlbumBase):
    title: Optional[str] = None


class AlbumOut(AlbumBase):
    id: str
    artist: Optional[ArtistOut] = None
    song_count: Optional[int] = 0
    created_at: datetime
    release_year: Optional[int] = None

    model_config = {"from_attributes": True}


# ─── Song ─────────────────────────────────────────────────
class SongBase(BaseModel):
    title: str
    artist_id: Optional[str] = None
    album_id: Optional[str] = None
    audio_url: Optional[str] = None
    duration: Optional[int] = None
    track_number: Optional[int] = None
    lyrics_lrc: Optional[str] = None
    lyrics_text: Optional[str] = None
    lyricist: Optional[str] = None
    composer: Optional[str] = None
    arranger: Optional[str] = None
    vocalist: Optional[str] = None
    language: Optional[str] = None
    tags: Optional[List[str]] = []
    allow_download: bool = False


class SongCreate(SongBase):
    pass


class SongUpdate(SongBase):
    title: Optional[str] = None


class SongOut(SongBase):
    id: str
    artist: Optional[ArtistOut] = None
    album: Optional[AlbumOut] = None
    play_count: int = 0
    like_count: int = 0
    share_count: int = 0
    has_audio: bool = False
    has_sheet: bool = False
    has_lrc: bool = False
    has_lyrics_text: bool = False
    is_active: bool = True
    created_at: datetime
    artist_name: Optional[str] = None
    album_title: Optional[str] = None

    model_config = {"from_attributes": True}


class SongListItem(BaseModel):
    """轻量歌曲列表项（避免嵌套太深）"""
    id: str
    title: str
    artist_name: Optional[str] = None
    artist_id: Optional[str] = None
    album_title: Optional[str] = None
    album_id: Optional[str] = None
    album_cover_url: Optional[str] = None
    audio_url: Optional[str] = None
    duration: Optional[int] = None
    play_count: int = 0
    like_count: int = 0
    share_count: int = 0
    has_audio: bool = False
    has_sheet: bool = False
    has_lrc: bool = False
    has_lyrics_text: bool = False
    allow_download: bool = False
    language: Optional[str] = None
    tags: Optional[List[str]] = []
    created_at: datetime
    
    # User interaction status
    is_liked: bool = False
    is_favorited: bool = False

    model_config = {"from_attributes": True}


class SongListResponse(BaseModel):
    items: List[SongListItem]
    meta: PaginationMeta


# ─── Sheet ────────────────────────────────────────────────
class SheetBase(BaseModel):
    title: str
    song_id: Optional[str] = None
    category: str = "简谱"
    file_urls: Optional[List[dict]] = []


class SheetCreate(SheetBase):
    pass


class SheetOut(SheetBase):
    id: str
    song: Optional[SongOut] = None
    uploader_id: Optional[str] = None
    status: str
    view_count: int = 0
    initial: str = "#"
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Playlist ─────────────────────────────────────────────
class PlaylistBase(BaseModel):
    title: str
    cover_url: Optional[str] = None
    description: Optional[str] = None
    is_official: bool = False
    date_label: Optional[str] = None
    recommend_weight: int = 0


class PlaylistCreate(PlaylistBase):
    status: Optional[str] = None
    songs: Optional[List[str]] = []


class PlaylistOut(PlaylistBase):
    id: str
    creator_id: Optional[str] = None
    song_count: Optional[int] = 0
    play_count: int = 0
    like_count: int = 0
    status: str = "approved"
    audit_remark: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class PlaylistDetail(PlaylistOut):
    songs: List[SongListItem] = []


# ─── Video ────────────────────────────────────────────────
class VideoOut(BaseModel):
    id: str
    title: str
    artist: Optional[ArtistOut] = None
    category: Optional[str] = None
    video_url: Optional[str] = None
    embed_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    duration: Optional[int] = None
    view_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Feedback ─────────────────────────────────────────────
class FeedbackCreate(BaseModel):
    feedback_type: str
    content: str
    contact: Optional[str] = None
    target_type: Optional[str] = None
    target_id: Optional[str] = None
    original_text: Optional[str] = None
    corrected_text: Optional[str] = None


# ─── Home Page ────────────────────────────────────────────
class HomePageData(BaseModel):
    featured_playlists: List[PlaylistOut] = []
    recommended_albums: List[AlbumOut] = []
    ep_releases: List[AlbumOut] = []
    recommended_songs: List[SongListItem] = []
    hot_albums: List[AlbumOut] = []
    hot_new_songs: List[SongListItem] = []
    latest_albums: List[AlbumOut] = []
    featured_videos: List[VideoOut] = []


# ─── Search ───────────────────────────────────────────────
class SearchResult(BaseModel):
    songs: List[SongListItem] = []
    albums: List[AlbumOut] = []
    artists: List[ArtistOut] = []
    playlists: List[PlaylistOut] = []
    sheets: List[SheetOut] = []
    total: int = 0


# ─── Admin Stats ──────────────────────────────────────────
class AdminStats(BaseModel):
    total_songs: int
    total_albums: int
    total_artists: int
    total_users: int
    total_playlists: int
    pending_sheets: int
    today_play_count: int
    week_play_count: int
    storage_used_mb: float = 0.0

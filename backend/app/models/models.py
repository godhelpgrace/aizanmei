import uuid
from datetime import datetime
from sqlalchemy import (
    Boolean, Column, DateTime, Float, ForeignKey, Integer,
    String, Text, JSON, Enum as SAEnum, UniqueConstraint
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


def gen_uuid():
    return str(uuid.uuid4())


# ─── Enums ───────────────────────────────────────────────
class UserRole(str, enum.Enum):
    user = "user"
    editor = "editor"
    admin = "admin"


class SheetCategory(str, enum.Enum):
    staff = "五线谱"
    chord = "和弦谱"
    guitar = "吉他谱"
    bass = "贝斯谱"
    drum = "鼓谱"
    numbered = "简谱"


class SheetStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class PlayMode(str, enum.Enum):
    sequential = "sequential"
    random = "random"
    repeat_one = "repeat_one"


class SongStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class PlaylistStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class PresentationMode(str, enum.Enum):
    default = "default"
    lyrics = "lyrics"
    sheet = "sheet"
    both = "both"


# ─── User ─────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(200), unique=True, nullable=False, index=True)
    nickname = Column(String(100), nullable=True)          # 显示昵称
    hashed_password = Column(String(200), nullable=False)
    avatar_url = Column(String(500), nullable=True)
    role = Column(SAEnum(UserRole), default=UserRole.user, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)

    playlists = relationship("Playlist", back_populates="creator", foreign_keys="Playlist.creator_id")
    sheets = relationship("Sheet", back_populates="uploader")
    favorites = relationship("UserFavorite", back_populates="user")
    play_history = relationship("PlayHistory", back_populates="user")
    submitted_settings = relationship("SongPresentationSetting", back_populates="user")


# ─── Artist ───────────────────────────────────────────────
class Artist(Base):
    __tablename__ = "artists"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    slug = Column(String(200), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False, index=True)
    name_initial = Column(String(10), nullable=True)  # 首字母 A-Z
    region = Column(String(50), nullable=True)  # 内地/港台/日韩/东南亚/欧美/其它
    gender = Column(String(50), nullable=True)  # 男歌手/女歌手/乐团乐队
    bio = Column(Text, nullable=True)
    avatar_url = Column(String(500), nullable=True)
    cover_url = Column(String(500), nullable=True)
    recommend_weight = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    albums = relationship("Album", back_populates="artist")
    songs = relationship("Song", back_populates="artist")
    videos = relationship("Video", back_populates="artist")


# ─── Album ────────────────────────────────────────────────
class Album(Base):
    __tablename__ = "albums"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String(300), nullable=False, index=True)
    artist_id = Column(UUID(as_uuid=False), ForeignKey("artists.id"), nullable=True)
    cover_url = Column(String(500), nullable=True)
    category = Column(String(100), nullable=True)  # 传统圣乐/伴奏集/纯音乐/中国风
    style = Column(String(100), nullable=True)
    description = Column(Text, nullable=True)
    release_date = Column(DateTime, nullable=True)
    is_ep = Column(Boolean, default=False)
    recommend_weight = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    artist = relationship("Artist", back_populates="albums")
    songs = relationship("Song", back_populates="album", order_by="Song.track_number")


# ─── Song ─────────────────────────────────────────────────
class Song(Base):
    __tablename__ = "songs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String(300), nullable=False, index=True)
    artist_id = Column(UUID(as_uuid=False), ForeignKey("artists.id"), nullable=True)
    album_id = Column(UUID(as_uuid=False), ForeignKey("albums.id"), nullable=True)
    audio_url = Column(String(500), nullable=True)
    duration = Column(Integer, nullable=True)  # seconds
    track_number = Column(Integer, nullable=True)
    lyrics_lrc = Column(Text, nullable=True)       # LRC 格式
    lyrics_text = Column(Text, nullable=True)      # 纯文本歌词（演示模式用）
    lyricist = Column(String(200), nullable=True)  # 词
    composer = Column(String(200), nullable=True)  # 曲
    arranger = Column(String(200), nullable=True)  # 编曲
    vocalist = Column(String(300), nullable=True)  # 演唱
    language = Column(String(20), nullable=True, index=True)  # 国语/粤语/英语等
    tags = Column(JSON, default=list)
    allow_download = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    status = Column(SAEnum(SongStatus), default=SongStatus.pending)
    audit_remark = Column(Text, nullable=True)
    play_count = Column(Integer, default=0)
    download_count = Column(Integer, default=0)
    share_count = Column(Integer, default=0)
    like_count = Column(Integer, default=0)
    # 资源完整度冗余字段
    has_audio = Column(Boolean, default=False)
    has_sheet = Column(Boolean, default=False)
    has_lrc = Column(Boolean, default=False)
    has_lyrics_text = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    artist = relationship("Artist", back_populates="songs")
    album = relationship("Album", back_populates="songs")
    sheets = relationship("Sheet", back_populates="song")
    playlist_songs = relationship("PlaylistSong", back_populates="song")
    presentation_settings = relationship("SongPresentationSetting", back_populates="song")

    @property
    def artist_name(self):
        return self.artist.name if self.artist else None

    @property
    def album_title(self):
        return self.album.title if self.album else None


# ─── Presentation ─────────────────────────────────────────
class SongPresentationSetting(Base):
    __tablename__ = "song_presentation_settings"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    song_id = Column(UUID(as_uuid=False), ForeignKey("songs.id"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False, index=True)
    
    mode = Column(SAEnum(PresentationMode), default=PresentationMode.default)
    settings = Column(JSON, default=dict)  # {"bg": "...", "font": "..."}
    status = Column(SAEnum(SongStatus), default=SongStatus.pending)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    song = relationship("Song", back_populates="presentation_settings")
    user = relationship("User", back_populates="submitted_settings")


# ─── Playlist ─────────────────────────────────────────────
class Playlist(Base):
    __tablename__ = "playlists"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String(300), nullable=False)
    cover_url = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)
    creator_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    is_official = Column(Boolean, default=False)
    status = Column(SAEnum(PlaylistStatus), nullable=True)  # None=Private, pending=Review, approved=Public
    audit_remark = Column(Text, nullable=True)
    date_label = Column(String(50), nullable=True)  # 如 "2月26日"
    recommend_weight = Column(Integer, default=0)
    play_count = Column(Integer, default=0)
    like_count = Column(Integer, default=0)
    publish_at = Column(DateTime, nullable=True)  # 定时发布
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    creator = relationship("User", back_populates="playlists", foreign_keys=[creator_id])
    songs = relationship("PlaylistSong", back_populates="playlist", order_by="PlaylistSong.order_idx")


class PlaylistSong(Base):
    __tablename__ = "playlist_songs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    playlist_id = Column(UUID(as_uuid=False), ForeignKey("playlists.id", ondelete="CASCADE"))
    song_id = Column(UUID(as_uuid=False), ForeignKey("songs.id", ondelete="CASCADE"))
    order_idx = Column(Integer, default=0)
    added_at = Column(DateTime, default=datetime.utcnow)

    playlist = relationship("Playlist", back_populates="songs")
    song = relationship("Song", back_populates="playlist_songs")


# ─── Sheet ────────────────────────────────────────────────
class Sheet(Base):
    __tablename__ = "sheets"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String(300), nullable=False, index=True)
    song_id = Column(UUID(as_uuid=False), ForeignKey("songs.id"), nullable=True)
    uploader_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    category = Column(SAEnum(SheetCategory), default=SheetCategory.numbered)
    file_urls = Column(JSON, default=list)  # [{"url": "...", "type": "image/png"}]
    status = Column(SAEnum(SheetStatus), default=SheetStatus.pending)
    reject_reason = Column(Text, nullable=True)
    view_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    song = relationship("Song", back_populates="sheets")
    uploader = relationship("User", back_populates="sheets")


# ─── Video ────────────────────────────────────────────────
class Video(Base):
    __tablename__ = "videos"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String(300), nullable=False, index=True)
    artist_id = Column(UUID(as_uuid=False), ForeignKey("artists.id"), nullable=True)
    category = Column(String(100), nullable=True)  # 赞美会/赞美舞蹈/经典圣诗/现场Live/灵修音乐/字幕投影
    video_url = Column(String(500), nullable=True)
    embed_url = Column(String(500), nullable=True)  # 外链嵌入
    thumbnail_url = Column(String(500), nullable=True)
    duration = Column(Integer, nullable=True)  # seconds
    view_count = Column(Integer, default=0)
    recommend_weight = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    artist = relationship("Artist", back_populates="videos")


# ─── UserFavorite ──────────────────────────────────────────
class UserFavorite(Base):
    __tablename__ = "user_favorites"
    __table_args__ = (UniqueConstraint("user_id", "target_type", "target_id"),)

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"))
    target_type = Column(String(20), nullable=False)  # song/album/sheet/playlist
    target_id = Column(UUID(as_uuid=False), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="favorites")


# ─── PlayHistory ──────────────────────────────────────────
class PlayHistory(Base):
    __tablename__ = "play_history"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"))
    song_id = Column(UUID(as_uuid=False), ForeignKey("songs.id", ondelete="CASCADE"))
    played_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="play_history")


# ─── Feedback ─────────────────────────────────────────────
class Feedback(Base):
    __tablename__ = "feedbacks"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    feedback_type = Column(String(50), nullable=False)  # bug/suggestion/lyrics_error/other
    content = Column(Text, nullable=False)
    contact = Column(String(200), nullable=True)
    target_type = Column(String(50), nullable=True)  # song/sheet/playlist
    target_id = Column(UUID(as_uuid=False), nullable=True)
    original_text = Column(Text, nullable=True)  # 原歌词（纠错用）
    corrected_text = Column(Text, nullable=True)  # 修正后（纠错用）
    status = Column(String(20), default="pending")  # pending/resolved/rejected
    created_at = Column(DateTime, default=datetime.utcnow)


# ─── OperationLog ─────────────────────────────────────────
class OperationLog(Base):
    __tablename__ = "operation_logs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    operator_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)  # create_song / approve_sheet / ban_user ...
    target_type = Column(String(50), nullable=True)
    target_id = Column(UUID(as_uuid=False), nullable=True)
    detail = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

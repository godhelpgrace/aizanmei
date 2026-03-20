"""FastAPI 应用入口"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import socket
from app.core.config import settings
from app.storage.minio_client import ensure_buckets

# 路由
from app.api.v1 import auth, songs, albums, artists, playlists, sheets, videos, favorites
from app.api.v1 import upload, search, rankings, home, users, feedback
from app.api.admin import admin_main


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 启动阶段不阻塞等待 MinIO，避免服务卡死
    # 需要使用上传功能时再由接口侧按需初始化/重试
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册所有路由
app.include_router(auth.router,       prefix="/api/v1")
app.include_router(songs.router,      prefix="/api/v1")
app.include_router(albums.router,     prefix="/api/v1")
app.include_router(artists.router,    prefix="/api/v1")
app.include_router(playlists.router,  prefix="/api/v1")
app.include_router(sheets.router,     prefix="/api/v1")
app.include_router(videos.router,     prefix="/api/v1")
app.include_router(favorites.router,  prefix="/api/v1")
app.include_router(upload.router,     prefix="/api/v1")
app.include_router(search.router,     prefix="/api/v1")
app.include_router(rankings.router,   prefix="/api/v1")
app.include_router(home.router,       prefix="/api/v1")
app.include_router(users.router,      prefix="/api/v1")
app.include_router(feedback.router,   prefix="/api/v1")
app.include_router(admin_main.router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"message": "爱赞美 API", "docs": "/docs"}


@app.get("/health")
async def health():
    return {"status": "ok"}

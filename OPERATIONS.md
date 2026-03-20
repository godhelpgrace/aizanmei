# 爱赞美平台 — 操作手册

> 基督徒音乐平台，提供赞美诗、圣乐歌谱、敬拜视频的全栈管理系统。

---

## 目录

1. [账号密码一览](#1-账号密码一览)
2. [服务地址](#2-服务地址)
3. [启动与管理](#3-启动与管理)
4. [Adminer 数据库管理](#4-adminer-数据库管理)
5. [MinIO 对象存储管理](#5-minio-对象存储管理)
6. [API 使用指南](#6-api-使用指南)
7. [管理员接口详解](#7-管理员接口详解)
8. [常见操作示例](#8-常见操作示例)
9. [初始化管理员](#9-初始化管理员)
10. [生产环境配置](#10-生产环境配置)

---

## 1. 账号密码一览

| 服务 | 用户名 | 密码 | 备注 |
|------|--------|------|------|
| **前端管理员登录（用户名）** | `admin` | `Admin@2024!` | 登录 http://localhost:3000/login，用户名字段填 `admin` |
| **前端管理员登录（邮箱）** | `admin@aizanmei.com` | `Admin@2024!` | 用户名字段也可填邮箱 |
| **API Swagger UI** | *(无需登录)* | — | http://localhost:8002/docs |
| **PostgreSQL 数据库** | `aizanmei` | `aizanmei123` | 数据库名：`aizanmei` |
| **Adminer 管理界面** | `aizanmei` | `aizanmei123` | 系统选 `PostgreSQL`，主机 `db` |
| **MinIO 对象存储** | `minioadmin` | `minioadmin` | http://localhost:9001 |
| **Redis** | *(无密码)* | — | localhost:6379 |

> ⚠️ 生产环境请务必修改所有默认密码！参见 [第 10 节](#10-生产环境配置)

---

## 2. 服务地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 🌐 前端网站 | http://localhost:3000 | Next.js 主界面 |
| ⚡ 后端 API | http://localhost:8002 | FastAPI 服务 |
| 📖 API 文档 | http://localhost:8002/docs | Swagger UI（可交互测试） |
| 📘 API Redoc | http://localhost:8002/redoc | 只读文档 |
| 🗄️ Adminer | http://localhost:8080 | 图形化数据库管理 |
| 📦 MinIO 控制台 | http://localhost:9001 | 对象存储管理 |
| 🔌 MinIO API | http://localhost:9000 | S3 兼容接口 |
| 🐘 PostgreSQL | localhost:5432 | 直连数据库 |
| 🔴 Redis | localhost:6379 | 缓存服务 |

---

## 3. 启动与管理

项目提供 `manage.sh` 脚本进行统一管理：

```bash
# 一键启动所有服务
./manage.sh start

# 查看所有服务状态
./manage.sh status

# 启动前自检（推荐）
./manage.sh doctor

# 如需调整端口/账号/密钥，统一修改
vim runtime.env

# 停止所有服务
./manage.sh stop

# 重启所有服务
./manage.sh restart

# 查看日志
./manage.sh logs backend     # 后端日志
./manage.sh logs frontend    # 前端日志
./manage.sh logs all         # 所有日志

# 单独管理后端/前端
./manage.sh start:backend
./manage.sh start:frontend
./manage.sh stop:backend
./manage.sh stop:frontend
./manage.sh restart:backend
./manage.sh restart:frontend

# 执行数据库迁移
./manage.sh migrate
```

### Docker 服务管理

```bash
# 启动 Docker 服务（PostgreSQL, Redis, MinIO, Adminer）
docker-compose -p aizanmei up -d

# 查看 Docker 容器状态
docker-compose -p aizanmei ps

# 停止 Docker 服务
docker-compose -p aizanmei down

# 查看 Docker 日志
docker-compose -p aizanmei logs -f postgres
docker-compose -p aizanmei logs -f redis
```

---

## 4. Adminer 数据库管理

访问 http://localhost:8080，填写以下信息：

| 字段 | 值 |
|------|----|
| 系统 | `PostgreSQL` |
| 服务器 | `db` |
| 用户名 | `aizanmei` |
| 密码 | `aizanmei123` |
| 数据库 | `aizanmei` |

### 主要数据表

| 表名 | 说明 |
|------|------|
| `users` | 用户账号（role: user/editor/admin） |
| `songs` | 歌曲（含歌词 LRC、歌词文本） |
| `albums` | 专辑 |
| `artists` | 歌手/艺术家 |
| `sheets` | 歌谱（PDF/图片） |
| `videos` | 视频 |
| `playlists` | 歌单/播放列表 |
| `playlist_songs` | 歌单-歌曲关联 |
| `user_favorites` | 用户收藏 |
| `play_history` | 播放历史 |
| `feedbacks` | 用户反馈 |
| `operation_logs` | 操作日志 |

---

## 5. MinIO 对象存储管理

访问 http://localhost:9001，登录后可管理文件存储桶。

**默认存储桶**：`aizanmei-media`

| 文件类型 | 存储路径前缀 |
|----------|-------------|
| 歌曲音频 | `songs/audio/` |
| 专辑封面 | `albums/covers/` |
| 歌手头像 | `artists/avatars/` |
| 歌谱文件 | `sheets/` |
| 视频文件 | `videos/` |
| 用户头像 | `users/avatars/` |

---

## 6. API 使用指南

### 6.1 认证流程

所有需要登录的接口均使用 **JWT Bearer Token**。

#### 注册新用户

```bash
curl -X POST http://localhost:8002/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "MyPass@123"
  }'
```

#### 登录获取 Token

```bash
curl -X POST http://localhost:8002/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "Admin@2024!"
  }'
```

响应示例：
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

#### 使用 Token 调用接口

```bash
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl http://localhost:8002/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
```

#### 刷新 Token

```bash
curl -X POST http://localhost:8002/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "your_refresh_token_here"}'
```

---

### 6.2 歌曲接口

#### 获取歌曲列表

```bash
# 基础分页
curl "http://localhost:8002/api/v1/songs?skip=0&limit=20"

# 按语言筛选 (mandarin/cantonese/english/other)
curl "http://localhost:8002/api/v1/songs?language=mandarin&limit=10"

# 按流派筛选
curl "http://localhost:8002/api/v1/songs?genre=worship&limit=10"

# 搜索
curl "http://localhost:8002/api/v1/songs?q=赞美&limit=10"
```

响应结构：
```json
{
  "items": [
    {
      "id": "uuid",
      "title": "歌曲名",
      "artist_name": "歌手",
      "album_title": "专辑名",
      "cover_url": "https://...",
      "audio_url": "https://...",
      "duration": 240,
      "play_count": 1024,
      "language": "mandarin",
      "genre": "worship"
    }
  ],
  "meta": { "total": 100, "skip": 0, "limit": 20, "has_more": true }
}
```

#### 获取单首歌曲详情

```bash
curl "http://localhost:8002/api/v1/songs/{song_id}"
```

#### 获取歌词（LRC 格式）

```bash
curl "http://localhost:8002/api/v1/songs/{song_id}/lyrics-text"
```

#### 记录播放历史（需登录）

```bash
curl -X POST "http://localhost:8002/api/v1/songs/{song_id}/play" \
  -H "Authorization: Bearer $TOKEN"
```

#### 收藏/取消收藏（需登录）

```bash
# 收藏
curl -X POST "http://localhost:8002/api/v1/songs/{song_id}/favorite" \
  -H "Authorization: Bearer $TOKEN"

# 取消收藏
curl -X DELETE "http://localhost:8002/api/v1/songs/{song_id}/favorite" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 6.3 专辑接口

```bash
# 获取专辑列表
curl "http://localhost:8002/api/v1/albums?skip=0&limit=20"

# 获取专辑详情
curl "http://localhost:8002/api/v1/albums/{album_id}"

# 获取专辑歌曲
curl "http://localhost:8002/api/v1/albums/{album_id}/songs"
```

---

### 6.4 歌手/艺术家接口

```bash
# 获取歌手列表
curl "http://localhost:8002/api/v1/artists?skip=0&limit=20"

# 获取歌手详情
curl "http://localhost:8002/api/v1/artists/{artist_id}"

# 获取歌手的歌曲
curl "http://localhost:8002/api/v1/artists/{artist_id}/songs"
```

---

### 6.5 歌单接口

```bash
# 获取公开歌单列表
curl "http://localhost:8002/api/v1/playlists?skip=0&limit=20"

# 获取歌单详情
curl "http://localhost:8002/api/v1/playlists/{playlist_id}"

# 创建歌单（需登录）
curl -X POST "http://localhost:8002/api/v1/playlists" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "我的歌单", "description": "个人收藏", "is_official": false}'

# 添加歌曲到歌单（需登录）
curl -X POST "http://localhost:8002/api/v1/playlists/{playlist_id}/songs" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"song_id": "song-uuid-here"}'
```

---

### 6.6 歌谱接口

```bash
# 获取歌谱列表
curl "http://localhost:8002/api/v1/sheets?skip=0&limit=20"

# 按调号筛选 (C/D/E/F/G/A/B)
curl "http://localhost:8002/api/v1/sheets?key=C"

# 按类型筛选 (numbered/staff/chord/other)
curl "http://localhost:8002/api/v1/sheets?sheet_type=numbered"

# 获取歌谱详情
curl "http://localhost:8002/api/v1/sheets/{sheet_id}"
```

---

### 6.7 视频接口

```bash
# 获取视频列表
curl "http://localhost:8002/api/v1/videos?skip=0&limit=20"

# 获取视频详情
curl "http://localhost:8002/api/v1/videos/{video_id}"
```

---

### 6.8 排行榜接口

```bash
# 今日排行
curl "http://localhost:8002/api/v1/rankings/songs/today"

# 本周排行
curl "http://localhost:8002/api/v1/rankings/songs/week"

# 总榜
curl "http://localhost:8002/api/v1/rankings/songs/all"

# 最新歌曲
curl "http://localhost:8002/api/v1/rankings/songs/new"

# 专辑榜
curl "http://localhost:8002/api/v1/rankings/albums"

# 艺术家榜
curl "http://localhost:8002/api/v1/rankings/artists"
```

---

### 6.9 首页数据接口

```bash
# 获取首页聚合数据（新歌、排行、专辑、艺术家、歌单）
curl "http://localhost:8002/api/v1/home"
```

响应结构：
```json
{
  "new_songs": [...],
  "rankings": [...],
  "albums": [...],
  "artists": [...],
  "playlists": [...]
}
```

---

### 6.10 搜索接口

```bash
# 全局搜索
curl "http://localhost:8002/api/v1/search?q=赞美主&skip=0&limit=20"

# 搜索指定类型 (song/album/artist/sheet/video)
curl "http://localhost:8002/api/v1/search?q=赞美&type=song"
```

---

### 6.11 文件上传接口（需登录）

#### 上传音频文件

```bash
curl -X POST "http://localhost:8002/api/v1/upload/audio" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/song.mp3"
```

#### 上传图片（封面/头像）

```bash
curl -X POST "http://localhost:8002/api/v1/upload/image" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/cover.jpg"
```

#### 上传歌谱文件（PDF/图片）

```bash
curl -X POST "http://localhost:8002/api/v1/upload/sheet" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/sheet.pdf"
```

#### 上传视频文件

```bash
curl -X POST "http://localhost:8002/api/v1/upload/video" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/video.mp4"
```

---

### 6.12 用户相关接口

```bash
# 获取当前用户信息
curl "http://localhost:8002/api/v1/users/me" \
  -H "Authorization: Bearer $TOKEN"

# 更新用户信息
curl -X PATCH "http://localhost:8002/api/v1/users/me" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email": "new@example.com"}'

# 获取收藏列表
curl "http://localhost:8002/api/v1/users/me/favorites" \
  -H "Authorization: Bearer $TOKEN"

# 获取播放历史
curl "http://localhost:8002/api/v1/users/me/history" \
  -H "Authorization: Bearer $TOKEN"

# 获取我的歌单
curl "http://localhost:8002/api/v1/users/me/playlists" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 7. 管理员接口详解

> 所有管理员接口需要 `admin` 角色的 JWT Token。

### 7.1 获取管理员 Token

```bash
curl -X POST http://localhost:8002/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "Admin@2024!"}'

# 保存 token
export ADMIN_TOKEN="your_access_token_here"
```

---

### 7.2 用户管理

```bash
# 获取所有用户（带分页）
curl "http://localhost:8002/api/admin/users?skip=0&limit=20" \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 获取特定用户
curl "http://localhost:8002/api/admin/users/{user_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 更新用户角色
curl -X PATCH "http://localhost:8002/api/admin/users/{user_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role": "editor"}'   # user | editor | admin

# 禁用/启用用户
curl -X PATCH "http://localhost:8002/api/admin/users/{user_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"is_active": false}'
```

---

### 7.3 歌曲管理（Admin CRUD）

```bash
# 创建歌曲
curl -X POST "http://localhost:8002/api/admin/songs" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "奇异恩典",
    "artist_id": "artist-uuid",
    "album_id": "album-uuid",
    "audio_url": "https://minio/songs/amazing-grace.mp3",
    "cover_url": "https://minio/covers/amazing-grace.jpg",
    "duration": 240,
    "language": "mandarin",
    "genre": "hymn",
    "lyrics_lrc": "[00:00.00] ...",
    "lyrics_text": "奇异恩典..."
  }'

# 更新歌曲
curl -X PATCH "http://localhost:8002/api/admin/songs/{song_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "新标题", "is_active": true}'

# 删除歌曲
curl -X DELETE "http://localhost:8002/api/admin/songs/{song_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

### 7.4 专辑管理

```bash
# 创建专辑
curl -X POST "http://localhost:8002/api/admin/albums" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "专辑名称",
    "artist_id": "artist-uuid",
    "cover_url": "https://...",
    "release_date": "2024-01-01",
    "description": "专辑简介"
  }'

# 更新专辑
curl -X PATCH "http://localhost:8002/api/admin/albums/{album_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "新专辑名", "is_active": true}'

# 删除专辑
curl -X DELETE "http://localhost:8002/api/admin/albums/{album_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

### 7.5 歌手管理

```bash
# 创建歌手
curl -X POST "http://localhost:8002/api/admin/artists" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "歌手名",
    "avatar_url": "https://...",
    "bio": "简介",
    "recommend_weight": 100
  }'

# 更新歌手
curl -X PATCH "http://localhost:8002/api/admin/artists/{artist_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"recommend_weight": 200}'

# 删除歌手
curl -X DELETE "http://localhost:8002/api/admin/artists/{artist_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

### 7.6 歌单管理

```bash
# 创建官方歌单
curl -X POST "http://localhost:8002/api/admin/playlists" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "敬拜精选",
    "description": "精心策划的敬拜歌单",
    "cover_url": "https://...",
    "is_official": true,
    "is_active": true
  }'

# 更新歌单
curl -X PATCH "http://localhost:8002/api/admin/playlists/{playlist_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "新歌单名", "is_active": true}'
```

---

### 7.7 歌谱管理

```bash
# 创建歌谱
curl -X POST "http://localhost:8002/api/admin/sheets" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "song_id": "song-uuid",
    "file_url": "https://minio/sheets/song.pdf",
    "sheet_type": "numbered",
    "key": "C",
    "time_signature": "4/4",
    "description": "简谱C调"
  }'
```

---

### 7.8 视频管理

```bash
# 创建视频
curl -X POST "http://localhost:8002/api/admin/videos" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "视频标题",
    "song_id": "song-uuid",
    "video_url": "https://minio/videos/worship.mp4",
    "thumbnail_url": "https://...",
    "duration": 300,
    "description": "视频简介"
  }'
```

---

### 7.9 用户反馈管理

```bash
# 获取所有反馈
curl "http://localhost:8002/api/admin/feedbacks?status=pending&skip=0&limit=20" \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 处理反馈
curl -X PATCH "http://localhost:8002/api/admin/feedbacks/{feedback_id}" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "resolved", "reply": "感谢您的反馈，已处理。"}'
```

---

### 7.10 操作日志

```bash
# 查看操作日志
curl "http://localhost:8002/api/admin/logs?skip=0&limit=50" \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 按操作类型筛选
curl "http://localhost:8002/api/admin/logs?action=delete&skip=0&limit=20" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 8. 常见操作示例

### 添加一首新歌（完整流程）

```bash
# Step 1: 登录
TOKEN=$(curl -s -X POST http://localhost:8002/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@2024!"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# Step 2: 上传音频
AUDIO_URL=$(curl -s -X POST http://localhost:8002/api/v1/upload/audio \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@./song.mp3" | python3 -c "import sys,json; print(json.load(sys.stdin)['url'])")

# Step 3: 上传封面
COVER_URL=$(curl -s -X POST http://localhost:8002/api/v1/upload/image \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@./cover.jpg" | python3 -c "import sys,json; print(json.load(sys.stdin)['url'])")

# Step 4: 创建歌曲条目
curl -X POST http://localhost:8002/api/admin/songs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"奇异恩典\",
    \"audio_url\": \"$AUDIO_URL\",
    \"cover_url\": \"$COVER_URL\",
    \"language\": \"mandarin\",
    \"genre\": \"hymn\"
  }"
```

---

### 使用 Python 调用 API

```python
import httpx

BASE = "http://localhost:8002"

# 登录
resp = httpx.post(f"{BASE}/api/v1/auth/login", json={
    "username": "admin",
    "password": "Admin@2024!"
})
token = resp.json()["access_token"]
headers = {"Authorization": f"Bearer {token}"}

# 获取歌曲列表
songs = httpx.get(f"{BASE}/api/v1/songs", params={"limit": 10}).json()
print(songs["items"])

# 创建歌手
artist = httpx.post(f"{BASE}/api/admin/artists", headers=headers, json={
    "name": "约翰·牛顿",
    "bio": "《奇异恩典》作者",
    "recommend_weight": 100
}).json()
print(artist)
```

---

## 9. 初始化管理员

如果管理员账号不存在，运行以下命令创建：

```bash
cd backend
source venv/bin/activate
python create_admin.py
```

自定义管理员信息：

```bash
ADMIN_USERNAME=myadmin \
ADMIN_EMAIL=myadmin@church.com \
ADMIN_PASSWORD=SecurePass@2024 \
python create_admin.py
```

---

## 10. 生产环境配置

### 修改环境变量

编辑 `docker-compose.yml` 或创建 `.env` 文件：

```env
# 数据库（务必修改密码）
POSTGRES_PASSWORD=your_strong_db_password

# MinIO（务必修改）
MINIO_ROOT_USER=your_minio_user
MINIO_ROOT_PASSWORD=your_strong_minio_password

# JWT 密钥（务必修改，使用随机字符串）
SECRET_KEY=your-256-bit-random-secret-key-here
REFRESH_SECRET_KEY=your-256-bit-refresh-secret-key

# CORS
FRONTEND_URL=https://your-domain.com
```

生成安全随机密钥：

```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

### Nginx 配置

生产环境通过 Nginx 统一代理，修改 `nginx/nginx.conf` 中的 `server_name`：

```nginx
server_name your-domain.com;
```

---

## 11. 角色权限说明

| 功能 | 游客 | user | editor | admin |
|------|------|------|--------|-------|
| 浏览歌曲/专辑/歌手 | ✅ | ✅ | ✅ | ✅ |
| 播放歌曲 | ✅ | ✅ | ✅ | ✅ |
| 收藏/历史 | ❌ | ✅ | ✅ | ✅ |
| 创建歌单 | ❌ | ✅ | ✅ | ✅ |
| 上传文件 | ❌ | ✅ | ✅ | ✅ |
| 提交反馈 | ❌ | ✅ | ✅ | ✅ |
| 创建歌曲/专辑 | ❌ | ❌ | ✅ | ✅ |
| 删除内容 | ❌ | ❌ | ❌ | ✅ |
| 管理用户 | ❌ | ❌ | ❌ | ✅ |
| 查看操作日志 | ❌ | ❌ | ❌ | ✅ |
| 处理反馈 | ❌ | ❌ | ❌ | ✅ |

# 爱赞美 — 基督教诗歌资源平台

前后端分离的全栈音乐管理平台，包含歌词/歌谱演示、音频播放、上传管理、Admin 后台等完整功能。

## 技术栈

| 层       | 技术                                                      |
|----------|-----------------------------------------------------------|
| 前端     | Next.js 14 (App Router)、TypeScript、Tailwind CSS、Zustand |
| 后端     | FastAPI、SQLAlchemy (async)、Pydantic v2                  |
| 数据库   | PostgreSQL 15                                             |
| 缓存     | Redis 7                                                   |
| 文件存储 | MinIO (S3 兼容)                                           |
| 反向代理 | Nginx                                                     |
| 容器化   | Docker Compose                                            |

---

## 快速启动（推荐）

### 1. 克隆并配置环境变量

```bash
git clone <repo-url>
cd 爱赞美

cp backend/.env.example backend/.env
# 按需修改 backend/.env 中的密钥

# 统一运行配置（端口/账号/密钥）
vim runtime.env
```

### 2. 一键启动所有服务

```bash
# 添加执行权限（首次）
chmod +x manage.sh

# 启动 Docker 基础服务 + 后端 + 前端
./manage.sh start
```

### 3. 首次初始化数据库

```bash
./manage.sh migrate
```

---

## 部署入口

- 部署说明文档：见 [DEPLOY.md](DEPLOY.md)
- 一键部署脚本：`./deploy.sh deploy`
- 部署前检查：`./deploy.sh doctor`
- 统一配置文件：`runtime.env`（端口与关键配置一处修改）
- 首次部署建议：`cp runtime.env.example runtime.env`

---

## 管理脚本 manage.sh

```
用法：  ./manage.sh <命令>
```

| 命令                  | 说明                                     |
|-----------------------|------------------------------------------|
| `start`               | 启动全部服务（Docker + 后端 + 前端）     |
| `stop`                | 停止全部服务                             |
| `restart`             | 重启全部服务                             |
| `status`              | 查看各服务运行状态及访问地址             |
| `doctor`              | 启动前环境自检与常见问题排查             |
| `logs`                | 同时追踪后端与前端日志（Ctrl+C 退出）    |
| `logs backend`        | 仅看后端日志                             |
| `logs frontend`       | 仅看前端日志                             |
| `migrate`             | 执行 Alembic 数据库迁移                  |
| `start:backend`       | 仅启动后端                               |
| `start:frontend`      | 仅启动前端                               |
| `stop:backend`        | 仅停止后端                               |
| `stop:frontend`       | 仅停止前端                               |
| `restart:backend`     | 仅重启后端                               |
| `restart:frontend`    | 仅重启前端                               |

> 日志位于 `.logs/`，PID 文件位于 `.pids/`

各服务地址（`./manage.sh status` 可实时查看）：

| 服务          | 地址                           |
|---------------|--------------------------------|
| 前端          | http://localhost:3000          |
| 后端 API      | http://localhost:8002          |
| API 文档      | http://localhost:8002/docs     |
| MinIO 控制台  | http://localhost:9001          |
| Adminer       | http://localhost:8080          |
| Nginx         | http://localhost:80            |

---

## 本地手动开发模式

### 前提条件

- Python 3.11+
- Node.js 20+
- Docker（运行 PostgreSQL / Redis / MinIO）

### 后端

```bash
# 启动基础服务
docker-compose -p aizanmei up -d postgres redis minio adminer

cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env

# 数据库迁移
alembic upgrade head

# 启动开发服务器
uvicorn app.main:app --reload --port 8002
```

### 前端

```bash
cd frontend
npm install
npm run dev          # 默认端口 3000
```

---

## 主要功能

- **音乐播放**：全局底部播放器，支持 LRC 同步歌词、播放队列、随机/循环
- **演示模式**：全屏歌谱/歌词展示，键盘（翻页笔）控制，多首歌曲切换
- **批量上传**：拖拽上传，按文件名自动匹配音频/歌词/歌谱/视频
- **亮/暗主题**：一键切换，金色品牌色 `#C9A84C`
- **管理后台**：歌曲/专辑/视频/歌单管理，用户管理，歌谱审核，Adminer 数据库管理
- **搜索**：全文搜索歌曲、专辑、歌手、歌谱

---

## 目录结构

```
.
├── backend/               # FastAPI 后端
│   ├── app/
│   │   ├── api/           # 路由（v1/ + admin/）
│   │   ├── core/          # 配置、数据库、安全、Redis
│   │   ├── models/        # SQLAlchemy ORM 模型
│   │   ├── schemas/       # Pydantic 数据模型
│   │   └── storage/       # MinIO 封装
│   └── alembic/           # 数据库迁移
├── frontend/              # Next.js 前端
│   └── src/
│       ├── app/           # App Router 页面
│       ├── components/    # 复用组件
│       ├── lib/           # 工具函数
│       └── stores/        # Zustand 状态
├── nginx/nginx.conf       # Nginx 配置
└── docker-compose.yml
```

---

## API 文档

后端启动后访问：

- Swagger UI: http://localhost:8002/docs
- ReDoc: http://localhost:8002/redoc

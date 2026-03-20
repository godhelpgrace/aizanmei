# AGENTS.md — 爱赞美平台开发指南

本文件供 AI 代理（Agent）使用，包含项目结构、命令、代码规范等关键信息。

---

## 1. 项目概述

| 项目 | 技术栈 |
|------|--------|
| 前端 | Next.js 14 (App Router), TypeScript, Tailwind CSS, Zustand |
| 后端 | FastAPI, SQLAlchemy (async), Pydantic v2, Alembic |
| 数据库 | PostgreSQL 15 |
| 缓存 | Redis 7 |
| 文件存储 | MinIO (S3 兼容) |
| 容器化 | Docker Compose |

### 服务地址

| 服务 | 地址 |
|------|------|
| 前端 | http://localhost:3000 |
| 后端 API | http://localhost:8002 |
| API 文档 | http://localhost:8002/docs |
| MinIO | http://localhost:9001 |

---

## 2. 构建测试//运行命令

### 前端 (frontend/)

```bash
cd frontend

# 安装依赖
npm install

# 开发模式
npm run dev

# 生产构建
npm run build
npm run start

# 代码检查
npm run lint

# 运行单个测试 (需先安装 jest/其他测试框架)
# npm run test -- --testPathPattern=specific-test
```

### 后端 (backend/)

```bash
cd backend

# 创建虚拟环境 (首次)
python -m venv venv && source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env

# 数据库迁移
alembic upgrade head

# 开发服务器
uvicorn app.main:app --reload --port 8002

# 运行测试 (需安装 pytest)
pytest
pytest tests/test_file.py::test_function  # 单个测试
pytest -k "test_name_pattern"              # 按名称过滤
```

### 管理脚本 (项目根目录)

```bash
# 启动所有服务 (Docker + 后端 + 前端)
./manage.sh start

# 停止/重启
./manage.sh stop
./manage.sh restart

# 查看状态
./manage.sh status

# 查看日志
./manage.sh logs backend
./manage.sh logs frontend
./manage.sh logs

# 执行数据库迁移
./manage.sh migrate
```

---

## 3. 代码风格指南

### 通用规范

- **语言**: 简体中文为主 (代码注释、API 文档、用户界面)
- **编码**: UTF-8
- **行尾**: LF

### Frontend (TypeScript/React)

#### 目录结构

```
frontend/src/
├── app/           # Next.js App Router 页面
├── components/    # 复用组件 (按功能分组: player/, songs/, ui/, layout/)
├── lib/           # 工具函数 (api.ts, parseLrc.ts, fullscreen.ts)
├── stores/        # Zustand 状态管理
```

#### 命名约定

- 组件文件: `PascalCase` (如 `SongList.tsx`, `Player.tsx`)
- 工具/类型文件: `camelCase` (如 `api.ts`, `parseLrc.ts`)
- React 组件: `PascalCase`
- Hooks: `camelCase` 以 `use` 开头 (如 `usePlayer`, `useAuth`)
- Zustand stores: `camelCase` 以 `Store` 结尾 (如 `playerStore.ts`)

#### 导入顺序

1. React/Next.js 内置 (`react`, `next`)
2. 第三方库 (`lucide-react`, `recharts`)
3. 本地组件 (`@/components/...`)
4. 本地工具/类型 (`@/lib/...`, `@/stores/...`)

```typescript
import { useState, useEffect } from 'react';
import { Play, Pause } from 'lucide-react';
import { SongList } from '@/components/songs/SongList';
import { usePlayerStore } from '@/stores/playerStore';
import { api } from '@/lib/api';
```

#### 组件规范

- 使用函数式组件 + TypeScript 接口
- 使用 Tailwind CSS 进行样式设计
- 使用 `clsx` + `tailwind-merge` 处理 className 组合
- Props 必须显式类型声明

```typescript
interface ButtonProps {
  variant?: 'primary' | 'secondary';
  children: React.ReactNode;
  onClick?: () => void;
}

export function Button({ variant = 'primary', children, onClick }: ButtonProps) {
  return (
    <button
      className={cn('px-4 py-2 rounded', variant === 'primary' && 'bg-primary')}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
```

#### 状态管理

- 使用 Zustand 进行全局状态管理
- 使用 SWR 进行服务端状态/数据获取
- 组件内部使用 `useState`

---

### Backend (Python/FastAPI)

#### 目录结构

```
backend/
├── app/
│   ├── api/
│   │   ├── v1/          # API v1 路由
│   │   └── admin/       # 管理员 API
│   ├── core/            # 配置、安全、数据库、Redis
│   ├── models/          # SQLAlchemy ORM 模型
│   ├── schemas/         # Pydantic 数据模型
│   └── storage/         # MinIO 封装
├── alembic/             # 数据库迁移
└── requirements.txt
```

#### 命名约定

- 文件: `snake_case` (如 `auth.py`, `songs.py`)
- 类: `PascalCase` (如 `User`, `SongResponse`)
- 函数/变量: `snake_case` (如 `get_user`, `current_user`)
- 常量: `UPPER_SNAKE_CASE`

#### 导入顺序

1. Python 内置 (`typing`, `functools`)
2. 第三方库 (`fastapi`, `sqlalchemy`, `pydantic`)
3. 本地模块 (`app.core`, `app.models`, `app.schemas`)

```python
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.models import User
from app.schemas.schemas import UserCreate, UserResponse
```

#### 类型提示

- 必须使用 Pydantic 模型定义请求/响应
- 函数参数和返回值必须标注类型
- 使用 `Optional`, `List`, `Dict` 等泛型

```python
from pydantic import BaseModel

class SongBase(BaseModel):
    title: str
    artist_id: Optional[str] = None

class SongCreate(SongBase):
    pass

class SongResponse(SongBase):
    id: str
    play_count: int = 0

    class Config:
        from_attributes = True
```

#### 数据库模型

- 使用 SQLAlchemy async 模型
- 异步操作需使用 `async for` / `await`

```python
from sqlalchemy import Column, String, Integer
from sqlalchemy.orm import DeclarativeBase

class Base(DeclarativeBase):
    pass

class Song(Base):
    __tablename__ = "songs"
    
    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    play_count = Column(Integer, default=0)
```

#### 错误处理

- 使用 FastAPI 的 `HTTPException` 处理业务错误
- 统一错误响应格式

```python
from fastapi import HTTPException, status

@app.get("/songs/{song_id}")
async def get_song(song_id: str, db: AsyncSession = Depends(get_db)):
    song = await get_song_by_id(db, song_id)
    if not song:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="歌曲不存在")
    return song
```

#### 认证/授权

- 使用 JWT Bearer Token
- 依赖注入获取当前用户

```python
from app.core.deps import get_current_user

@app.get("/users/me")
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user
```

---

## 4. 数据库迁移 (Alembic)

```bash
# 创建新迁移
alembic revision --autogenerate -m "add_field"

# 执行迁移
alembic upgrade head

# 回滚
alembic downgrade -1
```

---

## 5. 常见任务示例

### 添加新 API 端点

1. 在 `backend/app/api/v1/` 下创建或编辑路由文件
2. 定义 Pydantic Schema (如需)
3. 实现业务逻辑
4. 注册路由到 `main.py`

### 添加新前端页面

1. 在 `frontend/src/app/` 下创建页面文件
2. 使用 Next.js App Router 约定
3. 使用 SWR 获取数据
4. 使用 Zustand 管理状态 (如需)

### 添加数据库模型

1. 在 `backend/app/models/models.py` 添加 SQLAlchemy 模型
2. 在 `backend/app/schemas/schemas.py` 添加 Pydantic Schema
3. 创建 Alembic 迁移
4. 编写对应的 API 端点

---

## 6. 注意事项

- 前端默认端口 `3000`，后端默认端口 `8002`
- 生产环境务必修改 `runtime.env` 中的默认密码
- JWT 密钥使用 `python3 -c "import secrets; print(secrets.token_hex(32))"` 生成
- 开发时使用 `manage.sh doctor` 检查环境

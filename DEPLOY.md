# 爱赞美部署手册（macOS / Linux）

本手册用于说明部署工作内容，以及如何使用一键脚本完成部署。

> 统一配置入口：项目根目录 `runtime.env`。端口、数据库账号、MinIO、API 地址等都在这一个文件中维护。

## 1. 部署工作说明

部署分为 5 个阶段：

1. **环境准备**：安装 Docker、Docker Compose、curl。
2. **端口与依赖检查**：确保关键端口未冲突（80/3000/5432/6379/8000/8080/9001）。
3. **容器构建与启动**：基于 `docker-compose.yml` 构建并启动全套服务。
4. **服务健康检查**：检查前端和后端是否可访问。
5. **数据库迁移**：在后端容器中执行 `alembic upgrade head`。

对应服务：

- 前端：Next.js（3000）
- 后端：FastAPI（8000）
- PostgreSQL（5432）
- Redis（6379）
- MinIO（9000/9001）
- Adminer（8080）
- Nginx（80）

---

## 2. 一键部署脚本

项目根目录已提供：`deploy.sh`

### 快速开始

```bash
# 首次执行
chmod +x deploy.sh

# 首次部署复制配置模板
cp runtime.env.example runtime.env

# 按需调整端口/账号/密钥
vim runtime.env

# 一键部署（默认命令）
./deploy.sh
# 或
./deploy.sh deploy
```

执行后会自动进行：

- 环境预检（OS、Docker、Compose、端口）
- 镜像构建与容器启动
- 后端/前端可达性验证
- 数据库迁移

---

## 3. macOS 部署准备

### 3.1 安装 Docker Desktop

- 官网安装 Docker Desktop（包含 Docker Compose）。
- 启动 Docker Desktop 后，确认命令可用：

```bash
docker --version
docker compose version
```

### 3.2 安装辅助命令（如缺失）

```bash
# Homebrew 未安装时请先安装 Homebrew
brew install curl
```

### 3.3 执行部署

```bash
./deploy.sh deploy
```

---

## 4. Linux 部署准备

以下示例以 Ubuntu/Debian 为主，CentOS/RHEL 可使用 `yum`/`dnf` 对应安装。

### 4.1 安装 Docker + Compose 插件

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-plugin curl

# 启动并设置开机启动
sudo systemctl enable --now docker

# （可选）将当前用户加入 docker 组，免 sudo
sudo usermod -aG docker $USER
# 重新登录后生效
```

### 4.2 执行部署

```bash
chmod +x deploy.sh
./deploy.sh deploy
```

---

## 5. 常用命令

```bash
# 环境检查
./deploy.sh doctor

# 启动 / 停止 / 重启
./deploy.sh start
./deploy.sh stop
./deploy.sh restart

# 查看状态
./deploy.sh status

# 查看全部日志
./deploy.sh logs

# 查看指定服务日志
./deploy.sh logs backend
./deploy.sh logs frontend
```

---

## 6. 部署完成后的访问地址

- 前端：http://localhost:3000
- 后端 API：http://localhost:8000
- Swagger：http://localhost:8000/docs
- Adminer：http://localhost:8080
- MinIO 控制台：http://localhost:9001
- Nginx：http://localhost:80

---

## 7. 常见问题排查

### 7.1 Docker 未启动

- macOS：打开 Docker Desktop。
- Linux：执行 `sudo systemctl start docker`。

### 7.2 端口冲突

先执行：

```bash
./deploy.sh doctor
```

若提示端口占用，可释放冲突进程后重新部署。

### 7.3 服务启动后不可访问

```bash
./deploy.sh status
./deploy.sh logs backend
./deploy.sh logs frontend
```

### 7.4 数据库迁移失败

```bash
./deploy.sh logs backend
```

确认 PostgreSQL 容器正常后重试：

```bash
./deploy.sh deploy
```

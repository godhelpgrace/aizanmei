#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.yml"
CONFIG_FILE="$ROOT_DIR/runtime.env"
PROJECT_NAME="aizanmei"

load_runtime_config() {
  if [[ -f "$CONFIG_FILE" ]]; then
    set -a
    # shellcheck source=/dev/null
    source "$CONFIG_FILE"
    set +a
  fi

  PROJECT_NAME="${COMPOSE_PROJECT:-$PROJECT_NAME}"
  FRONTEND_PORT="${FRONTEND_PORT:-3000}"
  BACKEND_PORT="${BACKEND_PORT:-8002}"
  NGINX_PORT="${NGINX_PORT:-80}"
  POSTGRES_PORT="${POSTGRES_PORT:-5432}"
  REDIS_PORT="${REDIS_PORT:-6379}"
  MINIO_CONSOLE_PORT="${MINIO_CONSOLE_PORT:-9001}"
  ADMINER_PORT="${ADMINER_PORT:-8080}"
}

load_runtime_config

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
RESET='\033[0m'

info()    { echo -e "${CYAN}[INFO]${RESET}  $*"; }
success() { echo -e "${GREEN}[OK]${RESET}    $*"; }
warn()    { echo -e "${YELLOW}[WARN]${RESET}  $*"; }
error()   { echo -e "${RED}[ERROR]${RESET} $*"; }

COMPOSE_CMD=()

command_exists() {
  command -v "$1" >/dev/null 2>&1
}

detect_os() {
  local os
  os="$(uname -s)"
  case "$os" in
    Darwin) echo "macOS" ;;
    Linux) echo "Linux" ;;
    *) echo "Unknown" ;;
  esac
}

setup_compose_cmd() {
  local env_args=()
  [[ -f "$CONFIG_FILE" ]] && env_args=(--env-file "$CONFIG_FILE")

  if docker compose version >/dev/null 2>&1; then
    COMPOSE_CMD=(docker compose "${env_args[@]}" -p "$PROJECT_NAME" -f "$COMPOSE_FILE")
    return
  fi

  if command_exists docker-compose; then
    COMPOSE_CMD=(docker-compose "${env_args[@]}" -p "$PROJECT_NAME" -f "$COMPOSE_FILE")
    return
  fi

  error "未检测到 Docker Compose（docker compose / docker-compose）"
  exit 1
}

check_docker() {
  require_command docker "请先安装 Docker（macOS: Docker Desktop；Linux: Docker Engine）"

  if ! docker info >/dev/null 2>&1; then
    error "Docker 未运行，请先启动 Docker 服务"
    exit 1
  fi

  setup_compose_cmd
}

require_command() {
  local cmd="$1"
  local hint="$2"
  if ! command_exists "$cmd"; then
    error "缺少命令: $cmd"
    warn "$hint"
    exit 1
  fi
}

check_port_usage() {
  local port="$1"
  local service="$2"

  if command_exists lsof; then
    if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
      warn "端口 $port 已被占用，可能影响 $service"
      lsof -nP -iTCP:"$port" -sTCP:LISTEN || true
    fi
    return
  fi

  if command_exists ss; then
    if ss -lnt 2>/dev/null | awk '{print $4}' | grep -E "[:.]$port$" >/dev/null; then
      warn "端口 $port 已被占用，可能影响 $service"
      ss -lnt 2>/dev/null | grep -E "[:.]$port[[:space:]]" || true
    fi
    return
  fi

  if command_exists netstat; then
    if netstat -an 2>/dev/null | grep -E "[\.:]${port}[[:space:]].*LISTEN" >/dev/null; then
      warn "端口 $port 已被占用，可能影响 $service"
      netstat -an 2>/dev/null | grep -E "[\.:]${port}[[:space:]].*LISTEN" || true
    fi
    return
  fi

  warn "未找到端口检测工具（lsof/ss/netstat），跳过端口占用检查"
}

wait_http() {
  local url="$1"
  local name="$2"
  local timeout="${3:-60}"
  local i=0

  until curl -fsS "$url" >/dev/null 2>&1; do
    i=$((i + 1))
    if [[ "$i" -ge "$timeout" ]]; then
      error "$name 健康检查超时: $url"
      return 1
    fi
    sleep 1
  done

  success "$name 可访问: $url"
}

run_migration() {
  info "执行数据库迁移（容器内 alembic upgrade head）…"
  local attempts=0
  local max_attempts=5

  until "${COMPOSE_CMD[@]}" exec -T backend alembic upgrade head; do
    attempts=$((attempts + 1))
    if [[ "$attempts" -ge "$max_attempts" ]]; then
      error "数据库迁移失败，请检查后端日志"
      return 1
    fi
    warn "迁移暂未成功，2 秒后重试（$attempts/$max_attempts）"
    sleep 2
  done

  success "数据库迁移完成"
}

show_endpoints() {
  echo ""
  echo -e "${BOLD}服务地址${RESET}"
  echo "  - 前端:        http://localhost:$FRONTEND_PORT"
  echo "  - 后端 API:    http://localhost:$BACKEND_PORT"
  echo "  - Swagger:     http://localhost:$BACKEND_PORT/docs"
  echo "  - Adminer:     http://localhost:$ADMINER_PORT"
  echo "  - MinIO 控制台: http://localhost:$MINIO_CONSOLE_PORT"
  echo "  - Nginx:       http://localhost:$NGINX_PORT"
  echo ""
}

doctor() {
  info "系统: $(detect_os)"
  require_command curl "请安装 curl（macOS 通常内置；Linux 可用 apt/yum 安装）"
  check_docker

  info "检查关键端口占用情况…"
  check_port_usage "$NGINX_PORT" nginx
  check_port_usage "$FRONTEND_PORT" frontend
  check_port_usage "$POSTGRES_PORT" postgres
  check_port_usage "$REDIS_PORT" redis
  check_port_usage "$BACKEND_PORT" backend
  check_port_usage "$ADMINER_PORT" adminer
  check_port_usage "$MINIO_CONSOLE_PORT" minio-console

  success "环境检查完成"
}

deploy() {
  doctor

  info "开始一键部署（构建并启动所有容器）…"
  "${COMPOSE_CMD[@]}" up -d --build

  wait_http "http://localhost:$BACKEND_PORT/docs" "后端 API" 120
  wait_http "http://localhost:$FRONTEND_PORT" "前端" 120

  run_migration

  success "一键部署完成"
  show_endpoints
}

start() {
  doctor
  info "启动服务…"
  "${COMPOSE_CMD[@]}" up -d
  success "服务已启动"
  show_endpoints
}

stop() {
  check_docker
  info "停止服务…"
  "${COMPOSE_CMD[@]}" down
  success "服务已停止"
}

restart() {
  check_docker
  info "重启服务…"
  "${COMPOSE_CMD[@]}" down
  "${COMPOSE_CMD[@]}" up -d --build
  success "服务已重启"
  show_endpoints
}

status() {
  check_docker
  "${COMPOSE_CMD[@]}" ps
}

logs() {
  check_docker
  local target="${2:-}"
  if [[ -n "$target" ]]; then
    "${COMPOSE_CMD[@]}" logs -f "$target"
  else
    "${COMPOSE_CMD[@]}" logs -f
  fi
}

help_msg() {
  cat <<'EOF'
用法: ./deploy.sh <命令>

命令:
  deploy            一键部署（预检 + 构建 + 启动 + 健康检查 + 迁移）
  doctor            部署前环境检查（macOS/Linux）
  start             启动已构建服务
  stop              停止并移除服务
  restart           重启并重新构建服务
  status            查看服务状态
  logs [service]    查看日志（可指定服务名）
  help              显示帮助

示例:
  ./deploy.sh deploy
  ./deploy.sh logs backend
EOF
}

main() {
  local cmd="${1:-deploy}"

  case "$cmd" in
    deploy) deploy ;;
    doctor) doctor ;;
    start) start ;;
    stop) stop ;;
    restart) restart ;;
    status) status ;;
    logs) logs "$@" ;;
    help|-h|--help) help_msg ;;
    *)
      error "未知命令: $cmd"
      help_msg
      exit 1
      ;;
  esac
}

main "$@"

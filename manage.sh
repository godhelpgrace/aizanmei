#!/usr/bin/env bash
# ============================================================
#  爱赞美 — 服务管理脚本
#  用法: ./manage.sh [start|stop|restart|status|logs|migrate]
# ============================================================

set -euo pipefail

# ─── 路径配置 ─────────────────────────────────────────────
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
CONFIG_FILE="$ROOT_DIR/runtime.env"
FRONTEND_ENV_LOCAL="$FRONTEND_DIR/.env.local"
VENV="$BACKEND_DIR/venv/bin/activate"
PID_DIR="$ROOT_DIR/.pids"
LOG_DIR="$ROOT_DIR/.logs"

load_runtime_config() {
  if [[ -f "$CONFIG_FILE" ]]; then
    set -a
    # shellcheck source=/dev/null
    source "$CONFIG_FILE"
    set +a
  fi

  BACKEND_PORT="${BACKEND_PORT:-8002}"
  FRONTEND_PORT="${FRONTEND_PORT:-3000}"
  ADMINER_PORT="${ADMINER_PORT:-8080}"
  MINIO_CONSOLE_PORT="${MINIO_CONSOLE_PORT:-9001}"
  POSTGRES_USER="${POSTGRES_USER:-aizanmei}"
  COMPOSE_PROJECT="${COMPOSE_PROJECT:-aizanmei}"
  FRONTEND_API_URL="${FRONTEND_API_URL:-http://localhost:$BACKEND_PORT}"
  BACKEND_DEBUG="${BACKEND_DEBUG:-false}"
}

load_runtime_config

# ─── 颜色 ─────────────────────────────────────────────────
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

# ─── 辅助 ─────────────────────────────────────────────────
mkdir -p "$PID_DIR" "$LOG_DIR"

pid_file() { echo "$PID_DIR/$1.pid"; }

is_running() {
  local pidfile
  pidfile="$(pid_file "$1")"
  [[ -f "$pidfile" ]] && kill -0 "$(cat "$pidfile")" 2>/dev/null
}

stop_process() {
  local name="$1"
  local pidfile
  pidfile="$(pid_file "$name")"
  if is_running "$name"; then
    kill "$(cat "$pidfile")" 2>/dev/null && rm -f "$pidfile"
    info "已停止 $name (PID $(cat "$pidfile" 2>/dev/null || echo '-'))"
  else
    rm -f "$pidfile"
    warn "$name 未在运行"
  fi
}

wait_for_port() {
  local port="$1"
  local name="$2"
  local max=30
  local i=0
  while ! curl -sf "http://localhost:$port" >/dev/null 2>&1; do
    sleep 1
    i=$((i+1))
    if [[ $i -ge $max ]]; then
      error "$name ($port 端口) 启动超时"
      return 1
    fi
  done
  success "$name 已就绪 → http://localhost:$port"
}

command_exists() {
  command -v "$1" >/dev/null 2>&1
}

compose_cmd() {
  local env_args=()
  [[ -f "$CONFIG_FILE" ]] && env_args=(--env-file "$CONFIG_FILE")

  if command_exists docker-compose; then
    docker-compose "${env_args[@]}" -p "$COMPOSE_PROJECT" -f "$ROOT_DIR/docker-compose.yml" "$@"
    return
  fi

  if docker compose version >/dev/null 2>&1; then
    docker compose "${env_args[@]}" -p "$COMPOSE_PROJECT" -f "$ROOT_DIR/docker-compose.yml" "$@"
    return
  fi

  error "缺少 docker-compose / docker compose"
  return 1
}

sync_frontend_env_local() {
  local env_file="$FRONTEND_ENV_LOCAL"
  local value="NEXT_PUBLIC_API_URL=$FRONTEND_API_URL"

  if [[ -f "$env_file" ]]; then
    if grep -q '^NEXT_PUBLIC_API_URL=' "$env_file"; then
      sed -i.bak "s|^NEXT_PUBLIC_API_URL=.*|$value|" "$env_file"
      rm -f "$env_file.bak"
    else
      printf "\n%s\n" "$value" >> "$env_file"
    fi
  else
    printf "%s\n" "$value" > "$env_file"
  fi

  info "已同步前端环境: $env_file (NEXT_PUBLIC_API_URL=$FRONTEND_API_URL)"
}

require_command() {
  local cmd="$1"
  local hint="$2"
  if ! command_exists "$cmd"; then
    error "缺少命令: $cmd"
    warn "$hint"
    return 1
  fi
}

check_port_free() {
  local port="$1"
  local name="$2"
  if command_exists lsof; then
    if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
      warn "$name 端口 $port 已被占用"
      lsof -nP -iTCP:"$port" -sTCP:LISTEN || true
      return 1
    fi
    return 0
  fi

  if command_exists netstat; then
    if netstat -an 2>/dev/null | grep -E "[\.:]${port}[[:space:]].*LISTEN" >/dev/null; then
      warn "$name 端口 $port 可能已被占用 (netstat 检测)"
      netstat -an 2>/dev/null | grep -E "[\.:]${port}[[:space:]].*LISTEN" || true
      return 1
    fi
    return 0
  fi

  warn "无法检测端口占用（缺少 lsof/netstat），跳过端口检查"
  return 0
}

print_troubleshooting() {
  local target="$1"
  echo ""
  echo -e "${BOLD}🔎 启动排查建议 ($target)${RESET}"
  case "$target" in
    backend)
      echo "  1) 检查后端日志: ./manage.sh logs backend"
      echo "  2) 检查虚拟环境: ls backend/venv/bin/activate"
      echo "  3) 检查端口占用: lsof -nP -iTCP:$BACKEND_PORT -sTCP:LISTEN"
      echo "  4) 检查数据库容器: ./manage.sh status"
      echo "  5) 检查 API 健康: curl -i http://localhost:$BACKEND_PORT/docs"
      ;;
    frontend)
      echo "  1) 检查前端日志: ./manage.sh logs frontend"
      echo "  2) 安装依赖: cd frontend && npm install"
      echo "  3) 检查端口占用: lsof -nP -iTCP:$FRONTEND_PORT -sTCP:LISTEN"
      echo "  4) 检查页面可达: curl -i http://localhost:$FRONTEND_PORT"
      ;;
    docker)
      echo "  1) 检查 Docker 运行状态: docker info"
      echo "  2) 查看容器状态: ./manage.sh status"
      echo "  3) 查看容器日志: ./manage.sh logs all"
      ;;
    *)
      echo "  1) 先执行: ./manage.sh doctor"
      echo "  2) 再查看状态: ./manage.sh status"
      echo "  3) 最后查看日志: ./manage.sh logs all"
      ;;
  esac
  echo ""
}

preflight_check() {
  local ok=0
  info "执行启动前检查…"

  require_command docker "请先安装并启动 Docker Desktop" || ok=1

  if ! command_exists docker-compose && ! docker compose version >/dev/null 2>&1; then
    error "缺少 docker-compose / docker compose"
    warn "请安装 docker compose 插件"
    ok=1
  fi

  require_command curl "macOS 可执行: xcode-select --install" || ok=1
  if ! command_exists lsof && ! command_exists netstat; then
    warn "缺少端口检测工具: lsof/netstat，启动时将跳过端口占用检查"
  fi
  require_command npm "请先安装 Node.js (建议 20+)" || ok=1

  if [[ ! -f "$VENV" ]]; then
    error "后端虚拟环境不存在: $VENV"
    warn "请先执行: cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt"
    ok=1
  fi

  if [[ ! -f "$FRONTEND_DIR/package.json" ]]; then
    error "前端依赖文件缺失: $FRONTEND_DIR/package.json"
    ok=1
  fi

  check_port_free "$BACKEND_PORT" "后端" || ok=1
  check_port_free "$FRONTEND_PORT" "前端" || ok=1

  if [[ $ok -ne 0 ]]; then
    error "启动前检查未通过"
    print_troubleshooting "general"
    return 1
  fi

  success "启动前检查通过"
}

doctor() {
  echo ""
  echo -e "${BOLD}🩺 爱赞美环境自检${RESET}"

  local has_error=0

  for cmd in docker curl npm; do
    if command_exists "$cmd"; then
      echo -e "  ${GREEN}✔${RESET} 命令可用: $cmd"
    else
      echo -e "  ${RED}✘${RESET} 命令缺失: $cmd"
      has_error=1
    fi
  done

  if command_exists lsof; then
    echo -e "  ${GREEN}✔${RESET} 命令可用: lsof"
  elif command_exists netstat; then
    echo -e "  ${YELLOW}●${RESET} lsof 不可用，已回退 netstat 进行端口检测"
  else
    echo -e "  ${YELLOW}●${RESET} 缺少端口检测命令: lsof/netstat，端口检查将被跳过"
  fi

  if command_exists docker-compose || docker compose version >/dev/null 2>&1; then
    echo -e "  ${GREEN}✔${RESET} Docker Compose 可用"
  else
    echo -e "  ${RED}✘${RESET} Docker Compose 不可用"
    has_error=1
  fi

  [[ -f "$VENV" ]] && echo -e "  ${GREEN}✔${RESET} 后端 venv 已存在" || {
    echo -e "  ${RED}✘${RESET} 后端 venv 缺失 ($VENV)"
    has_error=1
  }

  [[ -d "$FRONTEND_DIR/node_modules" ]] && echo -e "  ${GREEN}✔${RESET} 前端 node_modules 已存在" || {
    echo -e "  ${YELLOW}●${RESET} 前端 node_modules 不存在，首次启动会失败，请先 npm install"
  }

  if check_port_free "$BACKEND_PORT" "后端"; then
    echo -e "  ${GREEN}✔${RESET} 后端端口 $BACKEND_PORT 可用"
  else
    has_error=1
  fi
  if check_port_free "$FRONTEND_PORT" "前端"; then
    echo -e "  ${GREEN}✔${RESET} 前端端口 $FRONTEND_PORT 可用"
  else
    has_error=1
  fi

  echo ""
  compose_cmd ps || true

  if [[ $has_error -eq 0 ]]; then
    success "自检通过"
  else
    warn "自检发现问题，请按上面提示修复后再启动"
    print_troubleshooting "general"
    return 1
  fi
}

# ─── Docker 服务 ──────────────────────────────────────────
start_docker() {
  info "启动 Docker 服务 (postgres / redis / minio / adminer)…"
  if ! compose_cmd up -d postgres redis minio adminer; then
    error "Docker 服务启动失败"
    print_troubleshooting "docker"
    return 1
  fi
  success "Docker 服务已启动"
}

stop_docker() {
  info "停止 Docker 服务…"
  compose_cmd stop postgres redis minio adminer
  success "Docker 服务已停止"
}

# ─── 后端 ─────────────────────────────────────────────────
start_backend() {
  if is_running "backend"; then
    warn "后端已在运行 (PID $(cat "$(pid_file backend)"))"
    return
  fi

  info "等待 PostgreSQL 就绪…"
  local i=0
  until docker exec "${COMPOSE_PROJECT}-postgres-1" pg_isready -U "$POSTGRES_USER" >/dev/null 2>&1; do
    sleep 1; i=$((i+1))
    [[ $i -ge 30 ]] && { error "PostgreSQL 启动超时"; exit 1; }
  done

  info "启动后端 (端口 $BACKEND_PORT)…"
  # shellcheck source=/dev/null
  source "$VENV"
  cd "$BACKEND_DIR"
  nohup env DEBUG="$BACKEND_DEBUG" uvicorn app.main:app \
    --reload \
    --port "$BACKEND_PORT" \
    --log-level info \
    > "$LOG_DIR/backend.log" 2>&1 &
  echo $! > "$(pid_file backend)"
  if ! wait_for_port "$BACKEND_PORT" "后端 API"; then
    error "后端启动失败"
    print_troubleshooting "backend"
    return 1
  fi
}

stop_backend() {
  stop_process "backend"
  # 兜底：按进程名杀
  pkill -f "uvicorn app.main:app" 2>/dev/null || true
}

# ─── 前端 ─────────────────────────────────────────────────
start_frontend() {
  if is_running "frontend"; then
    warn "前端已在运行 (PID $(cat "$(pid_file frontend)"))"
    return
  fi

  info "启动前端 (端口 $FRONTEND_PORT)…"
  cd "$FRONTEND_DIR"
  sync_frontend_env_local
  nohup env NEXT_PUBLIC_API_URL="$FRONTEND_API_URL" npm run dev \
    > "$LOG_DIR/frontend.log" 2>&1 &
  echo $! > "$(pid_file frontend)"
  if ! wait_for_port "$FRONTEND_PORT" "前端"; then
    error "前端启动失败"
    print_troubleshooting "frontend"
    return 1
  fi
}

stop_frontend() {
  stop_process "frontend"
  # nohup npm run dev 实际是 node 进程，需要也杀子进程
  pkill -f "next-server\|next dev" 2>/dev/null || true
}

# ─── 数据库迁移 ───────────────────────────────────────────
do_migrate() {
  info "执行数据库迁移…"
  # shellcheck source=/dev/null
  source "$VENV"
  cd "$BACKEND_DIR"
  alembic upgrade head
  success "迁移完成"
}

# ─── 状态 ─────────────────────────────────────────────────
show_status() {
  echo ""
  echo -e "${BOLD}════════════ 爱赞美 服务状态 ════════════${RESET}"

  # Docker 容器
  for svc in postgres redis minio adminer; do
    local container="${COMPOSE_PROJECT}-${svc}-1"
    if docker ps --format '{{.Names}}' 2>/dev/null | grep -q "^${container}$"; then
      echo -e "  ${GREEN}●${RESET} Docker / $svc\t运行中"
    else
      echo -e "  ${RED}●${RESET} Docker / $svc\t已停止"
    fi
  done

  echo ""

  # 后端
  if is_running "backend"; then
    echo -e "  ${GREEN}●${RESET} 后端 API\t\t运行中  →  http://localhost:$BACKEND_PORT/docs"
  else
    echo -e "  ${RED}●${RESET} 后端 API\t\t已停止"
  fi

  # 前端
  if is_running "frontend"; then
    echo -e "  ${GREEN}●${RESET} 前端\t\t\t运行中  →  http://localhost:$FRONTEND_PORT"
  else
    echo -e "  ${RED}●${RESET} 前端\t\t\t已停止"
  fi

  echo ""
  echo -e "  ${CYAN}Adminer${RESET}   →  http://localhost:$ADMINER_PORT"
  echo -e "  ${CYAN}MinIO${RESET}     →  http://localhost:$MINIO_CONSOLE_PORT"
  echo ""
}

# ─── 日志 ─────────────────────────────────────────────────
show_logs() {
  local target="${2:-all}"
  case "$target" in
    backend)  tail -f "$LOG_DIR/backend.log" ;;
    frontend) tail -f "$LOG_DIR/frontend.log" ;;
    *)
      info "同时追踪后端与前端日志 (Ctrl+C 退出)…"
      tail -f "$LOG_DIR/backend.log" "$LOG_DIR/frontend.log" 2>/dev/null || \
        warn "日志文件不存在，服务可能尚未启动"
      ;;
  esac
}

# ─── 主命令 ───────────────────────────────────────────────
CMD="${1:-help}"

case "$CMD" in
  start)
    echo -e "\n${BOLD}🚀 启动所有服务…${RESET}\n"
    preflight_check
    start_docker
    start_backend
    start_frontend
    show_status
    ;;

  stop)
    echo -e "\n${BOLD}🛑 停止所有服务…${RESET}\n"
    stop_frontend
    stop_backend
    stop_docker
    success "所有服务已停止"
    ;;

  restart)
    echo -e "\n${BOLD}🔄 重启所有服务…${RESET}\n"
    stop_frontend
    stop_backend
    start_docker
    start_backend
    start_frontend
    show_status
    ;;

  start:backend)
    start_docker
    start_backend
    ;;

  start:frontend)
    start_frontend
    ;;

  stop:backend)
    stop_backend
    ;;

  stop:frontend)
    stop_frontend
    ;;

  restart:backend)
    stop_backend
    sleep 1
    start_docker
    start_backend
    ;;

  restart:frontend)
    stop_frontend
    sleep 1
    start_frontend
    ;;

  status)
    show_status
    ;;

  doctor)
    doctor
    ;;

  logs)
    show_logs "$@"
    ;;

  migrate)
    start_docker
    do_migrate
    ;;

  help|--help|-h|*)
    echo ""
    echo -e "${BOLD}用法：${RESET}  ./manage.sh <命令>"
    echo ""
    echo -e "${BOLD}全局命令：${RESET}"
    echo "  start            启动所有服务 (Docker + 后端 + 前端)"
    echo "  stop             停止所有服务"
    echo "  restart          重启所有服务"
    echo "  status           查看各服务运行状态"
    echo "  doctor           启动前环境自检与常见问题排查"
    echo "  logs [backend|frontend|all]  追踪日志 (默认 all)"
    echo "  migrate          执行 Alembic 数据库迁移"
    echo ""
    echo -e "${BOLD}精细控制：${RESET}"
    echo "  start:backend    仅启动后端"
    echo "  start:frontend   仅启动前端"
    echo "  stop:backend     仅停止后端"
    echo "  stop:frontend    仅停止前端"
    echo "  restart:backend  仅重启后端"
    echo "  restart:frontend 仅重启前端"
    echo ""
    ;;
esac

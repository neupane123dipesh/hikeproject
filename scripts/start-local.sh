#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi

: "${API_PORT:=4000}"
: "${WEB_PORT:=5173}"
: "${MONGODB_URI:=mongodb://127.0.0.1:27017/trailatlas}"
: "${JWT_SECRET:=local-dev-secret}"
: "${JWT_EXPIRES_IN:=7d}"
: "${WEB_ORIGIN:=http://localhost:${WEB_PORT}}"
: "${VITE_API_URL:=http://localhost:${API_PORT}}"

export ROOT API_PORT WEB_PORT MONGODB_URI JWT_SECRET JWT_EXPIRES_IN WEB_ORIGIN VITE_API_URL

API_PID_FILE="/tmp/trailatlas-api.pid"
WEB_PID_FILE="/tmp/trailatlas-web.pid"
API_LOG="/tmp/trailatlas-api.log"
WEB_LOG="/tmp/trailatlas-web.log"
export API_PID_FILE WEB_PID_FILE

port_open() {
  node -e "
    const net = require('net');
    const socket = net.connect({ host: '127.0.0.1', port: Number(process.argv[1]) });
    socket.setTimeout(800);
    socket.on('connect', () => { socket.end(); process.exit(0); });
    socket.on('error', () => process.exit(1));
    socket.on('timeout', () => { socket.destroy(); process.exit(1); });
  " "$1" >/dev/null 2>&1
}

api_ok() {
  curl -fsS --max-time 2 "http://127.0.0.1:${API_PORT}/api/health" >/dev/null 2>&1
}

web_ok() {
  curl -fsS --max-time 2 -o /dev/null "http://127.0.0.1:${WEB_PORT}/" 2>/dev/null
}

ensure_mongo() {
  if port_open 27017; then
    echo "MongoDB is reachable on port 27017"
    return
  fi

  if ! command -v docker >/dev/null 2>&1; then
    echo "MongoDB is not running on 27017 and Docker is unavailable." >&2
    exit 1
  fi

  if docker ps -a --format '{{.Names}}' | grep -qx 'trailatlas-mongo'; then
    echo "Starting existing Docker container trailatlas-mongo..."
    docker start trailatlas-mongo >/dev/null
  else
    echo "Creating Docker container trailatlas-mongo..."
    docker run -d \
      --name trailatlas-mongo \
      -p 27017:27017 \
      -v trailatlas-mongo-data:/data/db \
      mongo:7 >/dev/null
  fi

  for _ in $(seq 1 30); do
    if port_open 27017; then
      echo "MongoDB is ready on port 27017"
      return
    fi
    sleep 1
  done

  echo "MongoDB did not become ready in time." >&2
  exit 1
}

start_api() {
  if api_ok; then
    echo "API already running at http://localhost:${API_PORT}"
    return
  fi
  if port_open "$API_PORT"; then
    echo "Port ${API_PORT} is already in use by another process." >&2
    exit 1
  fi

  : >"$API_LOG"
  (
    cd "$ROOT/apps/api"
    setsid -f bash -c 'echo $$ > "$API_PID_FILE"; exec node server.js' </dev/null >"$API_LOG" 2>&1
  )

  for _ in $(seq 1 50); do
    if api_ok; then
      echo "API started at http://localhost:${API_PORT}"
      return
    fi
    sleep 0.5
  done

  echo "API failed to start. Recent log output:" >&2
  tail -n 30 "$API_LOG" >&2 || true
  exit 1
}

start_web() {
  if web_ok; then
    echo "Web app already running at http://localhost:${WEB_PORT}"
    return
  fi
  if port_open "$WEB_PORT"; then
    echo "Port ${WEB_PORT} is already in use by another process." >&2
    exit 1
  fi

  : >"$WEB_LOG"
  (
    cd "$ROOT/apps/web"
    setsid -f bash -c 'echo $$ > "$WEB_PID_FILE"; exec "$ROOT/node_modules/.bin/vite" --host 127.0.0.1 --port "$WEB_PORT"' </dev/null >"$WEB_LOG" 2>&1
  )

  for _ in $(seq 1 50); do
    if web_ok; then
      echo "Web app started at http://localhost:${WEB_PORT}"
      return
    fi
    sleep 0.5
  done

  echo "Web app failed to start. Recent log output:" >&2
  tail -n 30 "$WEB_LOG" >&2 || true
  exit 1
}

stop_service() {
  local name="$1"
  local pid_file="$2"

  if [[ -f "$pid_file" ]]; then
    local pid
    pid="$(cat "$pid_file" 2>/dev/null || true)"
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      sleep 0.5
      if kill -0 "$pid" 2>/dev/null; then
        kill -9 "$pid" 2>/dev/null || true
      fi
      echo "Stopped ${name} (pid ${pid})"
    fi
    rm -f "$pid_file"
  else
    echo "${name} is not tracked by a pid file."
  fi
}

print_running() {
  echo
  echo "TrailAtlas is running:"
  echo "  Web app:  http://localhost:${WEB_PORT}"
  echo "  API:      http://localhost:${API_PORT}/api/health"
  echo "  Demo:     demo@trailatlas.app / demo12345"
  echo
  echo "Logs: ${API_LOG} and ${WEB_LOG}"
}

usage() {
  cat <<'EOF'
Usage: scripts/start-local.sh [start|stop|restart|status|logs] [--seed]

  start      Start MongoDB (Docker if needed), API, and web dev server (default)
  start --seed  Reseed the database before starting
  stop       Stop the API and web dev server; MongoDB keeps running
  restart    Stop API/web, then start everything again
  status     Show whether the API and web app respond
  logs       Tail the API and web logs
EOF
}

case "${1:-start}" in
  start)
    ensure_mongo
    if [[ "${2:-}" == "--seed" || "${SEED:-0}" == "1" ]]; then
      echo "Seeding database..."
      npm run seed
    fi
    start_api
    start_web
    print_running
    ;;
  stop)
    stop_service "API" "$API_PID_FILE"
    stop_service "Web app" "$WEB_PID_FILE"
    ;;
  restart)
    stop_service "API" "$API_PID_FILE"
    stop_service "Web app" "$WEB_PID_FILE"
    sleep 0.5
    ensure_mongo
    if [[ "${2:-}" == "--seed" || "${SEED:-0}" == "1" ]]; then
      echo "Seeding database..."
      npm run seed
    fi
    start_api
    start_web
    print_running
    ;;
  status)
    if api_ok; then
      echo "API: running at http://localhost:${API_PORT}"
    else
      echo "API: not responding on port ${API_PORT}"
    fi
    if web_ok; then
      echo "Web: running at http://localhost:${WEB_PORT}"
    else
      echo "Web: not responding on port ${WEB_PORT}"
    fi
    if port_open 27017; then
      echo "MongoDB: reachable on port 27017"
    else
      echo "MongoDB: not reachable on port 27017"
    fi
    ;;
  logs)
    tail -n 40 -f "$API_LOG" "$WEB_LOG"
    ;;
  *)
    usage
    exit 1
    ;;
esac

#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA="$ROOT/.data"
BIN="$ROOT/node_modules/.bin/pouchdb-server"
URL="http://127.0.0.1:5984"

mkdir -p "$DATA/pouchdb" "$DATA/logs"

if [[ ! -x "$BIN" ]]; then
  echo "No se encontró $BIN. Ejecutá npm install primero." >&2
  exit 1
fi

if curl -fsS --max-time 2 "$URL/" >/dev/null 2>&1; then
  echo "PouchDB-server ya está respondiendo en $URL"
  exit 0
fi

if [[ -f "$DATA/pouchdb.pid" ]] && kill -0 "$(cat "$DATA/pouchdb.pid")" 2>/dev/null; then
  echo "Hay un PID vivo pero HTTP no responde; se lanza una nueva instancia."
fi

# PouchDB escribe log.txt en el directorio de trabajo: lanzamos desde .data.
cd "$DATA"
nohup "$BIN" \
  --dir "$DATA/pouchdb" \
  --config "$DATA/pouchdb-config.json" \
  --port 5984 \
  --host 127.0.0.1 \
  >"$DATA/logs/pouchdb.log" 2>&1 &
echo $! >"$DATA/pouchdb.pid"

for _ in $(seq 1 30); do
  if curl -fsS --max-time 2 "$URL/" >/dev/null 2>&1; then
    echo "PouchDB-server listo en $URL (PID $(cat "$DATA/pouchdb.pid"))"
    exit 0
  fi
  sleep 1
done

echo "Timeout esperando a PouchDB-server. Últimas líneas del log:" >&2
tail -n 40 "$DATA/logs/pouchdb.log" >&2 || true
exit 1

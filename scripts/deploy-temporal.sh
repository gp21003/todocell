#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

DATA="$ROOT/.data"
LOG="$DATA/logs/cloudflared.log"
URL_FILE="$DATA/url-publica.txt"
PID_FILE="$DATA/cloudflared.pid"
SALIDA="$ROOT/TiendaCellPhone-spa-netlify"
ZIP="$ROOT/TiendaCellPhone-spa-netlify.zip"
DB="$(sed -n 's/^VITE_COUCHDB_DB=//p' .env | tr -d "\"'" | head -n 1)"
DB="${DB:-fpi-imagenes}"

mkdir -p "$DATA/logs" "$ROOT/bin"

descargar_cloudflared() {
  if [[ -x "$ROOT/bin/cloudflared" ]]; then
    echo "cloudflared local ya disponible."
    return
  fi
  case "$(uname -m)" in
    x86_64 | amd64) ARCH=amd64 ;;
    aarch64 | arm64) ARCH=arm64 ;;
    *) echo "Arquitectura no soportada: $(uname -m)" >&2; exit 1 ;;
  esac
  echo "Descargando cloudflared-linux-$ARCH ..."
  curl -fsSL --max-time 180 \
    "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-$ARCH" \
    -o "$ROOT/bin/cloudflared.tmp"
  mv "$ROOT/bin/cloudflared.tmp" "$ROOT/bin/cloudflared"
  chmod +x "$ROOT/bin/cloudflared"
  echo "cloudflared instalado en bin/cloudflared"
}

verificar_url() {
  local url="$1"
  local host="${url#https://}"
  host="${host%%/*}"
  local ip=""

  if command -v dig >/dev/null 2>&1; then
    ip="$(dig +short @1.1.1.1 "$host" 2>/dev/null | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' | head -n 1 || true)"
  fi

  # En equipos con Tailscale que sobreescribe resolv.conf usamos --resolve
  # únicamente para la verificación local; el navegador resuelve por su cuenta.
  if [[ -n "$ip" ]]; then
    curl -fsS --max-time 15 --resolve "${host}:443:${ip}" \
      "${url}/${DB}/_all_docs?limit=1" >/dev/null 2>&1
  else
    curl -fsS --max-time 15 "${url}/${DB}/_all_docs?limit=1" >/dev/null 2>&1
  fi
}

extraer_url() {
  grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG" 2>/dev/null | tail -n 1 || true
}

lanzar_tunel() {
  if [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
    kill "$(cat "$PID_FILE")" 2>/dev/null || true
    sleep 2
  fi
  : >"$LOG"
  nohup "$ROOT/bin/cloudflared" tunnel --no-autoupdate \
    --url http://127.0.0.1:5984 >"$LOG" 2>&1 &
  echo $! >"$PID_FILE"
}

echo "== 1. Backend local =="
descargar_cloudflared
"$ROOT/scripts/start-couchdb.sh"
node "$ROOT/scripts/init-couchdb.mjs"

echo "== 2. Túnel HTTPS público =="
URL=""
if [[ -f "$URL_FILE" ]] && [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
  CANDIDATA="$(cat "$URL_FILE")"
  if [[ -n "$CANDIDATA" ]] && verificar_url "$CANDIDATA"; then
    URL="$CANDIDATA"
    echo "Reutilizando túnel vigente: $URL"
  fi
fi

if [[ -z "$URL" ]]; then
  lanzar_tunel
  for intento in 1 2 3 4 5; do
    for _ in $(seq 1 40); do
      URL="$(extraer_url)"
      [[ -n "$URL" ]] && break
      sleep 1
    done

    if [[ -n "$URL" ]] && verificar_url "$URL"; then
      echo "Túnel listo: $URL"
      break
    fi

    echo "Intento $intento sin éxito (URL='${URL:-ninguna}')."
    if grep -qE '429|Too Many Requests|rate limit' "$LOG" 2>/dev/null; then
      echo "Cloudflare devolvió 429 al aprovisionar; se reintenta con espera mayor."
    fi
    URL=""
    lanzar_tunel
    sleep $((intento * 5))
  done
fi

if [[ -z "$URL" ]]; then
  echo "No se pudo aprovisionar el túnel. Revisá $LOG" >&2
  tail -n 40 "$LOG" >&2 || true
  exit 1
fi

echo "$URL" >"$URL_FILE"
echo "== 3. Build con URL pública horneada =="
export VITE_COUCHDB_URL="$URL"
npm run build

echo "== 4. Paquete para Netlify drag & drop =="
rm -rf "$SALIDA" "$ZIP"
mkdir -p "$SALIDA"
cp -a "$ROOT/dist/spa/." "$SALIDA/"
zip -rq "$ZIP" "$(basename "$SALIDA")"

echo ""
echo "URL pública de CouchDB: $URL"
echo "Carpeta para subir: $SALIDA"
echo "ZIP: $ZIP"
echo "ADVERTENCIA: es un quick tunnel sin cuenta; la URL cambia cada vez que se reinicia."
echo "Si la URL cambia, volvé a ejecutar: VITE_COUCHDB_URL='$URL' npm run build"

# Prompt / guía para compañeros — TiendaCellPhone

Proyecto creado en `TiendaCellPhone/`. La marca mostrada en las vistas es
**TodoCell**; el resto de identificadores (BD, paquete, claves y ZIP) se
conservan originales. Stack:
Vue 3 con `<script setup>` exclusivo, Quasar + Vite, Pinia, Axios, hash router,
Notify, SCSS con `$primary: #d81b60` (rosado), backend PouchDB-server 4.2.0
compatible con CouchDB y túnel HTTPS público temporal de Cloudflared.

## Arranque local

```bash
export PATH=/home/bry/.local/bin:$PATH   # Node 22 portable
npm install
npx quasar prepare
./scripts/start-couchdb.sh
node scripts/init-couchdb.mjs
npm run dev
```

El dev server proxía `/couchdb` → `http://127.0.0.1:5984` y quita el prefijo.
Para desarrollo el `.env` usa `VITE_COUCHDB_URL=/couchdb`.

## Backend y túnel

```bash
./scripts/deploy-temporal.sh
```

Descarga `bin/cloudflared` si falta, levanta la base, aplica CORS, inserta el
seed si está vacía, abre/recicla el quick tunnel, compila con la URL pública y
genera `TiendaCellPhone-spa-netlify/` + `TiendaCellPhone-spa-netlify.zip`.
La URL se guarda en `.data/url-publica.txt`; **cambia al reiniciar el túnel**.

Detalles de credenciales, CORS, URL vigente y verificaciones:
`EVIDENCIA_CREDENCIALES.md`. Nunca subir `.env` (está en `.gitignore`).

## Publicación

- **Netlify conectado a Git:** `netlify.toml` ya hace `npm run build` y publica
  `dist/spa` con redirect 200. Configurar `VITE_COUCHDB_URL`, `VITE_COUCHDB_DB`,
  `VITE_COUCHDB_USER`, `VITE_COUCHDB_PASS` y hacer *Clear cache and deploy*.
- **Drag & drop:** subir el ZIP generado. Si cambia la URL del túnel, recompilar
  con `VITE_COUCHDB_URL=<url> npm run build`.

## Cambiar el color

Editar `$primary`, `$secondary` y `$accent` en `src/css/quasar.variables.scss`
y recompilar. El degradado del header usa `var(--q-primary)` en `src/css/app.scss`.
El rosado actual tiene contraste 4.95:1 de blanco sobre primary.

## Notas importantes

- PouchDB corre en admin-party: Basic Auth → 401; sin auth → funciona. El
  interceptor de `src/services/celularesService.js` ya lo gestiona.
- Las fotos del seed son de Wikimedia Commons y muestran el modelo exacto
  anunciado (iPhone 15 Pro, Galaxy S23 Ultra, Redmi Note 14 Pro+). Al cambiar un
  modelo, actualizar sus URLs en `scripts/init-couchdb.mjs`; el script reemplaza
  los seeds anteriores de forma idempotente. Las fotos que sube el formulario se
  guardan como **attachments** (`PUT /<db>/<id>/<nombre>?rev=<rev>`).
- `q-img` en las tarjetas usa `:ratio="4 / 3"` numérico (string da altura 0) y
  `fit="contain"` para no recortar las fotos verticales. El detalle también usa
  `q-img fit="contain"` dentro de cada slide del carrusel.
- No hacer commit/push salvo petición explícita.

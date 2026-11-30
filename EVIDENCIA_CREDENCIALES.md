# EVIDENCIA CREDENCIALES, ENTORNO Y VERIFICACIÓN

Proyecto: **TiendaCellPhone** (Vue 3 + Quasar + Vite + Pinia + Axios + PouchDB-server 4.2.0).
Directorio: `/home/bry/Documentos/todocell/TiendaCellPhone/`.
La marca mostrada en las vistas y en la preview del enlace es **TodoCell**.
Fecha de verificación: 27 de noviembre de 2026.

No se modificó ningún archivo ajeno: el directorio `todocell/` estaba vacío al inicio.
No se instalaron servicios del sistema (sin Docker, CouchDB nativo, Caddy, Nginx,
certbot ni túnel con cuenta). Todo queda dentro de la carpeta del proyecto, salvo
el Node portable solicitado en `~/.local`.

---

## 1. Entorno real (auditoría)

Comandos ejecutados: `uname -a`, `cat /etc/os-release`, `hostname`, `node -v`,
`npm -v`, `command -v …`, `hostname -I`, `curl https://api.ipify.org`.

| Dato | Valor |
| --- | --- |
| Kernel | `Linux Edu-dev 7.0.0-34-generic #34~24.04.1-Ubuntu SMP x86_64` |
| Sistema | Ubuntu 24.04.5 LTS (noble) |
| Hostname | `Edu-dev` |
| Arquitectura | `x86_64` |
| Node inicial | No instalado → Node portable **v22.23.5** en `/home/bry/.local` (se enlazó `node`, `npm`, `npx`, `corepack`) |
| npm | 10.9.9 |
| IP local | `192.168.1.5`, `172.17.0.1` |
| IP pública saliente | `179.5.180.1` |

`command -v`:

| Comando | Resultado |
| --- | --- |
| curl | `/usr/bin/curl` |
| git | `/usr/bin/git` |
| zip | `/usr/bin/zip` |
| dig | `/usr/bin/dig` |
| python3 | `/usr/bin/python3` |
| docker | `/snap/bin/docker` (presente, **no usado**) |
| couchdb | no disponible |
| certbot | no disponible |
| caddy | no disponible |
| cloudflared | `/usr/local/bin/cloudflared` (se usó el binario local descargado) |
| nginx | no disponible |
| apache2 | no disponible |

---

## 2. Instalación y versiones

```bash
npm install
npm install --save-dev playwright
npx quasar prepare
npm run lint
npm run build
```

Versiones instaladas (de `package-lock.json`):

| Paquete | Versión |
| --- | --- |
| quasar | 2.36.0 |
| @quasar/app-vite | 2.6.2 |
| vite | 6.4.6 |
| vue | 3.5.46 |
| vue-router | 4.6.5 |
| pinia | 2.3.1 |
| axios | 1.21.1 |
| sass-embedded | 1.108.2 |
| pouchdb-server | 4.2.0 |
| playwright (solo verificación) | 1.65.1 |

`npx quasar prepare` terminó sin errores (`App • The app is now prepared…`).
`npm run lint`: 0 errores, 0 advertencias.
`npm run build`: `Build succeeded`, salida `dist/spa`.

Archivos añadidos respecto del listado base, necesarios para que Quasar funcione:
`index.html` (plantilla con `<!-- quasar:entry-point -->`), `src/router/index.js`
(instalación del router), `eslint.config.mjs` (config de lint) y `playwright`
como devDependency para la prueba visual.

---

## 3. Credenciales generadas para este proyecto

| Variable | Valor |
| --- | --- |
| `VITE_COUCHDB_USER` | `tiendacell_rosado_admin` |
| `VITE_COUCHDB_PASS` | `71JCCEE0SBD!Nqia2AVxM5dxhie*` (28 caracteres, mayúsculas, minúsculas, dígitos y símbolos) |

Están en `.env` (ignorado por Git mediante `.gitignore`) y en
`EVIDENCIA_CREDENCIALES.md` para que no se pierdan. `.env.example` contiene
solo valores ficticios. La contraseña se escribió entre comillas dobles para
evitar que un `#` sea truncado por `dotenv`.

**Importante:** PouchDB-server corre en *admin party*: cualquier petición con
Basic Auth devuelve 401 y sin auth funciona (escritura abierta). Las credenciales
se documentan para futura migración a CouchDB con admin real, pero **no protegen**
este backend temporal. El bundle de Netlify lleva el usuario/contraseña horneados
(`VITE_*` se compilan en el cliente): rotar antes de producción.

---

## 4. Backend local, CORS y seed

```bash
./scripts/start-couchdb.sh
node scripts/init-couchdb.mjs
```

- Proceso: `node_modules/.bin/pouchdb-server` con `--dir .data/pouchdb
  --config .data/pouchdb-config.json --port 5984 --host 127.0.0.1`.
- El script hace `cd .data` antes de lanzar, para que `log.txt` no contamine la raíz.
- PID: `.data/pouchdb.pid`; logs: `.data/logs/pouchdb.log`.
- Bases creadas/toleradas: `_users`, `_replicator`, `_global_changes`, `fpi-imagenes`.
- CORS aplicado vía API `/_config/...`:
  `httpd.enable_cors=true`, `chttpd.enable_cors=true`, `cors.origins=*`,
  `cors.credentials=true`, `cors.methods=GET, PUT, POST, HEAD, DELETE`,
  `cors.headers=accept, authorization, content-type, origin, referer`.
  El script conserva un fallback que escribe `.data/pouchdb-config.json` y reinicia
  el proceso si la API no está disponible.
- Preflight local: `OPTIONS` con `Origin: https://ejemplo-externo.com` → **204**,
  `access-control-allow-origin: https://ejemplo-externo.com`.

Seed: 3 documentos `type: 'celular'`, insertados con `_bulk_docs`, con IDs
deterministas (`seed-iphone-15-pro`, `seed-galaxy-s23-ultra`,
`seed-redmi-note-14-pro-plus`). Las fotos son de Wikimedia Commons y
**corresponden al modelo exacto anunciado** (verificado con HTTP 200 y
`content-type` de imagen). El script reemplaza solo los seeds anteriores cuando
sus fotos no coinciden; es idempotente y no toca anuncios creados por usuarios.

| Anuncio / modelo | Fotos del modelo exacto |
| --- | --- |
| iPhone 15 Pro 256GB Titanio Natural | `https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Back_view_of_iPhone_15_Pro_Natural_titanium.jpg/1280px-Back_view_of_iPhone_15_Pro_Natural_titanium.jpg`<br>`https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/IPhone_15_pro_model.jpg/1280px-IPhone_15_pro_model.jpg` |
| Samsung Galaxy S23 Ultra 512GB Lavanda | `https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00318_RAW-Export_cens.png/1280px-Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00318_RAW-Export_cens.png`<br>`https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00324_RAW-Export_cens.png/1280px-Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00324_RAW-Export_cens.png` |
| Xiaomi Redmi Note 14 Pro+ 5G 256GB | `https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Redmi_Note_14_ProPlus.jpg/1280px-Redmi_Note_14_ProPlus.jpg`<br>`https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Redmi_Note_14_Pro_Plus_Xiaomi_Store.jpg/1280px-Redmi_Note_14_Pro_Plus_Xiaomi_Store.jpg` |

Cambio solicitado después de la entrega inicial: se sustituyeron las fotos
genéricas de Unsplash por fotos de los modelos concretos. El bundle no necesita
recompilarse porque los anuncios se leen del backend en tiempo de ejecución.

Tema: **rosado** `#d81b60` (`$primary`), `$secondary: #a31549`, `$accent: #f48fb1`.
Contraste blanco sobre primary = 4.95:1 (WCAG AA).

---

## 5. Túnel HTTPS público y despliegue

```bash
./scripts/deploy-temporal.sh
```

- Binario descargado a `bin/cloudflared` desde
  `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64`
  (arquitectura detectada: `amd64`), con `chmod +x`.
- Proceso: `bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:5984`,
  log en `.data/logs/cloudflared.log`, PID en `.data/cloudflared.pid`.
- La URL se guarda en `.data/url-publica.txt` y se reutiliza si el PID sigue vivo
  y responde; si no, se lanza otro túnel. El script reintenta hasta 5 veces con
  espera creciente y contempla respuestas 429 de Cloudflare.
- Verificación con `dig +short @1.1.1.1 <host>` y `curl --resolve`
  (solo para comprobar; el navegador resuelve por DNS normal).

**URL pública vigente al cierre de esta evidencia:**

```text
https://technician-allowing-teenage-mortgages.trycloudflare.com
```

Es un quick tunnel sin cuenta: **la URL cambia cada vez que se reinicia el túnel**.
Si cambia, hay que recompilar con `VITE_COUCHDB_URL=<nueva-url> npm run build`.

Artefactos generados:

```text
/home/bry/Documentos/todocell/TiendaCellPhone/dist/spa/
/home/bry/Documentos/todocell/TiendaCellPhone/TiendaCellPhone-spa-netlify/
/home/bry/Documentos/todocell/TiendaCellPhone/TiendaCellPhone-spa-netlify.zip   (638 KB)
```

---

## 6. Verificaciones ejecutadas

| # | Prueba | Resultado |
| --- | --- | --- |
| 1 | `./scripts/start-couchdb.sh` + `node scripts/init-couchdb.mjs` | Sin errores; backend listo, CORS 204 |
| 2 | `GET /fpi-imagenes/_all_docs?include_docs=true` | 3 documentos, cada uno con 2 fotos de su modelo exacto |
| 3 | Preflight `OPTIONS` con `Origin` externo | 204 + headers CORS (allow-origin, credentials, headers, methods) |
| 4 | `./scripts/deploy-temporal.sh` | Build exitoso, ZIP generado (638 KB) |
| 5 | Crear doc con Basic Auth contra la URL pública | **401** (esperado en admin-party) |
| 6 | Crear doc sin auth | **201**, `rev=1-45533b08…` |
| 7 | Subir adjunto PNG | **201**, `rev=2-a81266c9…` |
| 8 | Borrar doc de prueba | **200** |
| 9 | Catálogo después de la prueba | vuelve a **3** documentos |
| 10 | Preflight contra la URL pública | **204**, `allow-origin: https://externo-ejemplo.com` |
| 11 | Playwright/Chromium sobre `dist/spa` (3 tarjetas) | 3 `<img>` con `naturalWidth=1280` y `height=255 px` (> 0) |
| 12 | Coherencia modelo ↔ foto | iPhone 15 Pro, Galaxy S23 Ultra y Redmi Note 14 Pro+ muestran URLs de esos modelos exactos |
| 13 | Detalle del Galaxy S23 Ultra | carrusel de 480 px, 2 puntos de navegación, segunda foto del S23 Ultra al avanzar, botón «Comprar» presente |
| 14 | Reejecución de `node scripts/init-couchdb.mjs` | «Seed ya actualizado»: no duplica ni reemplaza datos correctos |
| 15 | Búsqueda «Samsung» | 1 tarjeta (Samsung Galaxy S23 Ultra 512GB Lavanda) |
| 16 | Orden «Precio: menor a mayor» | primera tarjeta = Xiaomi Redmi Note 14 Pro+ ($379) |
| 17 | Comprar desde el detalle | badge del carrito = 1, drawer abierto, total visible |
| 18 | Borrador en `/nuevo` | banner «Se restauró un borrador guardado» y valor conservado tras recargar |
| 19 | `dist/spa/index.html` + assets | 12 archivos, JS/CSS/fuentes presentes |
| 20 | Bundle contiene la URL pública | 1 archivo JS con la cadena `https://technician-allowing-…trycloudflare.com` |
| 21 | CSS compilado | `--q-primary:#d81b60` |
| 22 | `<script setup>` en componentes | 7 de 7 archivos `.vue`, sin `<script>` alternativo |
| 23 | Marca **TodoCell** solo en vistas | `<title>`, `og:title`, `og:site_name`, `twitter:title`, `application-name`, `manifest.webmanifest` y header del layout = `TodoCell`; BD `fpi-imagenes`, paquete, claves y ZIP se conservan originales |
| 24 | Build y lint tras el cambio | `npm run build` y `npm run lint` correctos; 3 tarjetas siguen cargando sus fotos |
| 25 | Imágenes sin recorte en cards | `q-img` con `fit="contain"` y `position="center"`: las 3 fotos enteras dentro de 340×255 px (S23 Ultra 130×255, iPhone 191×255, Redmi 255×255) |
| 26 | Imágenes sin recorte en detalle | El carrusel usa `q-img fit="contain"` en vez de `img-src` con `background-size: cover`; S23 Ultra 229×448 px dentro de 779×448 px, segunda foto también `contain` |
| 27 | Verificación del sitio publicado `https://todocell.netlify.app/#/` | HTML servido por Netlify y playground Chromium: `title`, `og:title`, `og:site_name`, `twitter:title` y header = `TodoCell`; 0 apariciones de `TiendaCellPhone` en pantalla. La preview vieja se debe a caché del cliente que compartió el enlace. |

En consola del navegador aparece un 401 del primer intento con Basic Auth; el
interceptor de Axios lo detecta, desactiva `api.defaults.auth` y reintenta sin
credenciales, por lo que los datos se cargan correctamente. Es el comportamiento
previsto para PouchDB-server en admin-party.

---

## 7. Publicación

### Opción A — Netlify conectado a Git

`netlify.toml` ya tiene `command = "npm run build"`, `publish = "dist/spa"` y el
redirect `/* → /index.html` con status 200. Configurar en Netlify:

```text
VITE_COUCHDB_URL=https://technician-allowing-teenage-mortgages.trycloudflare.com
VITE_COUCHDB_DB=fpi-imagenes
VITE_COUCHDB_USER=tiendacell_rosado_admin
VITE_COUCHDB_PASS=71JCCEE0SBD!Nqia2AVxM5dxhie*
```

Luego **Clear cache and deploy site**. Si el túnel cambia, actualizar
`VITE_COUCHDB_URL` y volver a hacer *Clear cache and deploy*: las variables
`VITE_*` se hornean en el bundle.

### Opción B — ZIP / drag & drop

Subir `TiendaCellPhone-spa-netlify.zip` (o arrastrar la carpeta
`TiendaCellPhone-spa-netlify/`) a Netlify Drop. El bundle ya apunta a la URL
pública vigente. Para un ZIP nuevo tras reiniciar el túnel:

```bash
VITE_COUCHDB_URL="$(cat .data/url-publica.txt)" npm run build
./scripts/deploy-temporal.sh
```

---

## 8. Advertencias y pendientes

- El backend es **temporal** y de **escritura abierta** (admin-party): cualquiera
  con la URL pública puede crear, modificar o borrar documentos.
- Las credenciales son nuevas, específicas de este proyecto y se documentan aquí;
  **rotarlas antes de producción** y migrar a CouchDB con autenticación real.
- El usuario/contraseña quedan dentro del bundle (`import.meta.env.VITE_*`): no
  usar secretos reales en un despliegue público.
- La URL del quick tunnel caduca/cambia al reiniciar; no es un dominio estable.
- No se hizo commit ni push a ningún repositorio.

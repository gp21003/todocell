import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DATA = path.join(ROOT, '.data')
const CONFIG_FILE = path.join(DATA, 'pouchdb-config.json')
const PID_FILE = path.join(DATA, 'pouchdb.pid')

function leerEnv(ruta) {
  const resultado = {}
  const texto = fs.readFileSync(ruta, 'utf8')
  for (const linea of texto.split(/\r?\n/)) {
    const coincidencia = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!coincidencia) continue
    let valor = coincidencia[2]
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1)
    }
    resultado[coincidencia[1]] = valor
  }
  return resultado
}

const env = leerEnv(path.join(ROOT, '.env'))
const urlEnv = env.VITE_COUCHDB_URL || '/couchdb'
const BASE = /^https?:\/\//.test(urlEnv)
  ? urlEnv.replace(/\/$/, '')
  : 'http://127.0.0.1:5984'
const DB = env.VITE_COUCHDB_DB || 'fpi-imagenes'
const USER = env.VITE_COUCHDB_USER || ''
const PASS = env.VITE_COUCHDB_PASS || ''
const authHeader =
  USER && PASS ? `Basic ${Buffer.from(`${USER}:${PASS}`).toString('base64')}` : null

// Si el servidor responde 401 con Basic (admin-party), repetimos sin auth.
async function peticion(method, ruta, { body, headers = {}, usarAuth = true } = {}) {
  const init = { method, headers: { Accept: 'application/json', ...headers } }
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  if (usarAuth && authHeader) init.headers.Authorization = authHeader

  let respuesta = await fetch(`${BASE}${ruta}`, init)
  if (respuesta.status === 401 && usarAuth && authHeader) {
    const sinAuth = { ...init, headers: { ...init.headers } }
    delete sinAuth.headers.Authorization
    respuesta = await fetch(`${BASE}${ruta}`, sinAuth)
  }
  return respuesta
}

const FOTOS = [
  'https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=1000&q=80',
  'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=1000&q=80',
  'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=1000&q=80',
]

async function configurarCors() {
  const valores = [
    ['/_config/httpd/enable_cors', true],
    ['/_config/chttpd/enable_cors', true],
    ['/_config/cors/origins', '*'],
    ['/_config/cors/credentials', true],
    ['/_config/cors/methods', 'GET, PUT, POST, HEAD, DELETE'],
    ['/_config/cors/headers', 'accept, authorization, content-type, origin, referer'],
  ]

  let necesitaFallback = false
  for (const [ruta, valor] of valores) {
    try {
      // La API /_config espera un JSON string; String(valor) hace que
      // "true" se parsee como booleano y que las listas queden como texto.
      const respuesta = await peticion('PUT', ruta, { body: String(valor) })
      if (!respuesta.ok) {
        necesitaFallback = true
        console.warn(`No se pudo aplicar ${ruta}: HTTP ${respuesta.status}`)
      }
    } catch (error) {
      necesitaFallback = true
      console.warn(`No se pudo aplicar ${ruta}: ${error.message}`)
    }
  }

  if (necesitaFallback) {
    console.log('Aplicando CORS por fallback: archivo de configuración + reinicio local.')
    const cfg = fs.existsSync(CONFIG_FILE)
      ? JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'))
      : {}
    const seccion = (nombre) => {
      cfg[nombre] = cfg[nombre] || {}
      return cfg[nombre]
    }
    seccion('httpd').enable_cors = true
    seccion('chttpd').enable_cors = true
    seccion('cors').origins = '*'
    seccion('cors').credentials = true
    seccion('cors').methods = 'GET, PUT, POST, HEAD, DELETE'
    seccion('cors').headers = 'accept, authorization, content-type, origin, referer'
    fs.writeFileSync(CONFIG_FILE, `${JSON.stringify(cfg, null, 2)}\n`)

    if (fs.existsSync(PID_FILE)) {
      try {
        process.kill(Number(fs.readFileSync(PID_FILE, 'utf8').trim()), 'SIGTERM')
      } catch {
        // El proceso ya murió.
      }
      fs.unlinkSync(PID_FILE)
    }
    const reinicio = spawnSync('bash', [path.join(ROOT, 'scripts/start-couchdb.sh')], {
      cwd: ROOT,
      stdio: 'inherit',
    })
    if (reinicio.status !== 0) throw new Error('Falló el reinicio tras configurar CORS')
  }
}

async function crearBases() {
  for (const nombre of ['_users', '_replicator', '_global_changes', DB]) {
    try {
      const respuesta = await peticion('PUT', `/${nombre}`)
      if (respuesta.ok) console.log(`Base ${nombre}: creada`)
      else if ([412, 403].includes(respuesta.status)) console.log(`Base ${nombre}: ya existe`)
      else console.warn(`Base ${nombre}: HTTP ${respuesta.status}`)
    } catch (error) {
      console.warn(`Base ${nombre}: ${error.message}`)
    }
  }
}

async function sembrarAnuncios() {
  const respuesta = await peticion('GET', `/${DB}/_all_docs?limit=1`)
  const datos = await respuesta.json()
  const total = datos.total_rows ?? (datos.rows || []).length ?? 0
  if (total > 0) {
    console.log(`La base ${DB} ya tiene ${total} documento(s); no se reemplaza el seed.`)
    return
  }

  const ahora = Date.now()
  const docs = [
    {
      type: 'celular',
      titulo: 'iPhone 15 Pro 256GB Titanio Natural',
      marca: 'Apple',
      modelo: 'iPhone 15 Pro',
      sistema: 'iOS',
      pantalla: '6.1',
      precio: 1199,
      estado: 'Como nuevo',
      descripcion:
        'iPhone 15 Pro de 256 GB en excelente estado. Batería al 96%, sin rayones y con caja original. Incluye cable y dos fundas.',
      vendedor: 'María Rodríguez',
      telefono: '+54 9 11 5555-0101',
      fecha: new Date(ahora).toISOString(),
      imagenes: [FOTOS[0]],
    },
    {
      type: 'celular',
      titulo: 'Samsung Galaxy S24 Ultra 512GB',
      marca: 'Samsung',
      modelo: 'Galaxy S24 Ultra',
      sistema: 'Android',
      pantalla: '6.8',
      precio: 1299,
      estado: 'Nuevo',
      descripcion:
        'Galaxy S24 Ultra 512 GB, color titanio gris. Sellado, con garantía oficial y factura. Envío a todo el país.',
      vendedor: 'Carlos Méndez',
      telefono: '+54 9 11 5555-0202',
      fecha: new Date(ahora - 86400000).toISOString(),
      imagenes: [FOTOS[1]],
    },
    {
      type: 'celular',
      titulo: 'Xiaomi Redmi Note 13 Pro 256GB',
      marca: 'Xiaomi',
      modelo: 'Redmi Note 13 Pro',
      sistema: 'Android',
      pantalla: '6.67',
      precio: 349,
      estado: 'Usado',
      descripcion:
        'Redmi Note 13 Pro con 256 GB y 8 GB de RAM. Funcionando perfectamente, con marcas mínimas de uso. Se entrega con cargador.',
      vendedor: 'Lucía Fernández',
      telefono: '+54 9 11 5555-0303',
      fecha: new Date(ahora - 172800000).toISOString(),
      imagenes: [FOTOS[2]],
    },
  ]

  const bulk = await peticion('POST', `/${DB}/_bulk_docs`, { body: { docs } })
  const texto = await bulk.text()
  let resultado = []
  try {
    resultado = JSON.parse(texto)
  } catch {
    resultado = []
  }
  const fallos = (Array.isArray(resultado) ? resultado : []).filter((item) => item.error)
  if (!bulk.ok || fallos.length) {
    throw new Error(`Falló el seed: ${JSON.stringify(fallos.length ? fallos : texto)}`)
  }
  console.log(`Seed insertado: ${docs.length} anuncios con foto.`)
}

async function verificar() {
  const respuesta = await peticion('GET', `/${DB}/_all_docs?include_docs=true`)
  const datos = await respuesta.json()
  const total = (datos.rows || []).length
  console.log(`Verificación: ${total} documento(s) visibles en ${DB}.`)

  const preflight = await fetch(`${BASE}/${DB}/_all_docs`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://ejemplo-externo.com',
      'Access-Control-Request-Method': 'GET',
    },
  })
  console.log(
    `Preflight CORS: HTTP ${preflight.status}, allow-origin=${preflight.headers.get('access-control-allow-origin')}`
  )
}

async function main() {
  console.log(`Backend: ${BASE} | Base de datos: ${DB}`)
  await configurarCors()
  await crearBases()
  await sembrarAnuncios()
  await verificar()
}

main().catch((error) => {
  console.error('init-couchdb.mjs:', error)
  process.exit(1)
})

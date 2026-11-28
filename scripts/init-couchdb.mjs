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

// Fotos de Wikimedia Commons del modelo exacto anunciado (verificadas HTTP 200).
const FOTOS = {
  iphone15pro: [
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Back_view_of_iPhone_15_Pro_Natural_titanium.jpg/1280px-Back_view_of_iPhone_15_Pro_Natural_titanium.jpg',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/IPhone_15_pro_model.jpg/1280px-IPhone_15_pro_model.jpg',
  ],
  s23ultra: [
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00318_RAW-Export_cens.png/1280px-Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00318_RAW-Export_cens.png',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00324_RAW-Export_cens.png/1280px-Samsung_Galaxy_S23_Ultra%2C_512_GB%2C_Lavender_20230416_HOF00324_RAW-Export_cens.png',
  ],
  note14proplus: [
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Redmi_Note_14_ProPlus.jpg/1280px-Redmi_Note_14_ProPlus.jpg',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Redmi_Note_14_Pro_Plus_Xiaomi_Store.jpg/1280px-Redmi_Note_14_Pro_Plus_Xiaomi_Store.jpg',
  ],
}

const FOTOS_POR_ID = {
  'seed-iphone-15-pro': FOTOS.iphone15pro,
  'seed-galaxy-s23-ultra': FOTOS.s23ultra,
  'seed-redmi-note-14-pro-plus': FOTOS.note14proplus,
}
const URLS_LEGACY = [
  'photo-1578303512597-81e6cc155b3e',
  'photo-1511707171634-5f897ff02aa9',
  'photo-1580910051074-3eb694886505',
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
  const respuesta = await peticion('GET', `/${DB}/_all_docs?include_docs=true`)
  const datos = await respuesta.json()
  const existentes = (datos.rows || [])
    .map((fila) => fila.doc)
    .filter((doc) => doc && !String(doc._id).startsWith('_design/'))

  // Reemplazamos solo nuestros seeds anteriores; nunca tocamos anuncios creados
  // por usuarios ni sus attachments.
  const obsoletos = existentes.filter((doc) => {
    const esperadas = FOTOS_POR_ID[doc._id]
    const fotosDifieren =
      !!esperadas && JSON.stringify(doc.imagenes || []) !== JSON.stringify(esperadas)
    const usaFotosViejas = (doc.imagenes || []).some((url) =>
      URLS_LEGACY.some((vieja) => String(url).includes(vieja))
    )
    return fotosDifieren || usaFotosViejas
  })
  if (obsoletos.length) {
    const borrado = await peticion('POST', `/${DB}/_bulk_docs`, {
      body: {
        docs: obsoletos.map((doc) => ({
          _id: doc._id,
          _rev: doc._rev,
          _deleted: true,
        })),
      },
    })
    if (!borrado.ok) throw new Error('No se pudieron reemplazar los anuncios seed anteriores')
    console.log(`Seed anterior reemplazado: ${obsoletos.length} documento(s).`)
  }

  const ahora = Date.now()
  const docs = [
    {
      _id: 'seed-iphone-15-pro',
      type: 'celular',
      titulo: 'iPhone 15 Pro 256GB Titanio Natural',
      marca: 'Apple',
      modelo: 'iPhone 15 Pro',
      sistema: 'iOS',
      pantalla: '6.1',
      precio: 1199,
      estado: 'Como nuevo',
      descripcion:
        'iPhone 15 Pro de 256 GB en titanio natural. Batería al 96%, sin rayones y con caja original. Incluye cable y dos fundas.',
      vendedor: 'María Rodríguez',
      telefono: '+54 9 11 5555-0101',
      fecha: new Date(ahora).toISOString(),
      imagenes: FOTOS.iphone15pro,
    },
    {
      _id: 'seed-galaxy-s23-ultra',
      type: 'celular',
      titulo: 'Samsung Galaxy S23 Ultra 512GB Lavanda',
      marca: 'Samsung',
      modelo: 'Galaxy S23 Ultra',
      sistema: 'Android',
      pantalla: '6.8',
      precio: 949,
      estado: 'Como nuevo',
      descripcion:
        'Galaxy S23 Ultra de 512 GB en color lavanda. Incluye S-Pen, caja original y cargador. Sin marcas de uso, garantía al día.',
      vendedor: 'Carlos Méndez',
      telefono: '+54 9 11 5555-0202',
      fecha: new Date(ahora - 86400000).toISOString(),
      imagenes: FOTOS.s23ultra,
    },
    {
      _id: 'seed-redmi-note-14-pro-plus',
      type: 'celular',
      titulo: 'Xiaomi Redmi Note 14 Pro+ 5G 256GB',
      marca: 'Xiaomi',
      modelo: 'Redmi Note 14 Pro Plus',
      sistema: 'Android',
      pantalla: '6.67',
      precio: 379,
      estado: 'Nuevo',
      descripcion:
        'Redmi Note 14 Pro+ 5G con 256 GB y 12 GB de RAM. Sellado, con garantía oficial y cargador incluido. Envío a todo el país.',
      vendedor: 'Lucía Fernández',
      telefono: '+54 9 11 5555-0303',
      fecha: new Date(ahora - 172800000).toISOString(),
      imagenes: FOTOS.note14proplus,
    },
  ]

  const idsActuales = new Set(
    existentes.filter((doc) => !obsoletos.includes(doc)).map((doc) => doc._id)
  )
  const aInsertar = docs.filter((doc) => !idsActuales.has(doc._id))
  if (!aInsertar.length) {
    console.log('Seed ya actualizado: las fotos coinciden con los modelos anunciados.')
    return
  }

  const bulk = await peticion('POST', `/${DB}/_bulk_docs`, { body: { docs: aInsertar } })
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
  console.log(`Seed insertado: ${aInsertar.length} anuncios con 2 fotos del modelo exacto.`)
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

import axios from 'axios'

export const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="#f5f5f5"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="38" fill="#9e9e9e">Sin imagen</text></svg>'
  )

const BASE = (import.meta.env.VITE_COUCHDB_URL || '/couchdb').replace(/\/$/, '')
const DB = import.meta.env.VITE_COUCHDB_DB || 'fpi-imagenes'
const USER = import.meta.env.VITE_COUCHDB_USER || ''
const PASS = import.meta.env.VITE_COUCHDB_PASS || ''

export const api = axios.create({
  baseURL: `${BASE}/${DB}`,
  timeout: 20000,
})

if (USER) {
  api.defaults.auth = { username: USER, password: PASS }
}

// PouchDB Server funciona en "admin party": rechaza Basic Auth con 401.
// Ante el primer 401 quitamos la autenticación global y repetimos la petición.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config || {}
    if (error.response?.status === 401 && !config.__retriedNoAuth && USER) {
      config.__retriedNoAuth = true
      api.defaults.auth = null
      config.auth = null
      if (config.headers) {
        delete config.headers.Authorization
        delete config.headers.authorization
      }
      return api.request(config)
    }
    return Promise.reject(error)
  }
)

export function buildImageUrls(doc = {}) {
  const urls = []
  const push = (url) => {
    if (typeof url === 'string' && url.trim() && !urls.includes(url)) {
      urls.push(url)
    }
  }

  const attachments = doc._attachments || {}
  Object.keys(attachments).forEach((name) => {
    const info = attachments[name] || {}
    const esImagen =
      (info.content_type || '').startsWith('image/') ||
      /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(name)
    if (!esImagen || !doc._id) return
    const rev = doc._rev ? `?rev=${encodeURIComponent(doc._rev)}` : ''
    push(
      `${BASE}/${DB}/${encodeURIComponent(doc._id)}/${encodeURIComponent(name)}${rev}`
    )
  })

  const imagenes = doc.imagenes
  if (Array.isArray(imagenes)) {
    imagenes.forEach((item) => push(typeof item === 'string' ? item : item?.url))
  } else if (typeof imagenes === 'string') {
    push(imagenes)
  }

  push(doc.imagen)
  push(doc.image)

  return urls
}

export function normalizarDoc(doc = {}) {
  const imagenes = buildImageUrls(doc)
  return {
    id: doc._id || doc.id || '',
    _id: doc._id || doc.id || '',
    _rev: doc._rev || '',
    titulo: doc.titulo || doc.title || 'Celular sin título',
    marca: doc.marca || '',
    modelo: doc.modelo || '',
    sistema: doc.sistema || '',
    pantalla: doc.pantalla || '',
    precio: Number(doc.precio) || 0,
    estado: doc.estado || '',
    descripcion: doc.descripcion || '',
    vendedor: doc.vendedor || '',
    telefono: doc.telefono || '',
    fecha: doc.fecha || '',
    imagenes,
    imagen: imagenes[0] || '',
    raw: doc,
  }
}

function tieneDatosDeCelular(doc) {
  if (!doc) return false
  const campos = [
    'titulo',
    'marca',
    'modelo',
    'sistema',
    'precio',
    'descripcion',
    'vendedor',
  ]
  return campos.some((campo) => doc[campo] !== undefined && doc[campo] !== '')
}

export async function obtenerAnuncios() {
  const { data } = await api.get('/_all_docs', {
    params: { include_docs: true, descending: true },
  })
  return (data.rows || [])
    .map((row) => row.doc)
    .filter(
      (doc) => doc && !String(doc._id).startsWith('_design/') && tieneDatosDeCelular(doc)
    )
    .map(normalizarDoc)
}

export async function obtenerAnuncioPorId(id) {
  const { data } = await api.get(`/${encodeURIComponent(id)}`)
  return normalizarDoc(data)
}

function sanitizarNombre(nombre, index) {
  const original = String(nombre || `foto-${index + 1}`)
  const extension =
    (original.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const base =
    original
      .replace(/\.[^.]+$/, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40) || `foto-${index + 1}`
  return `${base}-${Date.now()}-${index + 1}.${extension}`
}

export async function subirFoto(docId, rev, archivo, index = 0) {
  const nombre = sanitizarNombre(archivo?.name, index)
  const mime = archivo?.type || 'image/jpeg'
  const { data } = await api.put(
    `/${encodeURIComponent(docId)}/${encodeURIComponent(nombre)}?rev=${encodeURIComponent(rev)}`,
    archivo,
    { headers: { 'Content-Type': mime } }
  )
  return data
}

function leerComoDataURL(archivo) {
  return new Promise((resolve) => {
    const lector = new FileReader()
    lector.onload = () => resolve(typeof lector.result === 'string' ? lector.result : '')
    lector.onerror = () => resolve('')
    lector.readAsDataURL(archivo)
  })
}

export async function crearAnuncio(datos = {}, archivosFotos = []) {
  const documento = {
    type: 'celular',
    fecha: new Date().toISOString(),
    ...datos,
    imagenes: [],
  }

  const { data: creado } = await api.post('', documento)
  let id = creado.id
  let rev = creado.rev

  for (const [index, archivo] of archivosFotos.entries()) {
    try {
      const respuesta = await subirFoto(id, rev, archivo, index)
      rev = respuesta.rev || rev
    } catch (error) {
      console.warn('No se pudo subir el adjunto, se intentará seguir:', error)
    }
  }

  try {
    const { data: finalDoc } = await api.get(`/${encodeURIComponent(id)}`)
    return normalizarDoc(finalDoc)
  } catch {
    // Último recurso: guardar las fotos como dataURL dentro del documento.
    const dataUrls = await Promise.all(
      archivosFotos.filter((f) => (f?.type || '').startsWith('image/')).map(leerComoDataURL)
    )
    return normalizarDoc({
      ...documento,
      _id: id,
      _rev: rev,
      imagenes: dataUrls.filter(Boolean),
    })
  }
}

const celularesService = {
  api,
  buildImageUrls,
  normalizarDoc,
  obtenerAnuncios,
  obtenerAnuncioPorId,
  subirFoto,
  crearAnuncio,
}

export default celularesService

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

const MAX_LADO_IMAGEN = 1600
const CALIDAD_JPEG = 0.85
const TIPOS_SIN_OPTIMIZAR = ['image/gif', 'image/svg+xml']

// Normaliza y reduce las fotos antes de subirlas: evita fallos por imágenes
// gigantes y unifica el formato para que el navegador siempre pueda mostrarlas.
async function optimizarImagen(archivo) {
  const tipoOriginal = String(archivo?.type || '').toLowerCase()
  const nombreOriginal = String(archivo?.name || 'foto.jpg')

  if (
    TIPOS_SIN_OPTIMIZAR.includes(tipoOriginal) ||
    /\.(gif|svg)$/i.test(nombreOriginal)
  ) {
    return {
      blob: archivo,
      nombre: nombreOriginal,
      mime: tipoOriginal || 'image/jpeg',
    }
  }

  try {
    if (typeof createImageBitmap !== 'function') {
      throw new Error('createImageBitmap no está disponible')
    }
    const bitmap = await createImageBitmap(archivo)
    const escala = Math.min(
      1,
      MAX_LADO_IMAGEN / Math.max(bitmap.width, bitmap.height)
    )
    const ancho = Math.max(1, Math.round(bitmap.width * escala))
    const alto = Math.max(1, Math.round(bitmap.height * escala))
    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto
    const contexto = canvas.getContext('2d')
    if (!contexto) throw new Error('No se pudo crear el contexto 2D')
    contexto.fillStyle = '#ffffff'
    contexto.fillRect(0, 0, ancho, alto)
    contexto.drawImage(bitmap, 0, 0, ancho, alto)
    if (typeof bitmap.close === 'function') bitmap.close()

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', CALIDAD_JPEG)
    )
    if (!blob) throw new Error('canvas.toBlob devolvió vacío')

    const base = nombreOriginal.replace(/\.[^.]+$/, '') || 'foto'
    return { blob, nombre: `${base}.jpg`, mime: 'image/jpeg' }
  } catch (error) {
    console.warn('Se subirá la imagen original (no se pudo optimizar):', error)
    return {
      blob: archivo,
      nombre: nombreOriginal,
      mime: tipoOriginal || 'image/jpeg',
    }
  }
}

async function subirArchivoPreparado(docId, rev, preparada, index = 0) {
  const nombre = sanitizarNombre(preparada?.nombre, index)
  const mime = preparada?.mime || 'image/jpeg'
  const contenido = await preparada.blob.arrayBuffer()
  const { data } = await api.put(
    `/${encodeURIComponent(docId)}/${encodeURIComponent(nombre)}?rev=${encodeURIComponent(rev)}`,
    contenido,
    {
      headers: { 'Content-Type': mime },
      transformRequest: [(datos) => datos],
      maxBodyLength: Infinity,
    }
  )
  return data
}

export async function subirFoto(docId, rev, archivo, index = 0) {
  const preparada = await optimizarImagen(archivo)
  return subirArchivoPreparado(docId, rev, preparada, index)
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
  const listaArchivos = (archivosFotos || []).filter(Boolean)
  const documento = {
    type: 'celular',
    fecha: new Date().toISOString(),
    ...datos,
    imagenes: Array.isArray(datos.imagenes) ? datos.imagenes : [],
  }

  const { data: creado } = await api.post('', documento)
  let id = creado.id
  let rev = creado.rev

  const preparadas = []
  for (const [index, archivo] of listaArchivos.entries()) {
    try {
      const preparada = await optimizarImagen(archivo)
      preparadas.push({ ...preparada, index, original: archivo })
    } catch (error) {
      console.warn('No se pudo preparar la imagen:', error)
      preparadas.push({
        blob: archivo,
        nombre: archivo?.name || `foto-${index + 1}.jpg`,
        mime: archivo?.type || 'image/jpeg',
        index,
        original: archivo,
      })
    }
  }

  let subidas = 0
  const fallidas = []
  for (const preparada of preparadas) {
    try {
      const respuesta = await subirArchivoPreparado(id, rev, preparada, preparada.index)
      rev = respuesta.rev || rev
      subidas += 1
    } catch (error) {
      console.warn('No se pudo subir el adjunto:', error)
      fallidas.push(preparada)
    }
  }

  let finalDoc = null
  try {
    const { data } = await api.get(`/${encodeURIComponent(id)}`)
    finalDoc = data
  } catch (error) {
    console.warn('No se pudo releer el anuncio recién creado:', error)
  }

  // Respaldo: si un adjunto falló, la foto se guarda dentro del documento como
  // data URL. Así el anuncio nunca queda publicado "sin imagen".
  let advertenciaFotos = ''
  const adjuntos = Object.keys(finalDoc?._attachments || {}).length
  let aEmbeber = fallidas

  if (preparadas.length && finalDoc && adjuntos === 0) {
    aEmbeber = preparadas
    advertenciaFotos =
      'Las fotos se guardaron dentro del anuncio porque no pudieron subirse como archivos adjuntos.'
  } else if (fallidas.length && (finalDoc || subidas === 0)) {
    advertenciaFotos =
      'Algunas fotos se guardaron dentro del anuncio porque no pudieron subirse como archivos adjuntos.'
  }
  if (!finalDoc && subidas === 0) aEmbeber = preparadas

  if (aEmbeber.length && (finalDoc || subidas === 0)) {
    const dataUrls = []
    for (const preparada of aEmbeber) {
      const url = await leerComoDataURL(preparada.blob)
      if (url) dataUrls.push(url)
    }

    if (dataUrls.length) {
      const imagenesPrevias = Array.isArray(finalDoc?.imagenes) ? finalDoc.imagenes : []
      const docActualizado = {
        ...(finalDoc || documento),
        _id: id,
        _rev: rev,
        imagenes: [...imagenesPrevias, ...dataUrls],
      }
      try {
        const { data: guardado } = await api.put(
          `/${encodeURIComponent(id)}`,
          docActualizado
        )
        rev = guardado.rev || rev
        finalDoc = { ...docActualizado, _rev: rev }
      } catch (error) {
        console.warn('Tampoco se pudieron embeber las fotos en el anuncio:', error)
        advertenciaFotos =
          'El anuncio se publicó, pero no se pudieron guardar las fotos. Volvé a intentarlo.'
      }
    }
  }

  const normalizado = normalizarDoc(
    finalDoc || { ...documento, _id: id, _rev: rev }
  )
  if (advertenciaFotos) normalizado.advertenciaFotos = advertenciaFotos
  return normalizado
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

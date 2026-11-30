import { defineStore } from 'pinia'

// Historial de compras simuladas. No hay pasarela de pago ni pedidos reales:
// guardamos las confirmaciones del carrito en localStorage para poder mostrar
// estadísticas de la demostración sin depender del backend.
const CLAVE = 'tiendacellphone_ventas_simuladas'
const MAX_VENTAS = 200

function leerGuardado() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || '[]')
    return Array.isArray(datos) ? datos.filter((venta) => venta && venta.id) : []
  } catch {
    return []
  }
}

function normalizarItem(item = {}) {
  const id = item.id || item._id || ''
  const cantidad = Math.max(1, Math.floor(Number(item.cantidad) || 1))
  return {
    id,
    titulo: item.titulo || 'Celular',
    marca: item.marca || '',
    precio: Number(item.precio) || 0,
    cantidad,
    imagen: item.imagen || '',
  }
}

export const useVentasStore = defineStore('ventas', {
  state: () => ({ ventas: leerGuardado() }),

  getters: {
    totalVentas: (state) => state.ventas.length,
    unidadesVendidas: (state) =>
      state.ventas.reduce((total, venta) => total + (Number(venta.unidades) || 0), 0),
    ingresosTotales: (state) =>
      state.ventas.reduce((total, venta) => total + (Number(venta.total) || 0), 0),
    ticketPromedio() {
      return this.totalVentas ? this.ingresosTotales / this.totalVentas : 0
    },
  },

  actions: {
    registrarVenta(items = []) {
      const normalizados = (items || [])
        .map(normalizarItem)
        .filter((item) => item.id && item.cantidad > 0)
      if (!normalizados.length) return null

      const unidades = normalizados.reduce((total, item) => total + item.cantidad, 0)
      const total = normalizados.reduce(
        (suma, item) => suma + item.precio * item.cantidad,
        0
      )

      const venta = {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fecha: new Date().toISOString(),
        origen: 'simulada',
        items: normalizados,
        unidades,
        total,
      }

      this.ventas.unshift(venta)
      if (this.ventas.length > MAX_VENTAS) this.ventas.length = MAX_VENTAS
      this.persistir()
      return venta
    },

    vaciar() {
      this.ventas = []
      this.persistir()
    },

    persistir() {
      try {
        localStorage.setItem(CLAVE, JSON.stringify(this.ventas))
      } catch {
        // Sin almacenamiento disponible el historial vive solo en memoria.
      }
    },
  },
})

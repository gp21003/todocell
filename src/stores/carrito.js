import { defineStore } from 'pinia'

const CLAVE = 'tiendacellphone_carrito'

function leerGuardado() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || '[]')
    return Array.isArray(datos) ? datos : []
  } catch {
    return []
  }
}

export const useCarritoStore = defineStore('carrito', {
  state: () => ({ items: leerGuardado() }),

  getters: {
    cantidadTotal: (state) =>
      state.items.reduce((total, item) => total + (Number(item.cantidad) || 0), 0),
    total: (state) =>
      state.items.reduce(
        (suma, item) => suma + (Number(item.precio) || 0) * (Number(item.cantidad) || 0),
        0
      ),
  },

  actions: {
    agregar(producto, cantidad = 1) {
      const id = producto?.id || producto?._id
      if (!id) return
      const existente = this.items.find((item) => item.id === id)
      if (existente) {
        existente.cantidad = (Number(existente.cantidad) || 0) + cantidad
      } else {
        this.items.push({
          id,
          titulo: producto.titulo || 'Celular',
          precio: Number(producto.precio) || 0,
          imagen: producto.imagen || '',
          marca: producto.marca || '',
          cantidad,
        })
      }
      this.persistir()
    },

    quitar(id) {
      this.items = this.items.filter((item) => item.id !== id)
      this.persistir()
    },

    incrementar(id) {
      const item = this.items.find((i) => i.id === id)
      if (item) {
        item.cantidad = (Number(item.cantidad) || 0) + 1
        this.persistir()
      }
    },

    decrementar(id) {
      const item = this.items.find((i) => i.id === id)
      if (!item) return
      item.cantidad = (Number(item.cantidad) || 0) - 1
      if (item.cantidad < 1) this.quitar(id)
      else this.persistir()
    },

    actualizarCantidad(id, cantidad) {
      const item = this.items.find((i) => i.id === id)
      if (!item) return
      const valor = Number(cantidad)
      if (!Number.isFinite(valor) || valor < 1) {
        this.quitar(id)
        return
      }
      item.cantidad = Math.floor(valor)
      this.persistir()
    },

    vaciar() {
      this.items = []
      this.persistir()
    },

    persistir() {
      try {
        localStorage.setItem(CLAVE, JSON.stringify(this.items))
      } catch {
        // Almacenamiento no disponible: el carrito sigue funcionando en memoria.
      }
    },
  },
})

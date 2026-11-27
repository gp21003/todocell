import { defineStore } from 'pinia'

export const useFiltrosStore = defineStore('filtros', {
  state: () => ({
    busqueda: '',
    marca: '',
    sistema: '',
    pantalla: '',
    precioMin: null,
    precioMax: null,
    orden: 'recientes',
  }),

  getters: {
    filtrosActivos: (state) =>
      [
        state.busqueda,
        state.marca,
        state.sistema,
        state.pantalla,
        state.precioMin,
        state.precioMax,
        state.orden !== 'recientes' ? state.orden : '',
      ].filter((valor) => valor !== '' && valor !== null && valor !== undefined).length,

    filtrarAnuncios: (state) => (anuncios = []) => {
      const texto = String(state.busqueda || '').trim().toLowerCase()
      const marca = String(state.marca || '').trim().toLowerCase()
      const sistema = String(state.sistema || '').trim().toLowerCase()
      const pantalla = String(state.pantalla || '').trim().toLowerCase()
      const min = state.precioMin === null || state.precioMin === '' ? null : Number(state.precioMin)
      const max = state.precioMax === null || state.precioMax === '' ? null : Number(state.precioMax)

      const resultado = (anuncios || []).filter((anuncio) => {
        if (texto) {
          const buscable = [
            anuncio.titulo,
            anuncio.marca,
            anuncio.modelo,
            anuncio.sistema,
            anuncio.descripcion,
            anuncio.vendedor,
          ]
            .join(' ')
            .toLowerCase()
          if (!buscable.includes(texto)) return false
        }
        if (marca && !String(anuncio.marca || '').toLowerCase().includes(marca)) return false
        if (sistema && !String(anuncio.sistema || '').toLowerCase().includes(sistema)) return false
        if (
          pantalla &&
          !String(anuncio.pantalla || '')
            .toLowerCase()
            .includes(pantalla)
        )
          return false
        const precio = Number(anuncio.precio) || 0
        if (min !== null && !Number.isNaN(min) && precio < min) return false
        if (max !== null && !Number.isNaN(max) && precio > max) return false
        return true
      })

      const orden = state.orden || 'recientes'
      return resultado.sort((a, b) => {
        switch (orden) {
          case 'precio-asc':
            return (Number(a.precio) || 0) - (Number(b.precio) || 0)
          case 'precio-desc':
            return (Number(b.precio) || 0) - (Number(a.precio) || 0)
          case 'marca':
            return String(a.marca || '').localeCompare(String(b.marca || ''))
          case 'recientes':
          default:
            return String(b.fecha || '').localeCompare(String(a.fecha || ''))
        }
      })
    },
  },

  actions: {
    setBusqueda(valor) {
      this.busqueda = valor ?? ''
    },
    setMarca(valor) {
      this.marca = valor ?? ''
    },
    setSistema(valor) {
      this.sistema = valor ?? ''
    },
    setPantalla(valor) {
      this.pantalla = valor ?? ''
    },
    setPrecioMin(valor) {
      this.precioMin = valor === '' || valor === null ? null : Number(valor)
    },
    setPrecioMax(valor) {
      this.precioMax = valor === '' || valor === null ? null : Number(valor)
    },
    setOrden(valor) {
      this.orden = valor || 'recientes'
    },
    limpiarFiltros() {
      this.busqueda = ''
      this.marca = ''
      this.sistema = ''
      this.pantalla = ''
      this.precioMin = null
      this.precioMax = null
      this.orden = 'recientes'
    },
  },
})

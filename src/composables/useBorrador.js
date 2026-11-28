import { reactive, ref, watch } from 'vue'

/**
 * Guarda un objeto reactivo en localStorage con debounce y permite
 * restaurarlo o descartarlo. Las fotos (File) no se serializan.
 */
export function useBorrador(nombre, estadoInicial = {}) {
  const clave = `tiendacellphone_borrador_${nombre}`
  const estado = reactive({ ...estadoInicial })
  const restaurado = ref(false)
  let temporizador = null
  let pausado = false

  function guardar() {
    clearTimeout(temporizador)
    temporizador = setTimeout(() => {
      try {
        localStorage.setItem(clave, JSON.stringify({ ...estado }))
      } catch {
        // Ignorar errores de cuota o almacenamiento deshabilitado.
      }
    }, 350)
  }

  function cargar() {
    pausado = true
    try {
      const crudo = localStorage.getItem(clave)
      if (!crudo) return false
      Object.assign(estado, estadoInicial, JSON.parse(crudo))
      restaurado.value = true
      return true
    } catch {
      return false
    } finally {
      pausado = false
    }
  }

  function limpiar() {
    pausado = true
    clearTimeout(temporizador)
    try {
      localStorage.removeItem(clave)
    } catch {
      // Nada que limpiar si localStorage no está disponible.
    }
    Object.assign(estado, estadoInicial)
    restaurado.value = false
    pausado = false
  }

  watch(estado, () => {
    if (!pausado) guardar()
  }, { deep: true })

  return { estado, restaurado, guardar, limpiar, cargar }
}

export default useBorrador

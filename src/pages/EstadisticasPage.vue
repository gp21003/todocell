<template>
  <q-page class="q-pa-md">
    <div class="row items-start justify-between q-col-gutter-md q-mb-md">
      <div class="col-12 col-md">
        <div class="text-h4 text-weight-bold text-primary">Estadísticas</div>
        <div class="text-caption text-grey-7">
          Resumen de los anuncios publicados y de las compras simuladas de TodoCell.
        </div>
      </div>
      <div class="col-12 col-md-auto">
        <q-btn
          outline
          color="primary"
          icon="refresh"
          label="Actualizar"
          :loading="cargando"
          @click="cargar"
        />
      </div>
    </div>

    <q-banner class="bg-amber-1 text-brown-9 rounded-borders q-mb-md" role="note">
      <template #avatar>
        <q-icon name="science" color="warning" size="28px" />
      </template>
      <div class="text-weight-bold">Las compras son simuladas</div>
      <div class="text-body2">
        Esta tienda es una demostración académica: no se procesan pagos ni se envían pedidos.
        Las métricas de ventas reflejan únicamente las compras simuladas confirmadas desde el
        carrito en este navegador.
      </div>
    </q-banner>

    <q-banner v-if="error" class="bg-negative text-white rounded-borders q-mb-md">
      <template #avatar><q-icon name="wifi_off" /></template>
      No se pudieron cargar los anuncios. Las métricas de compras simuladas siguen disponibles.
      <template #action>
        <q-btn flat color="white" label="Reintentar" @click="cargar" />
      </template>
    </q-banner>

    <div v-if="cargando" class="row q-col-gutter-md">
      <div v-for="n in 6" :key="n" class="col-6 col-sm-4 col-md-2">
        <q-card flat bordered>
          <q-card-section>
            <q-skeleton type="circle" size="26px" />
            <q-skeleton type="text" width="70%" class="q-mt-sm" />
            <q-skeleton type="text" width="45%" />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <template v-else>
      <div class="row q-col-gutter-md q-mb-md">
        <div v-for="kpi in kpis" :key="kpi.id" class="col-6 col-sm-4 col-md-2">
          <q-card flat bordered class="kpi-card full-height">
            <q-card-section>
              <div class="row items-center justify-between no-wrap">
                <q-icon :name="kpi.icon" color="primary" size="26px" />
                <q-badge
                  v-if="kpi.simulado"
                  color="warning"
                  text-color="dark"
                  label="SIMULADO"
                />
              </div>
              <div class="text-h6 text-weight-bold q-mt-sm">{{ kpi.value }}</div>
              <div class="text-caption text-grey-7">{{ kpi.label }}</div>
              <div v-if="kpi.detalle" class="text-caption text-grey-6 q-mt-xs">
                {{ kpi.detalle }}
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="row q-col-gutter-md">
        <div class="col-12 col-md-6">
          <q-card flat bordered class="full-height">
            <q-card-section>
              <div class="text-subtitle1 text-weight-bold">Anuncios por marca</div>
              <div class="text-caption text-grey-7 q-mb-md">
                {{ totalAnuncios }} anuncio(s) en la base de datos
              </div>

              <div v-if="!marcas.length" class="empty-chart">
                <q-icon name="smartphone" size="38px" color="grey-5" />
                <div class="text-grey-7 q-mt-sm">Todavía no hay anuncios publicados.</div>
                <q-btn
                  flat
                  color="primary"
                  label="Publicar el primero"
                  to="/nuevo"
                  class="q-mt-sm"
                />
              </div>

              <template v-else>
                <div v-for="fila in marcas" :key="fila.label" class="bar-row q-mb-sm">
                  <div class="text-caption text-grey-8 ellipsis">{{ fila.label }}</div>
                  <div
                    class="bar-track"
                    role="img"
                    :aria-label="`${fila.label}: ${fila.count} anuncio(s), ${fila.pct}%`"
                  >
                    <div
                      class="bar-fill"
                      :style="{ width: `${fila.ancho}%`, background: fila.color }"
                    />
                  </div>
                  <div class="text-caption text-weight-medium text-no-wrap">
                    {{ fila.count }} · {{ fila.pct }}%
                  </div>
                </div>
              </template>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-6">
          <q-card flat bordered class="full-height">
            <q-card-section>
              <div class="text-subtitle1 text-weight-bold">Anuncios por rango de precio</div>
              <div class="text-caption text-grey-7 q-mb-md">
                Precio promedio: {{ formatearMoneda(precioPromedio) }}
              </div>

              <div
                v-for="fila in rangosPrecio"
                :key="fila.label"
                class="bar-row q-mb-sm"
              >
                <div class="text-caption text-grey-8 ellipsis">{{ fila.label }}</div>
                <div
                  class="bar-track"
                  role="img"
                  :aria-label="`${fila.label}: ${fila.count} anuncio(s)`"
                >
                  <div
                    class="bar-fill"
                    :style="{ width: `${fila.ancho}%`, background: fila.color }"
                  />
                </div>
                <div class="text-caption text-weight-medium text-no-wrap">
                  {{ fila.count }} · {{ fila.pct }}%
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-7">
          <q-card flat bordered class="full-height">
            <q-card-section>
              <div class="row items-center justify-between no-wrap">
                <div>
                  <div class="text-subtitle1 text-weight-bold">Compras simuladas · últimos 7 días</div>
                  <div class="text-caption text-grey-7">Unidades confirmadas por día</div>
                </div>
                <q-chip dense color="warning" text-color="dark" label="Simulado" />
              </div>

              <div v-if="!ventas.totalVentas" class="empty-chart">
                <q-icon name="shopping_cart_off" size="38px" color="grey-5" />
                <div class="text-grey-7 q-mt-sm">Todavía no hay compras simuladas.</div>
                <div class="text-caption text-grey-6">
                  Agregá celulares al carrito y presioná “Comprar” para ver estas métricas.
                </div>
                <q-btn
                  flat
                  color="primary"
                  label="Ir a la tienda"
                  to="/"
                  class="q-mt-sm"
                />
              </div>

              <template v-else>
                <div class="chart-dias q-mt-md">
                  <div v-for="dia in comprasPorDia" :key="dia.clave" class="dia-col">
                    <div class="dia-valor text-caption text-weight-medium">
                      {{ dia.unidades || '' }}
                    </div>
                    <div
                      class="dia-track"
                      role="img"
                      :aria-label="`${dia.etiqueta}: ${dia.unidades} unidad(es), ${formatearMoneda(dia.total)}`"
                      :title="`${dia.etiqueta}: ${dia.unidades} unidad(es) · ${formatearMoneda(dia.total)}`"
                    >
                      <div
                        class="dia-fill"
                        :class="{ 'dia-fill--vacio': !dia.unidades }"
                        :style="{ height: dia.unidades ? `${dia.altura}%` : '2px' }"
                      />
                    </div>
                    <div class="dia-label text-caption text-grey-7">{{ dia.etiqueta }}</div>
                  </div>
                </div>
                <div v-if="!hayVentasSemana" class="text-caption text-grey-6 q-mt-sm">
                  Sin compras simuladas en los últimos 7 días. El historial total tiene
                  {{ ventas.totalVentas }} compra(s).
                </div>
              </template>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-5">
          <q-card flat bordered class="full-height">
            <q-card-section>
              <div class="text-subtitle1 text-weight-bold">Anuncios por sistema operativo</div>
              <div class="text-caption text-grey-7 q-mb-md">
                Composición del catálogo
              </div>

              <div v-if="!sistemas.length" class="empty-chart">
                <q-icon name="android" size="38px" color="grey-5" />
                <div class="text-grey-7 q-mt-sm">Sin datos para graficar.</div>
              </div>

              <div v-else class="row items-center justify-center q-col-gutter-md">
                <div class="col-auto">
                  <div
                    class="donut"
                    :style="{ background: sistemasDonut }"
                    role="img"
                    :aria-label="resumenSistemas"
                  >
                    <div class="donut-hole">
                      <div class="text-h5 text-weight-bold">{{ totalSistemas }}</div>
                      <div class="text-caption text-grey-7">anuncios</div>
                    </div>
                  </div>
                </div>
                <div class="col">
                  <div
                    v-for="sistema in sistemas"
                    :key="sistema.label"
                    class="row items-center no-wrap q-gutter-sm q-mb-xs"
                  >
                    <span class="legend-dot" :style="{ background: sistema.color }" />
                    <span class="text-body2 ellipsis">{{ sistema.label }}</span>
                    <span class="text-caption text-grey-7 text-no-wrap">
                      {{ sistema.count }} · {{ sistema.pct }}%
                    </span>
                  </div>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-5">
          <q-card flat bordered class="full-height">
            <q-card-section>
              <div class="row items-center justify-between no-wrap">
                <div>
                  <div class="text-subtitle1 text-weight-bold">Marcas más vendidas</div>
                  <div class="text-caption text-grey-7">Unidades e ingresos simulados</div>
                </div>
                <q-chip dense color="warning" text-color="dark" label="Simulado" />
              </div>

              <div v-if="!marcasVendidas.length" class="empty-chart">
                <q-icon name="insights" size="38px" color="grey-5" />
                <div class="text-grey-7 q-mt-sm">Sin ventas simuladas registradas.</div>
              </div>

              <template v-else>
                <div
                  v-for="marca in marcasVendidas"
                  :key="marca.label"
                  class="q-mt-md"
                >
                  <div class="row items-center justify-between q-mb-xs">
                    <span class="text-body2 text-weight-medium ellipsis">{{ marca.label }}</span>
                    <span class="text-caption text-grey-7 text-no-wrap">
                      {{ marca.unidades }} u. · {{ formatearMoneda(marca.ingreso) }}
                    </span>
                  </div>
                  <div
                    class="bar-track"
                    role="img"
                    :aria-label="`${marca.label}: ${marca.unidades} unidades`"
                  >
                    <div
                      class="bar-fill"
                      :style="{ width: `${marca.ancho}%`, background: marca.color }"
                    />
                  </div>
                </div>
              </template>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-12 col-md-7">
          <q-card flat bordered class="full-height">
            <q-card-section>
              <div class="row items-center justify-between no-wrap q-mb-sm">
                <div>
                  <div class="text-subtitle1 text-weight-bold">Últimas compras simuladas</div>
                  <div class="text-caption text-grey-7">
                    Guardadas en este navegador · {{ ventas.totalVentas }} en total
                  </div>
                </div>
                <q-btn
                  v-if="ventas.totalVentas"
                  flat
                  dense
                  color="negative"
                  icon="delete_sweep"
                  label="Borrar historial"
                  @click="confirmarBorrado = true"
                />
              </div>

              <div v-if="!ventasRecientes.length" class="empty-chart">
                <q-icon name="receipt_long" size="38px" color="grey-5" />
                <div class="text-grey-7 q-mt-sm">El historial está vacío.</div>
              </div>

              <q-list v-else separator>
                <q-item v-for="venta in ventasRecientes" :key="venta.id" class="q-px-none">
                  <q-item-section avatar>
                    <q-avatar color="primary" text-color="white" icon="receipt_long" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label lines="2">{{ resumenVenta(venta) }}</q-item-label>
                    <q-item-label caption>
                      {{ formatearFecha(venta.fecha) }} · {{ venta.unidades }} unidad(es) ·
                      compra simulada
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side class="text-primary text-weight-bold">
                    {{ formatearMoneda(venta.total) }}
                  </q-item-section>
                </q-item>
              </q-list>
            </q-card-section>
          </q-card>
        </div>
      </div>
    </template>

    <q-dialog v-model="confirmarBorrado">
      <q-card style="max-width: 420px">
        <q-card-section class="text-h6">Borrar historial simulado</q-card-section>
        <q-card-section class="text-grey-8">
          Se eliminarán las {{ ventas.totalVentas }} compras simuladas guardadas en este
          navegador. Los anuncios publicados no se modifican.
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" v-close-popup />
          <q-btn color="negative" label="Borrar historial" @click="borrarHistorial" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { obtenerAnuncios } from 'services/celularesService'
import { useVentasStore } from 'stores/ventas'

const $q = useQuasar()
const ventas = useVentasStore()

const anuncios = ref([])
const cargando = ref(true)
const error = ref(false)
const confirmarBorrado = ref(false)

const PALETA = [
  '#d81b60',
  '#8e24aa',
  '#3949ab',
  '#00897b',
  '#f4511e',
  '#fdd835',
  '#6d4c41',
  '#546e7a',
  '#00acc1',
  '#7cb342',
]

const formatoMoneda = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

function formatearMoneda(valor) {
  return `$${formatoMoneda.format(Number(valor) || 0)}`
}

function formatearFecha(valor) {
  const fecha = new Date(valor)
  return Number.isNaN(fecha.getTime()) ? '—' : formatoFecha.format(fecha)
}

function claveDia(valor) {
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return ''
  fecha.setHours(0, 0, 0, 0)
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

function agruparPor(items, campo, inicioPaleta = 0) {
  const mapa = new Map()
  ;(items || []).forEach((item) => {
    const valor = String(item[campo] || '').trim() || 'Sin dato'
    mapa.set(valor, (mapa.get(valor) || 0) + 1)
  })

  const total = (items || []).length || 1
  const filas = [...mapa.entries()]
    .map(([label, count], index) => ({
      label,
      count,
      color: PALETA[(inicioPaleta + index) % PALETA.length],
      pct: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))

  const max = Math.max(1, ...filas.map((fila) => fila.count))
  return filas.map((fila) => ({
    ...fila,
    ancho: Math.max(4, Math.round((fila.count / max) * 100)),
  }))
}

const totalAnuncios = computed(() => anuncios.value.length)
const valorInventario = computed(() =>
  anuncios.value.reduce((total, anuncio) => total + (Number(anuncio.precio) || 0), 0)
)
const precioPromedio = computed(() =>
  totalAnuncios.value ? valorInventario.value / totalAnuncios.value : 0
)
const precioMin = computed(() =>
  totalAnuncios.value
    ? Math.min(...anuncios.value.map((anuncio) => Number(anuncio.precio) || 0))
    : 0
)
const precioMax = computed(() =>
  totalAnuncios.value
    ? Math.max(...anuncios.value.map((anuncio) => Number(anuncio.precio) || 0))
    : 0
)

const kpis = computed(() => [
  {
    id: 'anuncios',
    icon: 'smartphone',
    label: 'Anuncios publicados',
    value: String(totalAnuncios.value),
  },
  {
    id: 'inventario',
    icon: 'inventory_2',
    label: 'Valor del inventario',
    value: formatearMoneda(valorInventario.value),
  },
  {
    id: 'promedio',
    icon: 'functions',
    label: 'Precio promedio',
    value: formatearMoneda(precioPromedio.value),
    detalle: totalAnuncios.value
      ? `Rango ${formatearMoneda(precioMin.value)} – ${formatearMoneda(precioMax.value)}`
      : 'Sin anuncios',
  },
  {
    id: 'compras',
    icon: 'receipt_long',
    label: 'Compras simuladas',
    value: String(ventas.totalVentas),
    detalle: 'Historial de este navegador',
    simulado: true,
  },
  {
    id: 'unidades',
    icon: 'shopping_bag',
    label: 'Unidades vendidas',
    value: String(ventas.unidadesVendidas),
    detalle: 'En compras simuladas',
    simulado: true,
  },
  {
    id: 'ingresos',
    icon: 'payments',
    label: 'Ingresos simulados',
    value: formatearMoneda(ventas.ingresosTotales),
    detalle: ventas.totalVentas
      ? `Ticket promedio ${formatearMoneda(ventas.ticketPromedio)}`
      : 'Sin compras registradas',
    simulado: true,
  },
])

const marcas = computed(() => agruparPor(anuncios.value, 'marca'))
const sistemas = computed(() => agruparPor(anuncios.value, 'sistema', 2))
const totalSistemas = computed(() =>
  sistemas.value.reduce((total, sistema) => total + sistema.count, 0)
)
const resumenSistemas = computed(() =>
  sistemas.value.map((sistema) => `${sistema.label}: ${sistema.count}`).join(', ')
)
const sistemasDonut = computed(() => {
  if (!sistemas.value.length || !totalSistemas.value) {
    return 'conic-gradient(#eeeeee 0% 100%)'
  }
  let acumulado = 0
  const partes = sistemas.value.map((sistema) => {
    const inicio = acumulado
    acumulado += (sistema.count / totalSistemas.value) * 100
    return `${sistema.color} ${inicio}% ${acumulado}%`
  })
  return `conic-gradient(${partes.join(', ')})`
})

const RANGOS_PRECIO = [
  { label: 'Menos de $300', test: (precio) => precio < 300 },
  { label: '$300 – $599', test: (precio) => precio >= 300 && precio < 600 },
  { label: '$600 – $899', test: (precio) => precio >= 600 && precio < 900 },
  { label: '$900 – $1.199', test: (precio) => precio >= 900 && precio < 1200 },
  { label: '$1.200 o más', test: (precio) => precio >= 1200 },
]

const rangosPrecio = computed(() => {
  const total = totalAnuncios.value || 1
  const filas = RANGOS_PRECIO.map((rango, index) => {
    const count = anuncios.value.filter((anuncio) =>
      rango.test(Number(anuncio.precio) || 0)
    ).length
    return {
      label: rango.label,
      count,
      color: PALETA[index % PALETA.length],
      pct: Math.round((count / total) * 100),
    }
  })
  const max = Math.max(1, ...filas.map((fila) => fila.count))
  return filas.map((fila) => ({
    ...fila,
    ancho: fila.count ? Math.max(4, Math.round((fila.count / max) * 100)) : 0,
  }))
})

const comprasPorDia = computed(() => {
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const dias = []

  for (let i = 6; i >= 0; i -= 1) {
    const fecha = new Date(hoy)
    fecha.setDate(hoy.getDate() - i)
    dias.push({
      clave: claveDia(fecha),
      etiqueta: fecha.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric' }),
      unidades: 0,
      total: 0,
    })
  }

  const mapa = new Map(dias.map((dia) => [dia.clave, dia]))
  ventas.ventas.forEach((venta) => {
    const dia = mapa.get(claveDia(venta.fecha))
    if (!dia) return
    dia.unidades += Number(venta.unidades) || 0
    dia.total += Number(venta.total) || 0
  })

  const max = Math.max(1, ...dias.map((dia) => dia.unidades))
  return dias.map((dia) => ({
    ...dia,
    altura: dia.unidades ? Math.max(8, Math.round((dia.unidades / max) * 100)) : 0,
  }))
})
const hayVentasSemana = computed(() =>
  comprasPorDia.value.some((dia) => dia.unidades > 0)
)

const marcasVendidas = computed(() => {
  const mapa = new Map()
  ventas.ventas.forEach((venta) => {
    ;(venta.items || []).forEach((item) => {
      const marca = String(item.marca || '').trim() || 'Sin marca'
      const actual = mapa.get(marca) || { unidades: 0, ingreso: 0 }
      actual.unidades += Number(item.cantidad) || 0
      actual.ingreso += (Number(item.precio) || 0) * (Number(item.cantidad) || 0)
      mapa.set(marca, actual)
    })
  })

  const filas = [...mapa.entries()]
    .map(([label, datos], index) => ({
      label,
      ...datos,
      color: PALETA[index % PALETA.length],
    }))
    .sort((a, b) => b.unidades - a.unidades || b.ingreso - a.ingreso)

  const max = Math.max(1, ...filas.map((fila) => fila.unidades))
  return filas.map((fila) => ({
    ...fila,
    ancho: Math.max(4, Math.round((fila.unidades / max) * 100)),
  }))
})

const ventasRecientes = computed(() => ventas.ventas.slice(0, 8))

function resumenVenta(venta) {
  const items = venta.items || []
  if (!items.length) return 'Compra simulada'
  const nombres = items.map((item) =>
    item.cantidad > 1 ? `${item.cantidad}× ${item.titulo}` : item.titulo
  )
  if (nombres.length <= 2) return nombres.join(' · ')
  return `${nombres.slice(0, 2).join(' · ')} +${nombres.length - 2} más`
}

async function cargar() {
  cargando.value = true
  error.value = false
  try {
    anuncios.value = await obtenerAnuncios()
  } catch (e) {
    console.error('Error al cargar anuncios para estadísticas:', e)
    error.value = true
    anuncios.value = []
  } finally {
    cargando.value = false
  }
}

function borrarHistorial() {
  const total = ventas.totalVentas
  ventas.vaciar()
  confirmarBorrado.value = false
  $q.notify({
    type: 'info',
    icon: 'delete_sweep',
    message: `Historial borrado: ${total} compra(s) simulada(s).`,
  })
}

onMounted(cargar)
</script>

<style scoped>
.kpi-card {
  min-height: 132px;
}

.bar-row {
  display: grid;
  grid-template-columns: minmax(78px, 30%) 1fr auto;
  gap: 10px;
  align-items: center;
}

.bar-track {
  height: 10px;
  border-radius: 999px;
  background: #f3e5ea;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.donut {
  width: 168px;
  height: 168px;
  border-radius: 50%;
  position: relative;
}

.donut-hole {
  position: absolute;
  inset: 23%;
  border-radius: 50%;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 0 1px #f3e5ea;
}

.chart-dias {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 196px;
}

.dia-col {
  flex: 1 1 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  min-width: 0;
}

.dia-valor {
  height: 20px;
  color: #8e24aa;
}

.dia-track {
  width: 100%;
  height: 132px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.dia-fill {
  width: 70%;
  max-width: 34px;
  border-radius: 6px 6px 0 0;
  background: linear-gradient(180deg, #d81b60 0%, #f48fb1 100%);
  transition: height 0.3s ease;
}

.dia-fill--vacio {
  background: #eceff1;
}

.dia-label {
  margin-top: 6px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.empty-chart {
  text-align: center;
  padding: 28px 12px;
}

.ellipsis {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>

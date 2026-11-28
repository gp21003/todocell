<template>
  <q-page class="q-pa-md">
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h4 text-weight-bold text-primary">Celulares disponibles</div>
        <div class="text-caption text-grey-7">
          {{ anuncios.length }} anuncio(s) publicado(s) · Compra y venta entre usuarios
        </div>
      </div>
      <q-select
        v-model="filtros.orden"
        :options="opcionesOrden"
        emit-value
        map-options
        label="Ordenar por"
        dense
        outlined
        style="min-width: 190px"
      />
    </div>

    <q-banner v-if="error" class="bg-negative text-white rounded-borders q-mb-md">
      <template #avatar><q-icon name="wifi_off" /></template>
      No se pudo conectar con la base de datos.
      <template #action>
        <q-btn flat color="white" label="Reintentar" @click="cargar" />
      </template>
    </q-banner>

    <div v-if="cargando" class="row q-col-gutter-md">
      <div v-for="n in 8" :key="n" class="col-12 col-sm-6 col-md-4 col-lg-3">
        <q-card flat class="producto-card">
          <q-skeleton height="180px" square />
          <q-card-section>
            <q-skeleton type="text" width="70%" />
            <q-skeleton type="text" width="90%" />
            <q-skeleton type="text" width="40%" />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <template v-else>
      <div v-if="!filtrados.length" class="text-center q-pa-xl">
        <q-icon name="search_off" size="64px" color="grey-5" />
        <div class="text-h6 q-mt-md text-grey-7">No hay anuncios que coincidan</div>
        <q-btn flat color="primary" label="Limpiar filtros" @click="filtros.limpiarFiltros()" />
      </div>

      <div v-else class="row q-col-gutter-md">
        <div
          v-for="item in paginados"
          :key="item.id"
          class="col-12 col-sm-6 col-md-4 col-lg-3"
        >
          <q-card
            clickable
            class="producto-card full-height"
            @click="abrirAnuncio(item.id)"
          >
            <q-img
              :src="item.imagenes?.[0] || item.imagen || placeholder"
              :ratio="4 / 3"
              fit="contain"
              position="center"
              class="bg-grey-2"
              :alt="item.titulo"
            >
              <template #error>
                <div class="absolute-full flex flex-center bg-grey-3 text-grey-7">
                  <q-icon name="image_not_supported" size="40px" />
                  <span class="q-ml-sm">Sin imagen</span>
                </div>
              </template>
              <q-badge
                v-if="item.estado"
                color="primary"
                text-color="white"
                class="absolute-top-right q-ma-sm"
              >
                {{ item.estado }}
              </q-badge>
            </q-img>

            <q-card-section class="q-pb-xs">
              <q-chip v-if="item.marca" dense color="primary" outline :label="item.marca" />
              <div class="text-subtitle1 text-weight-bold text-ellipsis-2">
                {{ item.titulo }}
              </div>
              <div class="text-caption text-grey-7 text-ellipsis-2">
                {{ [item.modelo, item.sistema, item.pantalla && `${item.pantalla}\"`].filter(Boolean).join(' · ') || 'Sin especificaciones' }}
              </div>
            </q-card-section>

            <q-card-section class="q-pt-none">
              <div class="text-h6 text-primary">${{ item.precio }}</div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div v-if="paginas > 1" class="flex flex-center q-mt-lg">
        <q-pagination v-model="pagina" :max="paginas" :max-pages="7" direction-links boundary-links />
      </div>
    </template>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useFiltrosStore } from 'stores/filtros'
import { obtenerAnuncios, PLACEHOLDER } from 'services/celularesService'

const router = useRouter()
const filtros = useFiltrosStore()

const anuncios = ref([])
const cargando = ref(true)
const error = ref(false)
const pagina = ref(1)
const placeholder = PLACEHOLDER
const POR_PAGINA = 8

const opcionesOrden = [
  { label: 'Más recientes', value: 'recientes' },
  { label: 'Precio: menor a mayor', value: 'precio-asc' },
  { label: 'Precio: mayor a menor', value: 'precio-desc' },
  { label: 'Marca (A-Z)', value: 'marca' },
]

const filtrados = computed(() => filtros.filtrarAnuncios(anuncios.value))
const paginas = computed(() => Math.max(1, Math.ceil(filtrados.value.length / POR_PAGINA)))
const paginados = computed(() =>
  filtrados.value.slice((pagina.value - 1) * POR_PAGINA, pagina.value * POR_PAGINA)
)

async function cargar() {
  cargando.value = true
  error.value = false
  try {
    anuncios.value = await obtenerAnuncios()
  } catch (e) {
    console.error('Error al cargar anuncios:', e)
    error.value = true
    anuncios.value = []
  } finally {
    cargando.value = false
  }
}

function abrirAnuncio(id) {
  router.push(`/anuncio/${id}`)
}

watch(
  () => [
    filtros.busqueda,
    filtros.marca,
    filtros.sistema,
    filtros.pantalla,
    filtros.precioMin,
    filtros.precioMax,
    filtros.orden,
  ],
  () => {
    pagina.value = 1
  }
)

watch(paginas, (total) => {
  if (pagina.value > total) pagina.value = total
})

onMounted(cargar)
</script>

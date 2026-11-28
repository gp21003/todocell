<template>
  <q-page class="q-pa-md">
    <div class="row q-gutter-sm q-mb-md">
      <q-btn outline color="primary" icon="home" label="Inicio" to="/" />
      <q-btn flat color="primary" icon="shopping_cart" label="Carrito" @click="emit('abrir-carrito')" />
    </div>

    <q-banner v-if="error" class="bg-negative text-white rounded-borders q-mb-md">
      <template #avatar><q-icon name="error_outline" /></template>
      No se pudo cargar el anuncio.
      <template #action>
        <q-btn flat color="white" label="Reintentar" @click="cargar" />
      </template>
    </q-banner>

    <div v-else-if="cargando" class="row q-col-gutter-lg">
      <div class="col-12 col-md-7"><q-skeleton height="480px" square /></div>
      <div class="col-12 col-md-5">
        <q-skeleton type="text" width="80%" />
        <q-skeleton type="text" width="60%" />
        <q-skeleton height="180px" />
      </div>
    </div>

    <div v-else-if="producto" class="row q-col-gutter-lg">
      <div class="col-12 col-md-7">
        <q-carousel
          v-model="slide"
          animated
          arrows
          navigation
          infinite
          height="480px"
          class="rounded-borders bg-grey-2"
        >
          <q-carousel-slide
            v-for="(imagen, index) in slides"
            :key="`${imagen}-${index}`"
            :name="index"
          >
            <q-img
              :src="imagen"
              fit="contain"
              position="center"
              class="full-width full-height bg-grey-2 rounded-borders"
              :alt="`Foto ${index + 1} de ${producto.titulo}`"
            >
              <template #error>
                <div class="absolute-full flex flex-center text-grey-7">Sin imagen</div>
              </template>
            </q-img>
          </q-carousel-slide>
        </q-carousel>
      </div>

      <div class="col-12 col-md-5">
        <q-card flat bordered>
          <q-card-section>
            <div class="row items-center q-gutter-sm q-mb-sm">
              <q-chip v-if="producto.marca" dense color="primary" outline :label="producto.marca" />
              <q-chip v-if="producto.estado" dense color="positive" text-color="white" :label="producto.estado" />
            </div>
            <div class="text-h5 text-weight-bold">{{ producto.titulo }}</div>
            <div class="text-h4 text-primary q-mt-sm">${{ producto.precio }}</div>
          </q-card-section>

          <q-separator />

          <q-card-section>
            <div class="text-subtitle2 q-mb-sm">Especificaciones</div>
            <q-list dense>
              <q-item v-for="spec in especificaciones" :key="spec.etiqueta">
                <q-item-section avatar class="text-grey-7">
                  <q-icon :name="spec.icono" />
                </q-item-section>
                <q-item-section>
                  <q-item-label caption>{{ spec.etiqueta }}</q-item-label>
                  <q-item-label>{{ spec.valor || 'No indicado' }}</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>

          <q-separator />

          <q-card-section>
            <div class="text-subtitle2 q-mb-sm">Descripción</div>
            <div class="text-grey-8">{{ producto.descripcion || 'Sin descripción.' }}</div>
          </q-card-section>

          <q-card-actions class="q-pa-md">
            <q-btn color="primary" icon="shopping_cart" label="Comprar" class="full-width" @click="comprar" />
            <q-btn outline color="primary" icon="home" label="Inicio" class="full-width" to="/" />
          </q-card-actions>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { useCarritoStore } from 'stores/carrito'
import { obtenerAnuncioPorId, PLACEHOLDER } from 'services/celularesService'

const emit = defineEmits(['abrir-carrito'])
const route = useRoute()
const $q = useQuasar()
const carrito = useCarritoStore()

const producto = ref(null)
const cargando = ref(true)
const error = ref(false)
const slide = ref(0)

const slides = computed(() =>
  producto.value?.imagenes?.length ? producto.value.imagenes : [PLACEHOLDER]
)

const especificaciones = computed(() => {
  const p = producto.value || {}
  return [
    { etiqueta: 'Marca', valor: p.marca, icono: 'smartphone' },
    { etiqueta: 'Modelo', valor: p.modelo, icono: 'phonelink_setup' },
    { etiqueta: 'Sistema operativo', valor: p.sistema, icono: 'android' },
    { etiqueta: 'Pantalla', valor: p.pantalla, icono: 'aspect_ratio' },
    { etiqueta: 'Estado', valor: p.estado, icono: 'verified' },
    { etiqueta: 'Vendedor', valor: p.vendedor, icono: 'person' },
    { etiqueta: 'Teléfono', valor: p.telefono, icono: 'phone' },
    { etiqueta: 'Fecha de publicación', valor: p.fecha, icono: 'event' },
  ]
})

async function cargar() {
  cargando.value = true
  error.value = false
  slide.value = 0
  try {
    producto.value = await obtenerAnuncioPorId(route.params.id)
  } catch (e) {
    console.error('Error al cargar el anuncio:', e)
    error.value = true
    producto.value = null
  } finally {
    cargando.value = false
  }
}

function comprar() {
  if (!producto.value) return
  carrito.agregar(producto.value)
  $q.notify({ type: 'positive', icon: 'check', message: 'Celular agregado al carrito' })
  emit('abrir-carrito')
}

watch(() => route.params.id, cargar)
onMounted(cargar)
</script>

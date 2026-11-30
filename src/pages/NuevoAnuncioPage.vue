<template>
  <q-page class="q-pa-md">
    <div class="text-h4 text-weight-bold text-primary q-mb-md">Publicar un celular</div>

    <q-banner v-if="restaurado" class="bg-info text-white rounded-borders q-mb-md">
      <template #avatar><q-icon name="edit_note" /></template>
      Se restauró un borrador guardado. Las fotos deben seleccionarse de nuevo.
      <template #action>
        <q-btn flat color="white" label="Descartar borrador" @click="descartarBorrador" />
      </template>
    </q-banner>

    <div class="row justify-center">
      <q-form ref="formRef" class="col-12 col-lg-8" @submit.prevent="publicar">
        <q-card flat bordered>
          <q-card-section>
            <div class="text-subtitle1 text-weight-medium q-mb-md">Datos del anuncio</div>
            <div class="row q-col-gutter-md">
              <div class="col-12 col-md-8">
                <q-input
                  v-model="formulario.titulo"
                  label="Título del anuncio *"
                  outlined
                  dense
                  :rules="[(v) => !!v?.trim() || 'El título es obligatorio']"
                />
              </div>
              <div class="col-12 col-md-4">
                <q-input
                  v-model="formulario.precio"
                  label="Precio *"
                  outlined
                  dense
                  type="number"
                  min="0"
                  :rules="[(v) => Number(v) > 0 || 'Ingresá un precio válido']"
                />
              </div>
              <div class="col-12 col-md-6">
                <q-select
                  v-model="formulario.marca"
                  label="Marca *"
                  outlined
                  dense
                  use-input
                  new-value-mode="add-unique"
                  :options="marcas"
                  :rules="[(v) => !!v || 'La marca es obligatoria']"
                />
              </div>
              <div class="col-12 col-md-6">
                <q-input
                  v-model="formulario.modelo"
                  label="Modelo *"
                  outlined
                  dense
                  :rules="[(v) => !!v?.trim() || 'El modelo es obligatorio']"
                />
              </div>
              <div class="col-12 col-md-4">
                <q-select
                  v-model="formulario.sistema"
                  label="Sistema operativo *"
                  outlined
                  dense
                  use-input
                  new-value-mode="add-unique"
                  :options="sistemas"
                  :rules="[(v) => !!v || 'El sistema es obligatorio']"
                />
              </div>
              <div class="col-12 col-md-4">
                <q-input
                  v-model="formulario.pantalla"
                  label="Pantalla (pulgadas) *"
                  outlined
                  dense
                  placeholder="Ej: 6.1"
                  :rules="[(v) => !!v?.trim() || 'Indicá el tamaño de pantalla']"
                />
              </div>
              <div class="col-12 col-md-4">
                <q-select
                  v-model="formulario.estado"
                  label="Estado *"
                  outlined
                  dense
                  :options="estados"
                  :rules="[(v) => !!v || 'Elegí un estado']"
                />
              </div>
            </div>
          </q-card-section>

          <q-separator />

          <q-card-section>
            <div class="text-subtitle1 text-weight-medium q-mb-md">Contacto</div>
            <div class="row q-col-gutter-md">
              <div class="col-12 col-md-6">
                <q-input
                  v-model="formulario.vendedor"
                  label="Nombre del vendedor *"
                  outlined
                  dense
                  :rules="[(v) => !!v?.trim() || 'El vendedor es obligatorio']"
                />
              </div>
              <div class="col-12 col-md-6">
                <q-input
                  v-model="formulario.telefono"
                  label="Teléfono *"
                  outlined
                  dense
                  :rules="[(v) => !!v?.trim() || 'El teléfono es obligatorio']"
                />
              </div>
              <div class="col-12">
                <q-input
                  v-model="formulario.descripcion"
                  label="Descripción"
                  outlined
                  dense
                  type="textarea"
                  rows="4"
                />
              </div>
            </div>
          </q-card-section>

          <q-separator />

          <q-card-section>
            <div class="text-subtitle1 text-weight-medium q-mb-sm">Fotos</div>
            <q-file
              v-model="fotos"
              label="Seleccioná una o varias fotos"
              outlined
              multiple
              accept="image/*"
              counter
              :max-file-size="30 * 1024 * 1024"
              @update:model-value="actualizarPreviews"
              @rejected="fotosRechazadas"
            >
              <template #prepend><q-icon name="attach_file" /></template>
            </q-file>
            <div class="text-caption text-grey-7 q-mt-xs">
              JPG, PNG o WebP (máx. 30 MB por foto). Las fotos se optimizan
              automáticamente antes de subirse.
            </div>

            <div v-if="previews.length" class="row q-col-gutter-sm q-mt-md">
              <div v-for="(preview, index) in previews" :key="preview.url" class="col-6 col-sm-3 col-md-2">
                <q-card flat class="relative-position">
                  <q-img :src="preview.url" :ratio="1" class="bg-grey-2" />
                  <q-btn
                    dense
                    round
                    size="sm"
                    icon="close"
                    color="negative"
                    class="absolute-top-right q-ma-xs"
                    :aria-label="`Quitar ${preview.nombre}`"
                    @click="quitarFoto(index)"
                  />
                  <div class="text-caption ellipsis q-pa-xs">{{ preview.nombre }}</div>
                </q-card>
              </div>
            </div>
          </q-card-section>

          <q-card-actions class="q-pa-md">
            <q-btn
              type="submit"
              color="primary"
              icon="publish"
              label="Publicar anuncio"
              :loading="publicando"
            />
            <q-btn flat color="primary" label="Limpiar formulario" @click="limpiarFormulario" />
            <q-btn flat color="negative" label="Descartar borrador" @click="descartarBorrador" />
          </q-card-actions>
        </q-card>
      </q-form>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useBorrador } from 'composables/useBorrador'
import { crearAnuncio } from 'services/celularesService'

const initial = {
  titulo: '',
  marca: '',
  modelo: '',
  sistema: '',
  pantalla: '',
  precio: null,
  estado: '',
  descripcion: '',
  vendedor: '',
  telefono: '',
}

const router = useRouter()
const $q = useQuasar()
const { estado: formulario, restaurado, limpiar, cargar } = useBorrador(
  'nuevo-anuncio',
  initial
)

const formRef = ref(null)
const fotos = ref([])
const previews = ref([])
const publicando = ref(false)

const marcas = ['Apple', 'Samsung', 'Xiaomi', 'Motorola', 'Google', 'OnePlus', 'Huawei']
const sistemas = ['iOS', 'Android', 'Windows Phone']
const estados = ['Nuevo', 'Como nuevo', 'Usado', 'Con detalles']

function actualizarPreviews() {
  previews.value = (fotos.value || []).map((archivo) => ({
    nombre: archivo.name || 'foto',
    url: URL.createObjectURL(archivo),
  }))
}

function quitarFoto(index) {
  const lista = [...(fotos.value || [])]
  lista.splice(index, 1)
  fotos.value = lista
  actualizarPreviews()
}

function fotosRechazadas(entradas = []) {
  const nombres = (entradas || [])
    .map((entrada) => entrada?.file?.name)
    .filter(Boolean)
  $q.notify({
    type: 'negative',
    icon: 'image_not_supported',
    message: nombres.length
      ? `No se pudieron agregar: ${nombres.join(', ')} (máx. 30 MB por foto).`
      : 'Alguna foto no se pudo agregar. Revisá el formato y el tamaño.',
  })
}

function limpiarFormulario() {
  limpiar()
  fotos.value = []
  previews.value = []
  $q.notify({ type: 'info', message: 'Formulario limpiado' })
}

function descartarBorrador() {
  limpiar()
  $q.notify({ type: 'info', message: 'Borrador descartado' })
}

async function publicar() {
  const valido = await formRef.value?.validate()
  if (!valido) {
    $q.notify({ type: 'negative', message: 'Revisá los campos obligatorios' })
    return
  }

  publicando.value = true
  try {
    const anuncio = await crearAnuncio(
      {
        titulo: formulario.titulo.trim(),
        marca: formulario.marca,
        modelo: formulario.modelo,
        sistema: formulario.sistema,
        pantalla: formulario.pantalla,
        precio: Number(formulario.precio),
        estado: formulario.estado,
        descripcion: formulario.descripcion,
        vendedor: formulario.vendedor,
        telefono: formulario.telefono,
        fecha: new Date().toISOString(),
        imagenes: [],
      },
      fotos.value || []
    )
    if (anuncio.advertenciaFotos) {
      $q.notify({
        type: 'warning',
        icon: 'photo_library',
        message: anuncio.advertenciaFotos,
        timeout: 7000,
      })
    } else {
      $q.notify({
        type: 'positive',
        icon: 'check_circle',
        message: 'Anuncio publicado correctamente',
      })
    }
    limpiar()
    fotos.value = []
    previews.value = []
    router.push(`/anuncio/${anuncio.id}`)
  } catch (error) {
    console.error('Error al publicar:', error)
    $q.notify({ type: 'negative', message: 'No se pudo publicar. Intentá de nuevo.' })
  } finally {
    publicando.value = false
  }
}

onMounted(cargar)
</script>

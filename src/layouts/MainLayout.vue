<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="app-gradient text-white">
      <q-toolbar>
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Abrir filtros"
          class="lt-sm"
          @click="leftDrawer = !leftDrawer"
        />

        <q-toolbar-title>
          <q-icon name="smartphone" class="q-mr-sm" />
          <span class="text-weight-bold">TodoCell</span>
        </q-toolbar-title>

        <q-input
          v-model="filtros.busqueda"
          dark
          dense
          outlined
          clearable
          class="gt-xs search-desktop"
          placeholder="Buscar por marca, modelo o palabra clave"
          aria-label="Buscar celulares"
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>

        <q-space />

        <q-btn flat dense round aria-label="Carrito" icon="shopping_cart" @click="cartDrawer = true">
          <q-badge color="accent" text-color="dark" floating>
            {{ carrito.cantidadTotal }}
          </q-badge>
        </q-btn>

        <q-btn flat dense round icon="more_vert" aria-label="Menú" class="lt-sm">
          <q-menu v-model="mobileMenu">
            <q-list style="min-width: 190px">
              <q-item clickable v-close-popup to="/">
                <q-item-section avatar><q-icon name="home" /></q-item-section>
                <q-item-section>Inicio</q-item-section>
              </q-item>
              <q-item clickable v-close-popup to="/nuevo">
                <q-item-section avatar><q-icon name="add" /></q-item-section>
                <q-item-section>Publicar anuncio</q-item-section>
              </q-item>
              <q-item clickable v-close-popup to="/estadisticas">
                <q-item-section avatar><q-icon name="insert_chart" /></q-item-section>
                <q-item-section>Estadísticas</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </q-toolbar>

      <div class="q-px-md q-pb-sm lt-sm">
        <q-input
          v-model="filtros.busqueda"
          dark
          dense
          outlined
          clearable
          full-width
          placeholder="Buscar celulares..."
          aria-label="Buscar celulares (móvil)"
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
      </div>

      <q-toolbar class="nav-toolbar">
        <q-btn flat no-caps icon="home" label="Inicio" to="/" />
        <q-btn flat no-caps icon="add" label="Publicar anuncio" to="/nuevo" />
        <q-btn flat no-caps icon="insert_chart" label="Estadísticas" to="/estadisticas" />
        <q-space />
        <q-chip
          v-if="filtros.filtrosActivos"
          dense
          color="white"
          text-color="primary"
          :label="`${filtros.filtrosActivos} filtro(s)`"
        />
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="leftDrawer"
      side="left"
      bordered
      behavior="mobile"
      :width="290"
      :breakpoint="0"
    >
      <q-scroll-area class="fit">
        <div class="q-pa-md">
          <div class="row items-center justify-between q-mb-md">
            <div class="text-h6 text-primary">Filtros</div>
            <q-btn flat dense color="primary" label="Limpiar" @click="filtros.limpiarFiltros()" />
          </div>

          <q-select
            v-model="filtros.marca"
            label="Marca"
            clearable
            use-input
            new-value-mode="add-unique"
            :options="marcas"
            dense
            outlined
            class="q-mb-md"
          />
          <q-select
            v-model="filtros.sistema"
            label="Sistema operativo"
            clearable
            use-input
            new-value-mode="add-unique"
            :options="sistemas"
            dense
            outlined
            class="q-mb-md"
          />
          <q-select
            v-model="filtros.pantalla"
            label="Pantalla (pulgadas)"
            clearable
            use-input
            new-value-mode="add-unique"
            :options="pantallas"
            dense
            outlined
            class="q-mb-md"
          />

          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-input
                :model-value="filtros.precioMin"
                label="Precio mín."
                type="number"
                min="0"
                dense
                outlined
                @update:model-value="filtros.setPrecioMin"
              />
            </div>
            <div class="col-6">
              <q-input
                :model-value="filtros.precioMax"
                label="Precio máx."
                type="number"
                min="0"
                dense
                outlined
                @update:model-value="filtros.setPrecioMax"
              />
            </div>
          </div>
        </div>
      </q-scroll-area>
    </q-drawer>

    <q-drawer v-model="cartDrawer" side="right" bordered behavior="mobile" :width="350" :breakpoint="0">
      <q-scroll-area class="fit">
        <div class="q-pa-md">
          <div class="text-h6 text-primary q-mb-md">Tu carrito</div>

          <div v-if="!carrito.items.length" class="text-center text-grey-7 q-pa-xl">
            <q-icon name="shopping_bag" size="56px" />
            <div class="q-mt-md">Todavía no agregaste celulares.</div>
          </div>

          <q-list v-else separator>
            <q-item v-for="item in carrito.items" :key="item.id" class="q-px-none">
              <q-item-section avatar>
                <q-img :src="item.imagen || placeholder" :ratio="1" class="rounded-borders bg-grey-2" />
              </q-item-section>
              <q-item-section>
                <q-item-label lines="2">{{ item.titulo }}</q-item-label>
                <q-item-label caption>${{ item.precio }}</q-item-label>
                <div class="row items-center q-gutter-xs q-mt-xs">
                  <q-btn dense round size="sm" icon="remove" @click="carrito.decrementar(item.id)" />
                  <span class="text-weight-bold">{{ item.cantidad }}</span>
                  <q-btn dense round size="sm" icon="add" @click="carrito.incrementar(item.id)" />
                </div>
              </q-item-section>
              <q-item-section side>
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  color="negative"
                  icon="delete"
                  :aria-label="`Quitar ${item.titulo}`"
                  @click="carrito.quitar(item.id)"
                />
              </q-item-section>
            </q-item>
          </q-list>
        </div>
      </q-scroll-area>

      <div v-if="carrito.items.length" class="cart-footer q-pa-md">
        <div class="row items-center justify-between q-mb-md">
          <span class="text-subtitle1">Total</span>
          <span class="text-h6 text-primary">${{ carrito.total }}</span>
        </div>
        <q-btn color="primary" full-width label="Comprar" icon="check" @click="comprar" />
        <q-btn flat color="negative" full-width class="q-mt-sm" label="Vaciar carrito" @click="carrito.vaciar()" />
      </div>
    </q-drawer>

    <q-page-container>
      <router-view @abrir-carrito="cartDrawer = true" />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { useFiltrosStore } from 'stores/filtros'
import { useCarritoStore } from 'stores/carrito'
import { useVentasStore } from 'stores/ventas'
import { PLACEHOLDER } from 'services/celularesService'

const $q = useQuasar()
const router = useRouter()
const filtros = useFiltrosStore()
const carrito = useCarritoStore()
const ventas = useVentasStore()

const leftDrawer = ref(false)
const cartDrawer = ref(false)
const mobileMenu = ref(false)
const placeholder = PLACEHOLDER

const marcas = ['Apple', 'Samsung', 'Xiaomi', 'Motorola', 'Google', 'OnePlus', 'Huawei']
const sistemas = ['iOS', 'Android', 'Windows Phone']
const pantallas = ['6.8', '6.7', '6.5', '6.3', '6.1', '5.8', '5.5']

function comprar() {
  if (!carrito.items.length) return

  // No hay pasarela de pago: la compra se registra como simulada para las
  // estadísticas de la demostración.
  const venta = ventas.registrarVenta(carrito.items)
  carrito.vaciar()

  $q.notify({
    type: 'positive',
    icon: 'shopping_cart',
    message: venta
      ? `Compra simulada confirmada: ${venta.unidades} unidad(es) por $${venta.total}.`
      : '¡Compra simulada confirmada! Gracias por usar TodoCell.',
    actions: [
      {
        label: 'Ver estadísticas',
        color: 'white',
        handler: () => router.push('/estadisticas'),
      },
    ],
  })
}
</script>

<style scoped>
.search-desktop {
  width: min(380px, 38vw);
}

.nav-toolbar {
  min-height: 42px;
  background: rgba(0, 0, 0, 0.12);
}

.cart-footer {
  border-top: 1px solid #e0e0e0;
  background: #fff;
}
</style>

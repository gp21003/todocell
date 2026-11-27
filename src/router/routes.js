import MainLayout from 'layouts/MainLayout.vue'
import IndexPage from 'pages/IndexPage.vue'
import ProductoDetalle from 'pages/ProductoDetalle.vue'
import NuevoAnuncioPage from 'pages/NuevoAnuncioPage.vue'
import EstadisticasPage from 'pages/EstadisticasPage.vue'
import ErrorNotFound from 'pages/ErrorNotFound.vue'

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', component: IndexPage },
      { path: 'anuncio/:id', component: ProductoDetalle, props: true },
      { path: 'nuevo', component: NuevoAnuncioPage },
      { path: 'estadisticas', component: EstadisticasPage },
    ],
  },
  {
    path: '/:catchAll(.*)*',
    component: ErrorNotFound,
  },
]

export default routes

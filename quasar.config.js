import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

// Quasar lee .env para que build.env y el proxy del dev server vean las mismas
// variables que Vite expone como import.meta.env.VITE_*.
dotenv.config()

export default function () {
  return {
    boot: ['pinia'],

    css: ['app.scss'],

    extras: ['roboto-font', 'material-icons'],

    build: {
      vueRouterMode: 'hash',
      alias: {
        services: fileURLToPath(new URL('./src/services', import.meta.url)),
        stores: fileURLToPath(new URL('./src/stores', import.meta.url)),
        composables: fileURLToPath(new URL('./src/composables', import.meta.url)),
      },
      env: {
        VITE_COUCHDB_URL: process.env.VITE_COUCHDB_URL || '/couchdb',
        VITE_COUCHDB_DB: process.env.VITE_COUCHDB_DB || 'fpi-imagenes',
        VITE_COUCHDB_USER: process.env.VITE_COUCHDB_USER || '',
        VITE_COUCHDB_PASS: process.env.VITE_COUCHDB_PASS || '',
      },
    },

    devServer: {
      proxy: {
        '/couchdb': {
          target: process.env.VITE_COUCHDB_PROXY_TARGET || 'http://127.0.0.1:5984',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/couchdb/, ''),
        },
      },
    },

    framework: {
      config: {
        notify: {
          position: 'top',
          timeout: 2200,
        },
      },
      plugins: ['Notify'],
    },
  }
}

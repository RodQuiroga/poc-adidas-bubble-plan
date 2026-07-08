import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Los assets .obj ya existen en la carpeta "models" en la raíz del proyecto.
// Se sirven tal cual (sin copiarlos) usando esa carpeta como publicDir de Vite.
//
// base: GitHub Pages sirve este repo bajo una subruta
// (https://<usuario>.github.io/poc-adidas-bubble-plan/), no en la raíz del
// dominio. Con BASE_URL en el código (ver src/data/furnitureCatalog.js) en
// vez de rutas absolutas "/algo.obj", el mismo build funciona tanto en local
// (base "/") como en Pages, sin tener que mantener dos configuraciones.
export default defineConfig({
  plugins: [react()],
  publicDir: 'models',
  base: process.env.VITE_BASE_PATH || '/',
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Los assets .obj ya existen en la carpeta "models" en la raíz del proyecto.
// Se sirven tal cual (sin copiarlos) usando esa carpeta como publicDir de Vite.
export default defineConfig({
  plugins: [react()],
  publicDir: 'models',
})

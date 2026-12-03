import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' — чтобы сборка открывалась и в Capacitor (file://), и на любом хостинге.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { host: true, port: 5173 },
})

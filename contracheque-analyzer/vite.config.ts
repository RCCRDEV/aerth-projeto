import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages (projeto): https://<user>.github.io/<repo>/
// Defina SITE_BASE no CI, ex.: /aerth-projeto/
const base = process.env.SITE_BASE?.replace(/\/?$/, '/') || '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
})

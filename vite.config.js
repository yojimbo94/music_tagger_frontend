import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  // GitHub Pages sert ce repo sous /music_tagger_frontend/ (site de projet, pas
  // un domaine custom) : en build et en preview, pour ne pas perturber le dev server.
  base: command === 'build' || isPreview ? '/music_tagger_frontend/' : '/',
}))

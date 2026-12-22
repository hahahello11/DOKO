import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const api = `http://localhost:${process.env.API_PORT || 8787}`

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Fonts stay separate files: the site's security rules refuse fonts written into the CSS.
  // The manifest tells the server which files each page needs, so it can ask for them early.
  build: { assetsInlineLimit: 0, manifest: true },
  server: {
    port: Number(process.env.WEB_PORT) || 5173,
    // Keep the browser's Host so the API's same-origin check and reset links match the site.
    proxy: {
      '/api': { target: api, changeOrigin: false },
      '/uploads': { target: api, changeOrigin: false },
    },
  },
})

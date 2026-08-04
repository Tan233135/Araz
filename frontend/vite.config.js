import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // Proxy API + media to Django during dev so paths stay same-origin
      '/api': 'http://localhost:8000',
      '/media': 'http://localhost:8000',
    },
  },
})

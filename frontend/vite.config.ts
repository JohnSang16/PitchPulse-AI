import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      // Mirror the vercel.json rewrite so `npm run dev` talks to the production API
      '/api': {
        target: 'https://pitch-pulse-ai.vercel.app',
        changeOrigin: true,
      },
    },
  },
})

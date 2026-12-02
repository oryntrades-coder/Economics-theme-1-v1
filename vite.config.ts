import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/content/')) return 'curriculum'
          if (id.includes('/node_modules/react')) return 'react'
        },
      },
    },
  },
})

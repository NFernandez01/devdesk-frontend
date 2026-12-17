/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // Inicializa i18n en inglés para que los tests no dependan del navegador.
    setupFiles: ['./tests/setup.ts'],
  },
})

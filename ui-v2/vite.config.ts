import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const BACKEND_ORIGIN = 'http://127.0.0.1:8000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/v2/',
  build: {
    outDir: '../public/v2',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
      '/csrf-token': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
      '/thumbnail': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
      '/version': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
      '/login': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
      '/characters': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
      '/User Avatars': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
      '/backgrounds': {
        target: BACKEND_ORIGIN,
        changeOrigin: true,
      },
    },
  },
});

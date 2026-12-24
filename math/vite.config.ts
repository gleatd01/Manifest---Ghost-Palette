import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/math/',
  plugins: [react()],
  server: {
    port: 5182,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
      '/bible': { target: 'http://localhost:3000', changeOrigin: true }
    }
  }
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/history/',
  plugins: [react()],
  server: {
    port: 5181,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
      '/bible': { target: 'http://localhost:3000', changeOrigin: true }
    }
  }
});

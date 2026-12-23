import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    proxy: {
      '/api': { target: process.env.VITE_DEV_API_TARGET || 'http://127.0.0.1:3000', changeOrigin: true },
      '/ws': { target: (process.env.VITE_DEV_API_TARGET || 'http://127.0.0.1:3000').replace(/^http/i, 'ws'), ws: true, changeOrigin: true },
    },
  },
});

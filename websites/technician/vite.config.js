import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VERCEL ? '/' : '/technician-portal/',
  plugins: [react()],
  server: {
    port: 5175,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
});

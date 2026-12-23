import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
  base: process.env.VERCEL ? '/' : '/admin-portal/',
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@cccp/shared-ui': path.resolve(__dirname, '../../packages/shared-ui/index.js'),
    },
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5177,
    proxy: { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true } },
  },
};

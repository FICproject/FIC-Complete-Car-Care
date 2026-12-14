import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
  base: '/insurance-sup-portal/',
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@cccp/shared-ui': path.resolve(__dirname, '../../packages/shared-ui/index.js'),
      'react-dom': path.resolve(__dirname, '../customer/node_modules/react-dom'),
    },
  },
  server: {
    port: 5179,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
};

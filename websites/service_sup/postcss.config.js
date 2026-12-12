import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const tailwindcss = require('../customer/node_modules/tailwindcss');
const autoprefixer = require('../customer/node_modules/autoprefixer');

export default {
  plugins: [tailwindcss('./tailwind.config.js'), autoprefixer()],
};

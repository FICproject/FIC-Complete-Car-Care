/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    '../../packages/shared-ui/src/**/*.{js,jsx}',
    '../../users/technician/**/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};

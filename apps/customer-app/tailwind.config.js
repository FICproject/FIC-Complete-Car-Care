/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    '../../packages/shared-ui/**/*.{js,jsx}',
    '../../users/customer/**/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};

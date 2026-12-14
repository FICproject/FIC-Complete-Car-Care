/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    '../../packages/shared-ui/src/**/*.{js,jsx}',
    '../../users/franchise_owner/**/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};

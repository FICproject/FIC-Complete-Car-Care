/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    '../../packages/shared-ui/src/**/*.{js,jsx}',
    '../../websites/customer/*.{js,jsx}',
    '../../websites/franchise_owner/*.{js,jsx}',
    '../../websites/technician/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};

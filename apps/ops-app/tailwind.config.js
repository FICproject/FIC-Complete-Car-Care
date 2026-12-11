/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    '../../packages/shared-ui/src/**/*.{js,jsx}',
    '../../websites/admin/*.{js,jsx}',
    '../../websites/service_sup/*.{js,jsx}',
    '../../websites/insurance_sup/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};

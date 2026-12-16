/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    '../../packages/shared-ui/**/*.{js,jsx}',
    '../../users/admin/**/*.{js,jsx}',
    '../../users/service_sup/**/*.{js,jsx}',
    '../../users/insurance_sup/**/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};

export default {
  darkMode: 'class',
  content: [
    './index.html',
    './*.{js,jsx}',
    './src/**/*.{js,jsx}',
    '../service_sup/*.{js,jsx}',
    '../service_sup/portal/**/*.{js,jsx,ts,tsx}',
    '../insurance_sup/*.{js,jsx}',
    '../insurance_sup/portal/**/*.{js,jsx,ts,tsx}',
    '../../packages/shared-ui/src/**/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};

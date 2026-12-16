/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // App is light-only. 'class' stops NativeWind on web from throwing when it syncs the color scheme.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand: deep teal. Keep in sync with src/constants/theme.ts
        primary: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
          900: '#134E4A',
          DEFAULT: '#0F766E',
        },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0a1936',
          800: '#0f2952',
          700: '#163a70',
        },
        brand: {
          blue: '#1d4ed8',
          teal: '#0d9488',
        },
      },
    },
  },
  plugins: [],
};

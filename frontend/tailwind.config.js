/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bakery: {
          primary: '#8B4513',
          'primary-hover': '#6F360E',
          accent: '#E67E22',
          'accent-light': '#F39C12',
          dark: '#120C07',
          'card-dark': '#1E1610',
          main: '#2C1810',
          muted: '#7F8C8D',
          light: '#FAF5EF',
          border: '#E8DCCF',
        },
      },
      fontFamily: {
        display: ['Outfit', 'sans-serif'],
        sans: ['Plus Jakarta Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

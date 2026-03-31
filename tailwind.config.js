/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/presentation/views/**/*.edge',
    './src/styles/**/*.css',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary': {
          50:  '#e6f0f9', 100: '#b3cfed', 200: '#80afe2',
          300: '#4d8fd6', 400: '#2677ce', 500: '#005596',
          600: '#004a83', 700: '#003c6a', 800: '#002f54', 900: '#00233f',
        },
        'brand-blue':       '#005596',
        'brand-green':      '#4CAF50',
        'background-light': '#F8FAFC',
        'background-dark':  '#102213',
      },
      fontFamily: {
        display: ['Manrope', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg:      '0.5rem',
        xl:      '0.75rem',
        full:    '9999px',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0', transform: 'translateY(-4px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: { 'fade-in': 'fade-in 0.18s ease-out' },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
};

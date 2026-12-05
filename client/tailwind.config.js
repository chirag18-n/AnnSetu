/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#164B35',
          dark: '#0E3424',
          light: '#216A4C',
        },
        cream: {
          DEFAULT: '#F5F1E6',
          dark: '#EAE2CE',
        },
        harvest: {
          DEFAULT: '#E9A23B',
          dark: '#CF8720',
          light: '#F6C77A',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(22, 75, 53, 0.12)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#0f0c09',
          900: '#18130e',
          800: '#241c14',
          700: '#35291c'
        },
        brass: {
          300: '#f5d27a',
          400: '#d8a647',
          500: '#b6832c',
          600: '#855c1c'
        },
        parchment: {
          100: '#f5ecda',
          200: '#e6d5b2',
          300: '#cdb487'
        }
      },
      fontFamily: {
        serif: ['Georgia', '"Times New Roman"', 'serif'],
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif']
      }
    }
  },
  plugins: []
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: {
          50: '#fbf9f4',
          100: '#f4f1ea',
          200: '#ece7dc',
          300: '#e6e2d8',
          400: '#d5cec0'
        },
        ink: {
          900: '#1f2421',
          800: '#2d332f',
          700: '#373d38',
          500: '#5a635c',
          400: '#7e867f'
        },
        jade: {
          600: '#175d46',
          500: '#1f7a5c',
          400: '#2da079',
          100: '#d9f0e6'
        },
        cinnabar: {
          600: '#982c21',
          500: '#b53a2d',
          100: '#f7dfdc'
        },
        imperial: {
          600: '#966b1e',
          500: '#b8862d',
          400: '#d6a442',
          100: '#f6ebd0'
        },
        mythic: {
          600: '#6427c9',
          500: '#7e3af2',
          100: '#ede4ff'
        }
      },
      fontFamily: {
        serif: ['Georgia', '"Noto Serif"', '"Times New Roman"', 'serif'],
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif']
      },
      boxShadow: {
        scroll: '0 8px 28px rgba(31, 36, 33, 0.10), inset 0 0 0 1px rgba(255,255,255,0.65)',
        node: '0 6px 18px rgba(31, 36, 33, 0.10)',
        'glow-purple': '0 0 14px rgba(126, 58, 242, 0.45)',
        'glow-gold': '0 0 16px rgba(214, 164, 66, 0.55)'
      }
    }
  },
  plugins: []
};

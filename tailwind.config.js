/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Anek Bangla"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // The orange of the wordmark, used for icons
        logo: '#ff7421',
        brand: {
          50: '#fff1ef',
          100: '#ffdfdb',
          200: '#ffc2ba',
          300: '#ff9a8c',
          400: '#ff6f5c',
          500: '#e3241d',
          600: '#c91a17',
          700: '#a61414',
          800: '#851315',
          900: '#6d1417',
          950: '#3c0708',
        },
        surface: {
          50: '#fbfaf5',
          100: '#eef2ee',
          200: '#dbe3dd',
          300: '#c2cfc8',
          400: '#9db0a7',
          500: '#7c9087',
          600: '#647a70',
          700: '#2d3f38',
          800: '#1b2a25',
          900: '#111d19',
          950: '#08110e',
        }
      },
      spacing: {
        nav: 'var(--nav-h)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};

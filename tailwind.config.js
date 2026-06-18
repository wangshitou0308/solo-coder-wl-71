/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '2rem',
        lg: '4rem',
        xl: '5rem',
      },
    },
    extend: {
      colors: {
        primary: {
          50: '#F0F6F2',
          100: '#DCE9E0',
          200: '#B8D3C2',
          300: '#8DB59E',
          400: '#5E9077',
          500: '#2D5A3D',
          600: '#275037',
          700: '#20422E',
          800: '#1B3627',
          900: '#162D20',
        },
        accent: {
          50: '#FFF4E8',
          100: '#FFE4CC',
          200: '#FFC799',
          300: '#FFA566',
          400: '#FF8833',
          500: '#E67E22',
          600: '#CC6B19',
          700: '#A65614',
          800: '#7F410F',
          900: '#592E0A',
        },
        warm: {
          50: '#FDFBF7',
          100: '#FAF7F2',
          200: '#F5EFE4',
          300: '#EDE4D1',
          400: '#E2D5B8',
          500: '#D4C29A',
        },
        stone: {
          50: '#FAFAF9',
          100: '#F5F5F4',
          200: '#E7E5E4',
          300: '#D6D3D1',
          400: '#A8A29E',
          500: '#78716C',
          600: '#57534E',
          700: '#44403C',
          800: '#292524',
          900: '#1C1917',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', 'ui-serif', 'Georgia', 'serif'],
        sans: ['"PingFang SC"', '"Hiragino Sans GB"', '"Microsoft YaHei"', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        'soft': '0 2px 8px rgba(45, 90, 61, 0.06)',
        'card': '0 4px 16px rgba(45, 90, 61, 0.08)',
        'hover': '0 8px 24px rgba(45, 90, 61, 0.12)',
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-soft': 'pulseSoft 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
};

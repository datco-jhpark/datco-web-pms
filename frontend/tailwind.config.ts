import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f5fb',
          100: '#dfe9f6',
          200: '#c7d9ee',
          300: '#a1c0e3',
          400: '#75a1d5',
          500: '#3f6ab5',  // DATCO brand blue
          600: '#3558a0',
          700: '#2d4784',
          800: '#283c6d',
          900: '#25345b',
        },
        'datco-dark': '#212020',  // Header/navigation dark
        'datco-gray': {
          light: '#EFEFEF',  // Disabled/secondary backgrounds
          border: '#D8D8D8',  // Form borders
          medium: '#aaaaaa',  // Border lines
          dark: '#666666',    // Table headers/dividers
        },
        'datco-alert': '#ffdddd',  // Validation errors
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
        'loading-bar': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(400%)' },
        },
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-out-right': {
          '0%': { transform: 'translateX(0)', opacity: '1' },
          '100%': { transform: 'translateX(100%)', opacity: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 2s infinite linear',
        'loading-bar': 'loading-bar 1.5s infinite ease-in-out',
        'fade-in': 'fade-in 0.5s ease-out',
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'slide-in-left': 'slide-in-left 0.3s ease-out',
        'slide-out-right': 'slide-out-right 0.3s ease-in',
      },
    },
  },
  plugins: [],
}
export default config

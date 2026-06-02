/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#65e4ad',
          soft: '#7ee7b7',
          muted: 'rgb(101 228 173 / 0.1)',
          ring: 'rgb(101 228 173 / 0.35)'
        },
        surface: {
          DEFAULT: '#111111',
          raised: '#171717',
          card: 'rgb(255 255 255 / 0.035)',
          border: 'rgb(255 255 255 / 0.1)'
        },
        ink: {
          50: '#ededed',
          100: '#d4d4d4',
          300: 'rgb(237 237 237 / 0.35)',
          500: 'rgb(237 237 237 / 0.5)',
          700: 'rgb(237 237 237 / 0.68)',
          800: '#d4d4d4',
          900: '#ededed'
        },
        pine: {
          50: 'rgb(101 228 173 / 0.1)',
          100: 'rgb(101 228 173 / 0.25)',
          600: '#7ee7b7',
          700: '#65e4ad'
        },
        steel: {
          50: 'rgb(255 255 255 / 0.035)',
          100: 'rgb(255 255 255 / 0.1)',
          600: '#8f8f8f',
          700: '#ababab'
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif'
        ]
      }
    }
  },
  plugins: []
};

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#ededed',
          100: '#d4d4d4',
          700: '#ababab',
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

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f7f7f4',
          100: '#ecebe4',
          700: '#343832',
          800: '#242821',
          900: '#171a15'
        },
        pine: {
          50: '#eef8f4',
          100: '#d8f0e6',
          600: '#23765c',
          700: '#1d604c'
        },
        steel: {
          50: '#f4f7fb',
          100: '#e6edf5',
          600: '#49637f',
          700: '#3a5068'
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

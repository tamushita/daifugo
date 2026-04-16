/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#1a5c2a',
          dark: '#143d1c',
          light: '#236b33',
        },
      },
      fontFamily: {
        card: ['Georgia', 'Times New Roman', 'serif'],
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
    '../shared/**/*.ts',
  ],
  safelist: [
    // GameBoard / PlayerInfo / DiscardPile などで動的に参照されるクラス
    'bg-felt', 'bg-felt-dark', 'bg-felt-light',
    'animate-pulse',
    'translate-x-6', 'translate-x-1',
    '-translate-y-4', '-translate-y-1',
    'ring-4', 'ring-yellow-400',
    'shadow-yellow-400/50',
  ],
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

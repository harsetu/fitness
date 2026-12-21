/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#FBF8F1',
        card: '#FFFFFF',
        ink: '#17140F',
        muted: '#645E52',
        brand: '#FFCC1F',
        onbrand: '#17140F',
        accent: '#855A00',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
      },
    },
  },
  plugins: [],
};

// client/tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#09090b', // Deep zinc
        surface: '#18181b', // Zinc 900
        primary: '#6366f1', // Indigo 500
      }
    },
  },
  plugins: [],
}
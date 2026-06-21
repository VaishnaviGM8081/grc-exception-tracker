/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: "#1a1d27",
        border: "#2a2d3a",
        "bg-dark": "#0f1117"
      }
    }
  },
  plugins: []
}

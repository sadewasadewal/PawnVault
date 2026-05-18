/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B0F19',
        surface: '#1A2235',
        primary: '#38BDF8', // Cyan
        secondary: '#818CF8', // Indigo
        accent: '#10B981', // Emerald for success
        danger: '#EF4444', // Red for overdue
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

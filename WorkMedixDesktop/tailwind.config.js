/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/renderer/src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0a0a0a",
        surface: "#111111",
        border: "#1a1a1a",
      },
    },
  },
  plugins: [],
};

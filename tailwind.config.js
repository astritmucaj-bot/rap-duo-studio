/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Archivo Black"', "system-ui", "sans-serif"],
        sans: ['"Space Grotesk"', "system-ui", "sans-serif"],
      },
      colors: {
        booth: {
          950: "#0b0b0d",
          900: "#121215",
          800: "#1a1a1f",
          700: "#242429",
          600: "#33333a",
          500: "#4a4a54",
          400: "#8b8b96",
          300: "#c5c5cd",
        },
        ember: {
          600: "#c2410c",
          500: "#ea580c",
          400: "#f97316",
          300: "#fb923c",
          200: "#fdba74",
          100: "#ffedd5",
        },
      },
      boxShadow: {
        booth: "0 0 0 1px rgba(249,115,22,0.18), 0 8px 40px -12px rgba(249,115,22,0.35)",
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        linen: "#FFFAF7",
        sand: "#F5EDE4",
        blush: "#F5E3E7",
        rose: { DEFAULT: "#B97880", deep: "#9A5C65", ink: "#7E4650" },
        cocoa: { DEFAULT: "#75574A", deep: "#5E4439" },
        sage: { DEFAULT: "#78947C", deep: "#4F6B54", mist: "#E5EDE2" },
        lavender: "#EDE5F3",
        ink: "#3D3532",
        muted: "#6E635D",
        line: "#EADFD6",
        danger: { DEFAULT: "#B4443C", mist: "#FBE9E7" },
        amber: { DEFAULT: "#9A6A12", mist: "#FBF1DC" },
      },
      fontFamily: {
        sans: ['"Nunito Sans Variable"', "Nunito Sans", "system-ui", "sans-serif"],
      },
      borderRadius: { xl2: "1.25rem" },
      boxShadow: {
        soft: "0 1px 2px rgba(117,87,74,.06), 0 6px 18px -8px rgba(117,87,74,.18)",
        lift: "0 10px 30px -12px rgba(117,87,74,.35)",
      },
      keyframes: {
        "fade-in": { from: { opacity: 0, transform: "translateY(4px)" }, to: { opacity: 1, transform: "none" } },
        thread: { from: { strokeDashoffset: 60 }, to: { strokeDashoffset: 0 } },
      },
      animation: {
        "fade-in": "fade-in .25s ease-out both",
        thread: "thread 1.2s ease-out both",
      },
    },
  },
  plugins: [],
};

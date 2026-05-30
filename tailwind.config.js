/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: "#0D0D0D",
        surface: "#1A1A1A",
        "surface-light": "#2A2A2A",
        border: "#333333",
        accent: "#2D6A4F",
        success: "#34C759",
        destructive: "#FF3B30",
        warning: "#FFD60A",
        "text-primary": "#FFFFFF",
        "text-secondary": "#999999",
      },
    },
  },
  plugins: [],
};

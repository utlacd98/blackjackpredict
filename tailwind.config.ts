import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        felt: {
          950: "#050806",
          900: "#07110d",
          800: "#0c1b16",
          700: "#123025"
        },
        edge: {
          green: "#1ee78a",
          gold: "#f5c84b",
          red: "#ff4d64",
          blue: "#49b6ff",
          ink: "#e8fff5"
        }
      },
      boxShadow: {
        glow: "0 0 34px rgba(30, 231, 138, 0.2)",
        danger: "0 0 30px rgba(255, 77, 100, 0.18)",
        gold: "0 0 28px rgba(245, 200, 75, 0.16)"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Burger Mood (DESIGN.md)
        paper: "#fbf4e9",
        surface: "#fffcf6",
        sunken: "#f3e9da",
        line: { DEFAULT: "#e2d4c0", strong: "#8c7b68" },
        ink: { DEFAULT: "#1d1d1b", soft: "#4f433a", muted: "#6b5d50" },
        orange: { DEFAULT: "#ff5426", hover: "#ff6e45", deep: "#b83a12", tint: "#ffe6dc" },
        veggie: { DEFAULT: "#2f6b3c", tint: "#e3f1df" },
        danger: { DEFAULT: "#a3141f", tint: "#fce4e4" },
        warn: { DEFAULT: "#6e4b00", tint: "#ffedbf" },
        info: { DEFAULT: "#1f4c8f", tint: "#e2ecfa" },
        done: { DEFAULT: "#45368f", tint: "#ebe7f8" },
        voided: { DEFAULT: "#5e544b", tint: "#ede6dc" },
        // Panel: paleta anterior, se retira en la Etapa 3
        navy: {
          deep: "#05101F",
          surface: "#0B1D36",
          elevated: "#112849",
          border: "#1E3A63",
        },
        celeste: {
          DEFAULT: "#6CC4EE",
          soft: "#A6C3E0",
        },
        gold: {
          DEFAULT: "#F5C518",
          hover: "#EAB308",
        },
      },
      boxShadow: {
        float: "0 8px 24px -8px rgba(61, 35, 15, 0.35)",
        sheet: "0 24px 56px -16px rgba(61, 35, 15, 0.45)",
      },
      transitionTimingFunction: {
        mood: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      fontFamily: {
        word: ["var(--font-word)", "Georgia", "serif"],
        name: ["var(--font-name)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-barlow-condensed)", "sans-serif"],
        sans: ["var(--font-manrope)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;

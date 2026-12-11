import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        elevated: "var(--bg-elevated)",
        subtle: "var(--border-subtle)",
        strong: "var(--border-strong)",
        fg: "var(--text-primary)",
        "fg-2": "var(--text-secondary)",
        "fg-muted": "var(--text-muted)",
        accent: "var(--accent)",
        "accent-muted": "var(--accent-muted)",
        "on-accent": "var(--on-accent)",
      },
      borderColor: { DEFAULT: "var(--border-subtle)" },
      fontFamily: {
        serif: ["var(--font-serif)", "ui-serif", "Georgia", "serif"],
        mono: [
          "var(--font-jetbrains)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      keyframes: {
        "slide-in": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "slide-out": {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(100%)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-out": { from: { opacity: "1" }, to: { opacity: "0" } },
      },
      animation: {
        "slide-in": "slide-in 220ms cubic-bezier(0.16, 1, 0.3, 1)",
        "slide-out": "slide-out 160ms ease-in",
        "fade-in": "fade-in 180ms ease-out",
        "fade-out": "fade-out 140ms ease-in",
      },
    },
  },
  plugins: [typography],
};

export default config;

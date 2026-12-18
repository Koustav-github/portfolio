import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        raised: "var(--bg-raised)",
        surface: "var(--surface)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        fg: "var(--fg)",
        "fg-mute": "var(--fg-mute)",
        "fg-faint": "var(--fg-faint)",
        accent: "var(--accent)",
        web: "var(--web)",
        chain: "var(--chain)",
        chain2: "var(--chain2)",
        ai: "var(--ai)",
      },
      fontFamily: {
        display: ["Arapey", "Georgia", "serif"],
        sans: ["Arapey", "Georgia", "serif"],
        mono: ["Arapey", "Georgia", "serif"],
        code: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      maxWidth: {
        shell: "1180px",
      },
      letterSpacing: {
        widest2: "0.22em",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;

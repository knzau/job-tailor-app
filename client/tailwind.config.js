/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // shadcn semantic tokens (HSL vars in index.css)
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Cohere brand palette (DESIGN.md) — direct hex for editorial surfaces
        ink: "#212121",
        canvas: "#ffffff",
        "cohere-black": "#000000",
        "deep-green": "#003c33",
        "dark-navy": "#071829",
        "soft-stone": "#eeece7",
        "pale-green": "#edfce9",
        "pale-blue": "#f1f5ff",
        hairline: "#d9d9dd",
        coral: {
          DEFAULT: "#ff7759",
          soft: "#ffad9b",
        },
        "action-blue": "#1863dc",
        "focus-blue": "#4c6ee6",
        "form-focus": "#9b60aa",
        slate: "#75758a",
        "muted-slate": "#93939f",
        "body-muted": "#616161",
      },
      fontFamily: {
        display: ['"Space Grotesk"', "Inter", "ui-sans-serif", "system-ui"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "Arial"],
        mono: ['"Space Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      fontSize: {
        // Cohere type hierarchy [size, { lineHeight, letterSpacing }]
        hero: ["96px", { lineHeight: "1", letterSpacing: "-1.92px" }],
        "product-display": ["72px", { lineHeight: "1", letterSpacing: "-1.44px" }],
        "section-display": ["60px", { lineHeight: "1", letterSpacing: "-1.2px" }],
        "section-heading": ["48px", { lineHeight: "1.2", letterSpacing: "-0.48px" }],
        "card-heading": ["32px", { lineHeight: "1.2", letterSpacing: "-0.32px" }],
        "feature-heading": ["24px", { lineHeight: "1.3", letterSpacing: "0" }],
        "body-large": ["18px", { lineHeight: "1.4" }],
        "mono-label": ["14px", { lineHeight: "1.4", letterSpacing: "0.28px" }],
      },
      borderRadius: {
        none: "0px",
        xs: "4px",
        sm: "8px",
        DEFAULT: "8px",
        md: "16px",
        lg: "22px",
        xl: "30px",
        pill: "32px",
        "2xl": "30px",
        full: "9999px",
      },
      spacing: {
        section: "80px",
      },
      maxWidth: {
        editorial: "72rem",
      },
    },
  },
  plugins: [],
}

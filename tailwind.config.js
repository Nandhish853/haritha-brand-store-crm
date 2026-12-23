/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#00193b",
          container: "#0f2e59",
          foreground: "#ffffff",
          fixed: "#d7e3ff",
        },
        surface: {
          DEFAULT: "#f8f9ff",
          dim: "#cbdbf5",
          bright: "#f8f9ff",
          container: "#e5eeff",
          "container-low": "#eff4ff",
          "container-lowest": "#ffffff",
          "container-high": "#dce9ff",
          "container-highest": "#d3e4fe",
          variant: "#d3e4fe",
          tint: "#445f8c",
        },
        "on-surface": {
          DEFAULT: "#0b1c30",
          variant: "#44474f",
        },
        secondary: {
          DEFAULT: "#575e70",
          container: "#d9dff5",
          foreground: "#ffffff",
          "fixed-dim": "#c0c6db",
        },
        tertiary: {
          DEFAULT: "#001647",
          container: "#002874",
          foreground: "#ffffff",
          accent: "#2563eb",
        },
        outline: {
          DEFAULT: "#747780",
          variant: "#e2e8f0",
          crisp: "#cbd5e1",
        },
        brand: {
          navy: "#00193b",
          deep: "#0f2e59",
          blue: "#2563eb",
          slate: "#334155",
          warm: "#fbfbf9",
        },
        status: {
          new: "#2563eb",
          pending: "#d97706",
          interested: "#7c3aed",
          negotiating: "#0284c7",
          scheduled: "#ea580c",
          purchased: "#059669",
          lost: "#dc2626",
          noresponse: "#64748b",
        }
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        headline: ["Newsreader", "Georgia", "serif"],
        mono: ["JetBrains Mono", "SFMono-Regular", "Menlo", "monospace"],
      },
      spacing: {
        "space-2xs": "0.25rem",
        "space-xs": "0.5rem",
        "space-sm": "0.75rem",
        "space-md": "1rem",
        "space-lg": "1.5rem",
        "space-xl": "2rem",
        "space-2xl": "3rem",
        "space-3xl": "4rem",
        "space-4xl": "6rem",
        "space-5xl": "8rem",
        "gutter-desktop": "2rem",
        "gutter-mobile": "1.25rem",
      },
      borderRadius: {
        sm: "0.25rem",
        md: "0.375rem",
        lg: "0.5rem",
        xl: "0.75rem",
        "2xl": "1rem",
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(17, 24, 39, 0.03)",
        card: "0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.04)",
        elevated: "0 10px 15px -3px rgba(15, 46, 89, 0.05), 0 4px 6px -4px rgba(15, 46, 89, 0.03)",
        stitch: "0 12px 24px -6px rgba(15, 46, 89, 0.06), 0 4px 8px -2px rgba(15, 46, 89, 0.02)",
      }
    },
  },
  plugins: [],
}

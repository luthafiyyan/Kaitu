import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
      colors: {
        paper: "#F7F6F2",
        card: "#FFFFFF",
        line: "#E4E2DA",
        "line-soft": "#EFEDE6",
        "input-border": "#CFCDC4",
        ink: "#14161A",
        "text-2": "#3A3E45",
        "text-3": "#4A4F57",
        muted: "#5B6068",
        lime: {
          DEFAULT: "#C8F03C",
          soft: "#EEF9C9",
          badge: "#E9F7B3",
          ink: "#2C3A05",
        },
        "link-blue": {
          DEFAULT: "#2F5BFF",
          hover: "#1F3FD0",
        },
        success: {
          DEFAULT: "#1B6B35",
          bg: "#E3F6E8",
        },
        password: {
          DEFAULT: "#1F3FD0",
          bg: "#E8ECFF",
        },
        expired: {
          DEFAULT: "#4A4F57",
          bg: "#ECEBE6",
        },
        danger: {
          DEFAULT: "#B42318",
          bg: "#FEE4E2",
        },
        "dark-phone": "#1E2128",
        "off-switch": "#B9BDC6",
        grip: "#8A8F99",
      },
      borderRadius: {
        "card-lg": "22px",
        card: "18px",
        btn: "12px",
        "btn-lg": "14px",
        "bio-btn": "16px",
        phone: "42px",
        logo: "11px",
      },
    },
  },
  plugins: [],
};

export default config;

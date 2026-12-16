/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        vj: {
          red: "#E1251B",
          redDark: "#B8121B",
          yellow: "#F9C900",
          yellowHover: "#EAB800",
          gold: "#F59E0B",
          dark: "#231F20",
          light: "#FFF9E6",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      // Bo góc nhỏ hơn mặc định để giao diện vuông vức hơn
      borderRadius: {
        lg: "0.25rem",
        xl: "0.375rem",
        "2xl": "0.5rem",
        "3xl": "0.75rem",
      },
      boxShadow: {
        booking: "0 16px 40px -10px rgba(0, 0, 0, 0.22)",
        card: "0 8px 24px -6px rgba(15, 23, 42, 0.1)",
      },
    },
  },
  plugins: [],
};

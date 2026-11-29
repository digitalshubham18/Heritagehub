import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: { DEFAULT: "#FAF6EE", 100: "#F3ECDD", 200: "#E9DFC8" },
        forest: { DEFAULT: "#1F4D3A", 50: "#E8F0EB", 700: "#173B2C", 900: "#0F271D" },
        terracotta: { DEFAULT: "#B8532E", 50: "#FAEBE4", 600: "#9C4222" },
        gold: { DEFAULT: "#D9A441", 100: "#F8EBC9", 600: "#B9852B" },
        maroon: { DEFAULT: "#6E1423", 700: "#561019" },
        ink: "#26261F",
      },
      fontFamily: {
        display: ["var(--font-display)", "var(--font-hi)", "Georgia", "serif"],
        sans: ["var(--font-body)", "var(--font-hi)", "system-ui", "sans-serif"],
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(22px)" }, "100%": { opacity: "1", transform: "none" } },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "scale-in": { "0%": { opacity: "0", transform: "scale(.94)" }, "100%": { opacity: "1", transform: "none" } },
        "slide-down": { "0%": { opacity: "0", transform: "translateY(-10px)" }, "100%": { opacity: "1", transform: "none" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        "float-slow": { "0%,100%": { transform: "translate(0,0) scale(1)" }, "50%": { transform: "translate(18px,-22px) scale(1.06)" } },
        "ken-burns": { "0%": { transform: "scale(1) translate(0,0)" }, "100%": { transform: "scale(1.12) translate(-1.5%,-1%)" } },
        "pulse-ring": { "0%": { boxShadow: "0 0 0 0 rgba(184,83,46,.45)" }, "100%": { boxShadow: "0 0 0 16px rgba(184,83,46,0)" } },
        "gradient-pan": { "0%,100%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" } },
        shine: { "0%": { transform: "translateX(-120%) skewX(-18deg)" }, "100%": { transform: "translateX(260%) skewX(-18deg)" } },
        "draw-line": { "0%": { transform: "scaleX(0)" }, "100%": { transform: "scaleX(1)" } },
      },
      animation: {
        "fade-up": "fade-up .8s cubic-bezier(.2,.7,.2,1) both",
        "fade-in": "fade-in .9s ease both",
        "scale-in": "scale-in .6s cubic-bezier(.2,.7,.2,1) both",
        "slide-down": "slide-down .35s ease both",
        float: "float 6s ease-in-out infinite",
        "float-slow": "float-slow 14s ease-in-out infinite",
        "ken-burns": "ken-burns 18s ease-in-out infinite alternate",
        "pulse-ring": "pulse-ring 2s ease-out infinite",
        "gradient-pan": "gradient-pan 9s ease infinite",
        shine: "shine 3.2s ease-in-out infinite",
        "draw-line": "draw-line 1s .4s cubic-bezier(.2,.7,.2,1) both",
      },
    },
  },
  plugins: [],
};
export default config;

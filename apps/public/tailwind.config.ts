import sharedConfig from "@cms/tailwind-config/tailwind.config.ts";
import type { Config } from "tailwindcss";

/**
 * Public app Tailwind configuration
 * Extends shared config with MakeTiny.co brand tokens.
 *
 * Brand token references use CSS custom properties defined in
 * src/styles/design-tokens.css — prefixed with --mk-*.
 */
const config: Config = {
  presets: [
    {
      ...(sharedConfig as unknown as Record<string, unknown>),
      content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/**/*.{js,ts,jsx,tsx,mdx}",
        "../../packages/ui/src/**/*.{js,ts,jsx,tsx}",
        "../../packages/magicui/src/**/*.{js,ts,jsx,tsx}",
        "../../packages/components/src/**/*.{js,ts,jsx,tsx}",
      ],
    },
  ],
  theme: {
    extend: {
      colors: {
        // MakeTiny brand palette — all reference CSS custom properties
        mk: {
          brand:        "var(--mk-brand)",
          "brand-glow": "var(--mk-brand-glow)",
          "brand-muted":"var(--mk-brand-muted)",
          accent:       "var(--mk-accent)",
          success:      "var(--mk-success)",
          warning:      "var(--mk-warning)",
          bg: {
            primary:   "var(--mk-bg-primary)",
            secondary: "var(--mk-bg-secondary)",
            elevated:  "var(--mk-bg-elevated)",
          },
          text: {
            primary:   "var(--mk-text-primary)",
            secondary: "var(--mk-text-secondary)",
            muted:     "var(--mk-text-muted)",
          },
          border:        "var(--mk-border)",
          "border-bright":"var(--mk-border-bright)",
        },
      },
      fontSize: {
        // Fluid type scale — overrides static Tailwind sizes for brand components
        "mk-xs":   "var(--mk-text-xs)",
        "mk-sm":   "var(--mk-text-sm)",
        "mk-base": "var(--mk-text-base)",
        "mk-lg":   "var(--mk-text-lg)",
        "mk-xl":   "var(--mk-text-xl)",
        "mk-2xl":  "var(--mk-text-2xl)",
        "mk-3xl":  "var(--mk-text-3xl)",
        "mk-hero": "var(--mk-text-hero)",
      },
      borderRadius: {
        "mk-sm":   "var(--mk-radius-sm)",
        "mk-md":   "var(--mk-radius-md)",
        "mk-lg":   "var(--mk-radius-lg)",
        "mk-full": "var(--mk-radius-full)",
      },
      boxShadow: {
        "mk-sm":       "var(--mk-shadow-sm)",
        "mk-md":       "var(--mk-shadow-md)",
        "mk-lg":       "var(--mk-shadow-lg)",
        "mk-brand":    "var(--mk-shadow-brand)",
        "mk-brand-lg": "var(--mk-shadow-brand-lg)",
      },
      backgroundImage: {
        "mk-gradient-brand": "var(--mk-gradient-brand)",
        "mk-gradient-hero":  "var(--mk-gradient-hero)",
        "mk-gradient-text":  "var(--mk-gradient-text)",
      },
      maxWidth: {
        "mk-prose":  "var(--mk-max-width-prose)",
        "mk-narrow": "var(--mk-max-width-narrow)",
        "mk-wide":   "var(--mk-max-width)",
      },
      spacing: {
        // Map mk spacing tokens to Tailwind spacing utilities
        "mk-section-y": "var(--mk-section-y)",
        "mk-section-x": "var(--mk-section-x)",
      },
      transitionTimingFunction: {
        "mk-out":    "var(--mk-ease-out)",
        "mk-spring": "var(--mk-ease-spring)",
      },
    },
  },
};

export default config;

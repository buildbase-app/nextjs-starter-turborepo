/**
 * MakeTiny.co — Framer Motion Animation Variants
 *
 * Spec: Designer 🎨, 2026-02-24 (Section 7)
 *
 * Usage:
 *   import { fadeUp, staggerContainer } from "@/lib/animation-variants";
 *
 *   <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }}>
 *
 * IMPORTANT: All animations must be used inside a `useReducedMotion()` guard:
 *   const shouldReduce = useReducedMotion();
 *   const variant = shouldReduce ? fadeOpacity : fadeUp;
 */

import type { Variants } from "framer-motion";

/** Global easing — ease-out quad */
const EASE_OUT = [0.25, 0.46, 0.45, 0.94] as const;

/** Spring config for interactive elements */
export const SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;

/** Default viewport for scroll-triggered animations */
export const VIEWPORT = { once: true, margin: "-100px" } as const;

// ─── Core Variants ──────────────────────────────────────────────────────────

/**
 * FadeUp — use on most section content (headings, body, cards)
 */
export const fadeUp: Variants = {
  hidden:  { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

/**
 * FadeOpacity — reduced-motion fallback (opacity only, no movement)
 */
export const fadeOpacity: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4 } },
};

/**
 * StaggerContainer — wrap around grids/lists to stagger children
 */
export const staggerContainer: Variants = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

/**
 * ScaleIn — cards, badges, icons
 */
export const scaleIn: Variants = {
  hidden:  { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: "easeOut" } },
};

/**
 * SlideRight — step connectors, progress bars, underlines
 */
export const slideRight: Variants = {
  hidden:  { scaleX: 0, originX: 0 },
  visible: { scaleX: 1, transition: { duration: 0.6, ease: "easeInOut" } },
};

// ─── Component-Specific Variants ────────────────────────────────────────────

/**
 * Nav entrance — slides down from slightly above
 */
export const navEntrance: Variants = {
  hidden:  { opacity: 0, y: -8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut", delay: 0.1 } },
};

/**
 * Hero headline — rises with a slight delay for sequence feel
 */
export const heroHeadline: Variants = {
  hidden:  { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.35 } },
};

/**
 * Hero eyebrow — appears first in sequence
 */
export const heroEyebrow: Variants = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT, delay: 0.2 } },
};

/**
 * Hero CTA row — appears after headline
 */
export const heroCta: Variants = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT, delay: 0.5 } },
};

/**
 * Hero social proof strip
 */
export const heroSocialProof: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.5, delay: 0.65 } },
};

/**
 * Hero visual / dashboard mockup — large, slower reveal
 */
export const heroVisual: Variants = {
  hidden:  { opacity: 0, y: 40, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.8, ease: EASE_OUT, delay: 0.4 } },
};

/**
 * Logo bar — staggered fade-in for brand logos
 */
export const logoBarContainer: Variants = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

export const logoBarItem: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4 } },
};

/**
 * Bento grid card — stagger 0.08s
 */
export const bentoCard: Variants = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

/**
 * Pricing card — with popular card having subtle float
 */
export const pricingCard: Variants = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

/** Infinite float for popular pricing card */
export const floatAnimation = {
  y: [0, -8, 0],
  transition: { duration: 4, ease: "easeInOut", repeat: Infinity },
};

/**
 * Step items for "How It Works" — stagger with longer delay
 */
export const stepContainer: Variants = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

export const stepItem: Variants = {
  hidden:  { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

/**
 * CTA section — scroll-triggered fade+rise
 */
export const ctaContent: Variants = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};

/** Pulse glow for CTA button (idle animation) */
export const pulseGlow = {
  boxShadow: [
    "0 0 16px rgba(99, 102, 241, 0.3)",
    "0 0 32px rgba(99, 102, 241, 0.6)",
    "0 0 16px rgba(99, 102, 241, 0.3)",
  ],
  transition: { duration: 2, ease: "easeInOut", repeat: Infinity },
};

// ─── Helper: get reduced-motion-safe variant ─────────────────────────────────

/**
 * Returns the reduced-motion fallback when `shouldReduce` is true.
 * Use with `useReducedMotion()` from framer-motion.
 *
 * @example
 * const shouldReduce = useReducedMotion();
 * const variant = getMotionVariant(shouldReduce, fadeUp);
 */
export function getMotionVariant(
  shouldReduce: boolean | null,
  fullVariant: Variants,
): Variants {
  return shouldReduce ? fadeOpacity : fullVariant;
}

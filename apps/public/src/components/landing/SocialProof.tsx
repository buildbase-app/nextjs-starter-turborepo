"use client";

import { motion, useReducedMotion } from "framer-motion";

import { Marquee } from "@cms/magicui/components/marquee";

import { SOCIAL_PROOF_LOGOS } from "@/data/landing";
import { getMotionVariant, fadeUp, staggerContainer, fadeOpacity } from "@/lib/animation-variants";

// ─── Logo Card ──────────────────────────────────────────────────────────────

function LogoCard({ name, icon }: { name: string; icon: string }) {
  return (
    <div className="mx-4 flex items-center gap-2.5 rounded-xl border px-5 py-3 border-slate-200/60 bg-slate-50/50 dark:border-slate-800/60 dark:bg-dark-surface-secondary/50">
      <span className="text-xl" aria-hidden="true">
        {icon}
      </span>
      <span className="whitespace-nowrap text-sm font-medium text-slate-500 dark:text-slate-400">
        {name}
      </span>
    </div>
  );
}

// ─── Social Proof Section ───────────────────────────────────────────────────

export function SocialProof() {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);
  const fadeVariant = getMotionVariant(shouldReduce, fadeOpacity);

  const firstRow = SOCIAL_PROOF_LOGOS.slice(0, Math.ceil(SOCIAL_PROOF_LOGOS.length / 2));
  const secondRow = SOCIAL_PROOF_LOGOS.slice(Math.ceil(SOCIAL_PROOF_LOGOS.length / 2));

  return (
    <section
      className="relative w-full overflow-hidden py-16 md:py-24 bg-white dark:bg-dark-surface"
      aria-label="Trusted by leading teams"
    >
      {/* Header */}
      <motion.div
        variants={headlineVariant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="mb-10 text-center px-5"
      >
        <span className="mk-eyebrow mb-3 block">Trusted By</span>
        <h2 className="font-bold leading-tight text-2xl md:text-3xl text-slate-900 dark:text-slate-50">
          Teams that{" "}
          <span className="mk-gradient-text">ship faster</span>
        </h2>
        <p className="mx-auto mt-3 max-w-[480px] text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Adopted by engineering teams, startups, and agencies building
          production-grade products.
        </p>
      </motion.div>

      {/* Marquee rows */}
      <motion.div
        variants={fadeVariant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-60px" }}
        className="relative"
      >
        {/* Row 1 — left to right */}
        <Marquee pauseOnHover className="mb-4 [--duration:35s]">
          {firstRow.map((logo) => (
            <LogoCard key={logo.name} name={logo.name} icon={logo.icon} />
          ))}
        </Marquee>

        {/* Row 2 — right to left */}
        <Marquee reverse pauseOnHover className="[--duration:35s]">
          {secondRow.map((logo) => (
            <LogoCard key={logo.name} name={logo.name} icon={logo.icon} />
          ))}
        </Marquee>

        {/* Fade masks */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-24 md:w-40 bg-gradient-to-r from-white dark:from-dark-surface"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-24 md:w-40 bg-gradient-to-l from-white dark:from-dark-surface"
          aria-hidden="true"
        />
      </motion.div>
    </section>
  );
}

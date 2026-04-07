"use client";

import { motion, useReducedMotion } from "framer-motion";

import { getMotionVariant, fadeUp } from "@/lib/animation-variants";

import { PublicPricingProvider } from "./PublicPricingProvider";
import { PublicPricing } from "./PublicPricing";

export function HomePricingSection() {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);

  return (
    <section
      id="pricing"
      className="w-full py-24 md:py-36 px-5 md:px-12 bg-white dark:bg-dark-surface"
      aria-labelledby="pricing-heading"
    >
      <div className="mx-auto w-full max-w-[1280px]">
        {/* Section header */}
        <motion.div
          variants={headlineVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mb-14 text-center"
        >
          <span className="mk-eyebrow mb-3 block">Pricing</span>
          <h2
            id="pricing-heading"
            className="font-bold leading-tight text-3xl md:text-5xl text-slate-900 dark:text-slate-50"
          >
            Start free,{" "}
            <span className="mk-gradient-text">scale as you grow.</span>
          </h2>
          <p
            className="mx-auto mt-5 max-w-[500px] leading-relaxed text-lg text-slate-500 dark:text-slate-400"
          >
            Build unlimited templates on the free tier. Upgrade for team collaboration, API access, and priority support.
          </p>
        </motion.div>

        {/* Plans */}
        <PublicPricingProvider>
          <PublicPricing />
        </PublicPricingProvider>
      </div>
    </section>
  );
}

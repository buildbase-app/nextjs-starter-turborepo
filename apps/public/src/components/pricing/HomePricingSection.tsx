"use client";

import { motion } from "framer-motion";

import { PublicPricingProvider } from "./PublicPricingProvider";
import { PublicPricing } from "./PublicPricing";

/**
 * HomePricingSection
 *
 * Renders the pricing section on the homepage ("/").
 * Reuses PublicPricingProvider + PublicPricing from the /pricing page.
 */
export function HomePricingSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      {/* Section header */}
      <motion.div
        className="mb-14 text-center"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6 }}
      >
        <p className="text-brand-500 mb-3 text-sm font-semibold uppercase tracking-widest">Pricing</p>
        <h2 className="text-foreground mb-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          Start free, scale as you grow
        </h2>
        <p className="text-muted-foreground mx-auto max-w-2xl text-lg">
          Build unlimited templates on the free tier. Upgrade for team collaboration, API access, and priority support.
        </p>
      </motion.div>

      {/* Plans — dynamic via usePublicPlans, static fallback if unavailable */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.6, delay: 0.15 }}
      >
        <PublicPricingProvider>
          <PublicPricing />
        </PublicPricingProvider>
      </motion.div>
    </section>
  );
}

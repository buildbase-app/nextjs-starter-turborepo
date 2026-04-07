"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Play, Sparkles } from "lucide-react";

import { AnimatedGridPattern } from "@cms/magicui/components/animated-grid-pattern";

import { SiteConfig } from "@/config";
import { useGetStarted } from "@/hooks/use-get-started";
import { isProductLaunched } from "@/lib/utils/launch-status";
import { getMotionVariant, ctaContent } from "@/lib/animation-variants";

export function CTASection() {
  const shouldReduce = useReducedMotion();
  const { isLoadingCta, isLoginLoading, onGetStartedClick, isLogged } = useGetStarted();
  const isProductLive = isProductLaunched();

  const variant = getMotionVariant(shouldReduce, ctaContent);

  return (
    <section
      className="relative w-full overflow-hidden py-28 md:py-40 px-6"
      aria-label="Call to action"
    >
      {/* Dark gradient background */}
      <div className="absolute inset-0 bg-slate-950 dark:bg-black" aria-hidden="true" />

      {/* Grid pattern */}
      {!shouldReduce && (
        <AnimatedGridPattern
          numSquares={25}
          maxOpacity={0.05}
          duration={4}
          className="[mask-image:radial-gradient(800px_circle_at_center,white,transparent)] stroke-white/10 fill-white/5"
        />
      )}

      {/* Top indigo glow */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[600px] -translate-x-1/2 -translate-y-1/2"
        style={{
          background: "radial-gradient(ellipse, rgba(99,102,241,0.4) 0%, rgba(6,182,212,0.2) 40%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      {/* Bottom glow */}
      <div
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-64 w-[500px]"
        style={{
          background: "radial-gradient(ellipse at 50% 100%, rgba(99,102,241,0.2) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      {/* Floating orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          className="absolute top-1/4 left-1/4 h-32 w-32 rounded-full blur-3xl opacity-20"
          style={{ background: "#6366F1" }}
          animate={shouldReduce ? {} : { y: [0, -20, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 h-40 w-40 rounded-full blur-3xl opacity-15"
          style={{ background: "#06B6D4" }}
          animate={shouldReduce ? {} : { y: [0, 20, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        />
      </div>

      <motion.div
        variants={variant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="relative z-10 mx-auto flex max-w-[720px] flex-col items-center gap-7 text-center"
      >
        {/* Badge */}
        <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-1.5">
          <Sparkles size={13} className="mr-2 text-indigo-400" aria-hidden="true" />
          <span className="text-xs font-semibold text-white/70">Free tier included · No per-email fees</span>
        </div>

        {/* Headline */}
        <h2 className="font-extrabold leading-tight text-4xl md:text-6xl text-white">
          Start building beautiful
          <br />
          <span
            className="mk-gradient-text"
            style={{
              background: "linear-gradient(90deg, #818CF8, #06B6D4)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            emails today.
          </span>
        </h2>

        {/* Subtext */}
        <p className="max-w-[500px] leading-relaxed text-lg text-white/60">
          Design with drag-and-drop, export as react-email components, and send via any provider.
          One platform for your entire email workflow.
        </p>

        {/* CTAs */}
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          {isProductLive && (
            <button
              onClick={onGetStartedClick}
              disabled={isLoadingCta || isLoginLoading}
              className="group inline-flex items-center justify-center gap-2 rounded-xl px-8 py-4 text-sm font-semibold text-white transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]"
              style={{
                background: "linear-gradient(135deg, #6366F1, #4F46E5)",
                boxShadow: "0 0 0 1px rgba(99,102,241,0.5), 0 4px 32px rgba(99,102,241,0.4)",
              }}
              aria-label={isLogged ? "Go to the app" : "Get started for free"}
            >
              {isLogged ? "Go to app" : "Get Started Free"}
              <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          )}

          <button
            onClick={() =>
              window.open(SiteConfig.calendlyLink, "_blank", "noopener,noreferrer")
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 backdrop-blur-sm px-8 py-4 text-sm font-medium text-white/80 transition-all duration-200 hover:border-white/40 hover:bg-white/10 hover:text-white active:scale-[0.98]"
            aria-label="Book a demo"
          >
            <Play size={13} strokeWidth={2.5} className="fill-current opacity-70" />
            Book a Demo
          </button>
        </div>

        {/* Trust signals */}
        <div className="flex flex-wrap items-center justify-center gap-5 pt-2">
          {[
            "1,000+ developers",
            "Free tier included",
            "Credit card for paid plans",
            "No per-email fees",
          ].map((item) => (
            <span key={item} className="flex items-center gap-1.5 text-xs text-white/50">
              <span className="h-1 w-1 rounded-full bg-indigo-400" aria-hidden="true" />
              {item}
            </span>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

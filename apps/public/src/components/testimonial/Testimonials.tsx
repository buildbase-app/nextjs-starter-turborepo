"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { TbStarFilled } from "react-icons/tb";

import { Marquee } from "@cms/magicui/components/marquee";
import { getMotionVariant, fadeUp } from "@/lib/animation-variants";
import { SiteConfig } from "@/config";

// ─── Testimonial data ─────────────────────────────────────────────────────────

const TESTIMONIALS = [
  {
    text: "We replaced Unlayer with this editor and saved $200/month. The react-email output means our developers can actually maintain the templates.",
    name: "Alex Thompson",
    role: "Head of Engineering",
    company: "CloudNest",
    avatar: "AT",
    avatarColor: "#6366F1",
    highlight: "saved $200/month",
  },
  {
    text: "Finally an email builder that respects developers. Drag-and-drop for the marketing team, clean JSX export for engineering. Best of both worlds.",
    name: "Priya Sharma",
    role: "Director of Product",
    company: "ScaleOps",
    avatar: "PS",
    avatarColor: "#06B6D4",
    highlight: "Best of both worlds.",
  },
  {
    text: "Our email open rates jumped 23% after redesigning all templates with this editor. The cross-client rendering is genuinely reliable.",
    name: "Michael Chen",
    role: "Growth Lead",
    company: "NovaTech",
    avatar: "MC",
    avatarColor: "#10B981",
    highlight: "open rates jumped 23%",
  },
  {
    text: "I'm a marketer, not a developer. This tool lets me build professional emails without touching code. The preview mode saves hours of testing.",
    name: "Sarah Williams",
    role: "VP of Marketing",
    company: "Elevate Labs",
    avatar: "SW",
    avatarColor: "#F59E0B",
    highlight: "saves hours of testing.",
  },
  {
    text: "Onboarded in minutes and had our first campaign live the same day. The setup is clean, the UI is intuitive, and everything just works.",
    name: "David Kim",
    role: "Staff Engineer",
    company: "Terraform AI",
    avatar: "DK",
    avatarColor: "#8B5CF6",
    highlight: "full control.",
  },
  {
    text: "The variable system is exactly what we needed for transactional emails. Preview with real data before shipping — no more broken templates.",
    name: "Emma Rodriguez",
    role: "Email Platform Lead",
    company: "Stripe",
    avatar: "ER",
    avatarColor: "#EC4899",
    highlight: "no more broken templates.",
  },
  {
    text: "Onboarded our entire marketing team in under an hour. They love the intuitive interface. Engineering loves the clean code exports.",
    name: "James Park",
    role: "CTO",
    company: "LaunchPad",
    avatar: "JP",
    avatarColor: "#6366F1",
    highlight: "under an hour.",
  },
  {
    text: "The multi-provider support is a game changer. We switched from SendGrid to Resend without touching a single template.",
    name: "Anika Patel",
    role: "DevOps Lead",
    company: "Orbita",
    avatar: "AP",
    avatarColor: "#06B6D4",
    highlight: "without touching a single template.",
  },
  {
    text: "Real-time analytics changed how we approach email campaigns. Seeing opens and clicks as they happen is incredibly powerful.",
    name: "Tom Nakamura",
    role: "Marketing Director",
    company: "Flux Digital",
    avatar: "TN",
    avatarColor: "#10B981",
    highlight: "Seeing opens and clicks as they happen",
  },
  {
    text: "Finally — an email tool with a proper API. We integrated it into our product in a weekend. The SDK is type-safe and well-documented.",
    name: "Charlotte Brown",
    role: "Full Stack Developer",
    company: "Momentum",
    avatar: "CB",
    avatarColor: "#F59E0B",
    highlight: "We integrated it into our product in a weekend.",
  },
];

// ─── Card component ───────────────────────────────────────────────────────────

function TestimonialCard({
  text,
  name,
  role,
  company,
  avatar,
  avatarColor,
  highlight,
}: {
  text: string;
  name: string;
  role: string;
  company: string;
  avatar: string;
  avatarColor: string;
  highlight?: string;
}) {
  // Render highlighted text
  const renderText = () => {
    if (!highlight) return text;
    const parts = text.split(highlight);
    return (
      <>
        {parts[0]}
        <strong className="text-slate-900 dark:text-slate-100">{highlight}</strong>
        {parts[1]}
      </>
    );
  };

  return (
    <figure
      className="relative flex flex-col justify-between w-[320px] shrink-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-surface-elevated p-5 mx-2 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300"
      aria-label={`Testimonial from ${name}`}
    >
      {/* Stars */}
      <div className="mb-3 flex items-center gap-0.5" aria-label="5 star rating">
        {[...Array(5)].map((_, i) => (
          <TbStarFilled key={i} className="h-3.5 w-3.5" style={{ color: "#F59E0B" }} aria-hidden="true" />
        ))}
      </div>

      {/* Quote */}
      <blockquote className="flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        {renderText()}
      </blockquote>

      {/* Author */}
      <figcaption className="flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
          style={{ background: avatarColor }}
          aria-hidden="true"
        >
          {avatar}
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">{name}</p>
          <p className="text-xs text-slate-400 dark:text-slate-600">{role} · {company}</p>
        </div>
      </figcaption>
    </figure>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const Testimonials = () => {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);

  const row1 = TESTIMONIALS.slice(0, 5);
  const row2 = TESTIMONIALS.slice(5);

  return (
    <section
      id="testimonials"
      className="w-full py-24 md:py-36 bg-slate-50 dark:bg-dark-surface-secondary overflow-hidden"
      aria-labelledby="testimonials-heading"
    >
      {/* Header */}
      <motion.div
        variants={headlineVariant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="mb-14 px-6 text-center"
      >
        <span className="mk-eyebrow mb-3 block">Testimonials</span>
        <h2
          id="testimonials-heading"
          className="font-bold leading-tight text-3xl md:text-5xl text-slate-900 dark:text-slate-50"
        >
          Loved by developers{" "}
          <span className="mk-gradient-text">and marketers alike.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-[480px] leading-relaxed text-lg text-slate-500 dark:text-slate-400">
          See what teams are saying about building emails with {SiteConfig.name}.
        </p>
      </motion.div>

      {/* Marquee rows */}
      <div className="relative">
        {/* Fade edges */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 z-10 w-32 bg-gradient-to-r from-slate-50 dark:from-dark-surface-secondary to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 z-10 w-32 bg-gradient-to-l from-slate-50 dark:from-dark-surface-secondary to-transparent" aria-hidden="true" />

        {shouldReduce ? (
          // Reduced motion: static grid
          <div className="px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-[1000px] mx-auto">
            {TESTIMONIALS.map((t, i) => (
              <TestimonialCard key={i} {...t} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Row 1 — left-to-right */}
            <Marquee pauseOnHover className="[--duration:50s]" repeat={3}>
              {row1.map((t, i) => (
                <TestimonialCard key={i} {...t} />
              ))}
            </Marquee>

            {/* Row 2 — right-to-left */}
            <Marquee pauseOnHover reverse className="[--duration:45s]" repeat={3}>
              {row2.map((t, i) => (
                <TestimonialCard key={i} {...t} />
              ))}
            </Marquee>
          </div>
        )}
      </div>

      {/* Stats strip */}
      <motion.div
        variants={headlineVariant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="mt-14 flex flex-wrap items-center justify-center gap-8 px-6"
      >
        {[
          { value: "1,000+", label: "Happy developers" },
          { value: "5.0 ⭐", label: "Average rating" },
          { value: "98.7%", label: "Deliverability rate" },
          { value: "$0", label: "Per-email fees" },
        ].map(({ value, label }) => (
          <div key={label} className="text-center">
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">{value}</p>
            <p className="text-sm text-slate-400 dark:text-slate-600">{label}</p>
          </div>
        ))}
      </motion.div>
    </section>
  );
};

export default Testimonials;

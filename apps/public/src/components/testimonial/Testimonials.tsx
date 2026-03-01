"use client";

import React from "react";
import { motion } from "framer-motion";
import { TbStarFilled } from "react-icons/tb";

import { cn } from "@cms/ui/lib/utils";

type Testimonial = {
  text: string;
  name: string;
  role: string;
  avatarUrl: string;
};

const testimonials: Testimonial[] = [
  {
    text: "We replaced Unlayer with this editor and saved $200/month. The react-email output means our developers can actually maintain the templates.",
    name: "Alex Thompson",
    role: "Head of Engineering, CloudNest",
    avatarUrl: "https://i.pravatar.cc/80?u=a042581f4e29026704h",
  },
  {
    text: "Finally an email builder that respects developers. Drag-and-drop for the marketing team, clean JSX export for the engineering team. Best of both worlds.",
    name: "Priya Sharma",
    role: "Director of Product, ScaleOps",
    avatarUrl: "https://i.pravatar.cc/80?u=a042581f4e29026704i",
  },
  {
    text: "Our email open rates jumped 23% after redesigning all templates with this editor. The cross-client rendering is genuinely reliable.",
    name: "Michael Chen",
    role: "Growth Lead, NovaTech",
    avatarUrl: "https://i.pravatar.cc/80?u=a042581f4e29026704j",
  },
  {
    text: "I'm a marketer, not a developer. This tool lets me build professional emails without touching code. The preview mode saves hours of testing.",
    name: "Sarah Williams",
    role: "VP of Marketing, Elevate Labs",
    avatarUrl: "https://i.pravatar.cc/80?u=a042581f4e29026704k",
  },
  {
    text: "Self-hosted the entire platform in our infrastructure. The Turborepo setup is clean, deployment was straightforward, and we have full control.",
    name: "David Kim",
    role: "Staff Engineer, Terraform AI",
    avatarUrl: "https://i.pravatar.cc/80?u=a042581f4e29026704l",
  },
  {
    text: "The variable system is exactly what we needed for our transactional emails. Preview with real data before shipping — no more broken templates.",
    name: "Emma Rodriguez",
    role: "Email Platform Lead, Stripe",
    avatarUrl: "https://i.pravatar.cc/80?u=a042581f4e29026704m",
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const Testimonials = () => {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:py-28" aria-label="Customer testimonials">
      {/* Section header */}
      <motion.div
        className="mb-16 text-center"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6 }}
      >
        <p className="text-brand-500 mb-3 text-sm font-semibold uppercase tracking-widest">Testimonials</p>
        <h2 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
          Loved by developers
          <br className="hidden sm:block" />
          <span className="text-brand-500"> and marketers alike</span>
        </h2>
      </motion.div>

      {/* Testimonial grid — masonry-style with 3 columns */}
      <motion.div
        className="columns-1 gap-6 sm:columns-2 lg:columns-3"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        transition={{ staggerChildren: 0.08 }}
      >
        {testimonials.map((t) => (
          <motion.div key={t.name} variants={cardVariants} className="mb-6 break-inside-avoid">
            <div
              className={cn(
                "rounded-2xl border border-border/50 bg-card/50 p-6",
                "hover:border-border hover:shadow-md transition-all duration-300",
                "backdrop-blur-sm",
              )}
            >
              {/* Stars */}
              <div className="mb-4 flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <TbStarFilled key={i} className="size-4 text-yellow-500" />
                ))}
              </div>

              {/* Quote */}
              <p className="text-foreground/90 mb-5 text-sm leading-relaxed">&ldquo;{t.text}&rdquo;</p>

              {/* Author */}
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={t.avatarUrl}
                  alt={t.name}
                  width={40}
                  height={40}
                  className="size-10 rounded-full object-cover"
                  loading="lazy"
                />
                <div>
                  <p className="text-foreground text-sm font-semibold">{t.name}</p>
                  <p className="text-muted-foreground text-xs">{t.role}</p>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
};

export default Testimonials;

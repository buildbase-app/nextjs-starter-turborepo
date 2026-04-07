"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Marquee } from "@cms/magicui/components/marquee";

// ─── Tech logos rendered as inline SVG-like elements ──────────────────────────
// Using text + styled boxes as logo placeholders since we don't have real SVGs

interface TechLogo {
  name: string;
  color: string;
  bgColor: string;
}

const TECH_LOGOS: TechLogo[] = [
  { name: "Next.js", color: "#000000", bgColor: "#f8f8f8" },
  { name: "Stripe", color: "#635BFF", bgColor: "#f0efff" },
  { name: "Resend", color: "#000000", bgColor: "#f8f8f8" },
  { name: "Prisma", color: "#2D3748", bgColor: "#EBF8FF" },
  { name: "Supabase", color: "#3ECF8E", bgColor: "#ECFDF5" },
  { name: "Tailwind", color: "#38BDF8", bgColor: "#EFF9FF" },
  { name: "TypeScript", color: "#3178C6", bgColor: "#EBF4FF" },
  { name: "SendGrid", color: "#1A82E2", bgColor: "#EBF5FF" },
  { name: "AWS SES", color: "#FF9900", bgColor: "#FFF7EB" },
  { name: "Turborepo", color: "#EF4444", bgColor: "#FEF2F2" },
  { name: "Vercel", color: "#000000", bgColor: "#f8f8f8" },
  { name: "Mailgun", color: "#E0134C", bgColor: "#FFF0F3" },
];

function LogoItem({ logo }: { logo: TechLogo }) {
  return (
    <div
      className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-surface-elevated px-4 py-2 shadow-sm mx-2"
    >
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ background: logo.color }}
        aria-hidden="true"
      />
      <span className="text-sm font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
        {logo.name}
      </span>
    </div>
  );
}

export function LogoStrip() {
  const shouldReduce = useReducedMotion();

  return (
    <section
      className="w-full py-10 bg-white dark:bg-dark-surface overflow-hidden"
      aria-label="Built with best-in-class tools"
    >
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-600 mb-6">
          Built with industry-leading tools
        </p>

        {shouldReduce ? (
          <div className="flex flex-wrap justify-center gap-3 px-6">
            {TECH_LOGOS.map((logo) => (
              <LogoItem key={logo.name} logo={logo} />
            ))}
          </div>
        ) : (
          <div className="relative">
            {/* Fade edges */}
            <div className="pointer-events-none absolute left-0 top-0 bottom-0 z-10 w-24 bg-gradient-to-r from-white dark:from-dark-surface to-transparent" aria-hidden="true" />
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 z-10 w-24 bg-gradient-to-l from-white dark:from-dark-surface to-transparent" aria-hidden="true" />

            <Marquee pauseOnHover className="[--duration:30s]" repeat={3}>
              {TECH_LOGOS.map((logo) => (
                <LogoItem key={logo.name} logo={logo} />
              ))}
            </Marquee>
          </div>
        )}
      </motion.div>
    </section>
  );
}

"use client";

import { useReducedMotion, motion } from "framer-motion";
import {
  MousePointerClick,
  Send,
  Monitor,
  BarChart3,
  Layers,
  Workflow,
} from "lucide-react";

import {
  getMotionVariant,
  fadeUp,
  staggerContainer,
  bentoCard,
} from "@/lib/animation-variants";

// ─── Types ────────────────────────────────────────────────────────────────────

interface BentoFeature {
  id: string;
  label: string;
  title: string;
  description: string;
  icon: React.ElementType;
  visual: React.ReactNode;
  /** CSS grid-area for desktop bento layout */
  gridArea: string;
}

// ─── Feature data ──────────────────────────────────────────────────────────────

const FEATURES: BentoFeature[] = [
  {
    id: "drag-drop",
    label: "Editor",
    title: "Drag & Drop Editor",
    description:
      "Build emails visually with an intuitive canvas. Drag blocks from the palette, reorder with ease, and see changes instantly. No coding required.",
    icon: MousePointerClick,
    visual: null,
    gridArea: "core",
  },
  {
    id: "multi-provider",
    label: "Sending",
    title: "Multi-Provider Sending",
    description:
      "Send emails through Resend, SendGrid, Amazon SES, Mailgun, or SMTP. Switch providers anytime — your templates stay the same.",
    icon: Send,
    visual: null,
    gridArea: "analytics",
  },
  {
    id: "live-preview",
    label: "Preview",
    title: "Live Preview",
    description:
      "Toggle between desktop and mobile views in real-time. What you see is exactly what your recipients get in their inbox.",
    icon: Monitor,
    visual: null,
    gridArea: "geo",
  },
  {
    id: "block-types",
    label: "Blocks",
    title: "13+ Block Types",
    description:
      "Text, headings, buttons, images, dividers, sections, columns, containers — everything you need for professional emails.",
    icon: Layers,
    visual: null,
    gridArea: "device",
  },
  {
    id: "tracking",
    label: "Analytics",
    title: "Open & Click Tracking",
    description:
      "Automatic tracking for every email. See who opened, what they clicked, bounce rates, and unsubscribes — all in real-time from your dashboard.",
    icon: BarChart3,
    visual: null,
    gridArea: "api",
  },
  {
    id: "automation",
    label: "Automation",
    title: "Campaign Workflows",
    description:
      "Build multi-step automation workflows visually. Welcome sequences, drip campaigns, follow-ups — schedule and automate your entire email strategy.",
    icon: Workflow,
    visual: null,
    gridArea: "ab",
  },
];

// ─── Bento card ───────────────────────────────────────────────────────────────

interface BentoCardProps {
  feature: BentoFeature;
  shouldReduce: boolean | null;
}

function BentoCard({ feature, shouldReduce }: BentoCardProps) {
  const Icon = feature.icon;
  const cardVariant = getMotionVariant(shouldReduce, bentoCard);

  return (
    <motion.article
      variants={cardVariant}
      className="mk-card group flex flex-col p-5"
      style={{ "--grid-area": feature.gridArea } as React.CSSProperties}
      aria-label={feature.title}
    >
      {/* Icon */}
      <div
        className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/[0.08] dark:bg-indigo-500/12"
        aria-hidden="true"
      >
        <Icon size={18} className="text-indigo-500" strokeWidth={1.5} />
      </div>

      {/* Label */}
      <span className="mk-eyebrow mb-1">{feature.label}</span>

      {/* Title */}
      <h3
        className="font-semibold leading-snug text-xl md:text-2xl text-slate-900 dark:text-slate-50"
      >
        {feature.title}
      </h3>

      {/* Description */}
      <p
        className="mt-2 leading-relaxed text-sm text-slate-600 dark:text-slate-400"
      >
        {feature.description}
      </p>

      {/* Visual accent */}
      {feature.visual && <div className="mt-auto pt-2">{feature.visual}</div>}
    </motion.article>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

type FeaturesProps = {
  showCta?: boolean;
};

export const Features = ({ showCta: _showCta = true }: FeaturesProps) => {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);
  const containerVariant = getMotionVariant(shouldReduce, staggerContainer);

  return (
    <section
      id="features"
      className="w-full py-20 md:py-32 px-5 md:px-20 bg-white dark:bg-dark-surface"
      aria-labelledby="features-heading"
    >
      <div className="mx-auto w-full max-w-[1280px]">

        {/* Section header */}
        <motion.div
          variants={headlineVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mb-12 text-center"
        >
          <span className="mk-eyebrow mb-3 block">Features</span>
          <h2
            id="features-heading"
            className="font-bold leading-tight text-3xl md:text-4xl text-slate-900 dark:text-slate-50"
          >
            Build, send, and track{" "}
            <span className="mk-gradient-text">beautiful emails.</span>
          </h2>
          <p
            className="mx-auto mt-4 max-w-[560px] leading-relaxed text-base text-slate-600 dark:text-slate-400"
          >
            A complete email platform — from visual design to multi-provider sending to real-time analytics.
          </p>
        </motion.div>

        {/* Bento grid — desktop uses named grid areas, mobile stacks to 1 col */}
        <style>{`
          .mk-bento-grid {
            display: grid;
            gap: 1rem;
            grid-template-columns: 1fr;
          }
          .mk-bento-grid > * { grid-area: unset; }

          @media (min-width: 768px) {
            .mk-bento-grid {
              grid-template-columns: 1fr 1fr 1fr;
              grid-template-areas:
                "core    core    analytics"
                "geo     device  analytics"
                "api     api     ab";
            }
            .mk-bento-grid > * { grid-area: var(--grid-area); }
          }
        `}</style>

        <motion.div
          variants={containerVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mk-bento-grid"
        >
          {FEATURES.map((feature) => (
            <BentoCard key={feature.id} feature={feature} shouldReduce={shouldReduce} />
          ))}
        </motion.div>
      </div>
    </section>
  );
};

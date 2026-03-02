"use client";

import { motion } from "framer-motion";
import {
  MousePointerClick,
  Code2,
  Monitor,
  Palette,
  Layers,
  Zap,
  Download,
  Shield,
  Smartphone,
} from "lucide-react";

import { cn } from "@cms/ui/lib/utils";

type FeatureItem = {
  icon: React.ElementType;
  title: string;
  description: string;
  gradient: string;
};

const features: FeatureItem[] = [
  {
    icon: MousePointerClick,
    title: "Drag & Drop Editor",
    description:
      "Build emails visually with an intuitive canvas. Drag blocks from the palette, reorder with ease, and see changes instantly.",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    icon: Code2,
    title: "react-email Output",
    description:
      "Every template exports clean react-email JSX components. Copy into your codebase or render to cross-client HTML.",
    gradient: "from-violet-500 to-purple-500",
  },
  {
    icon: Monitor,
    title: "Live Preview",
    description:
      "Toggle between desktop and mobile views in real-time. What you see is what your recipients get.",
    gradient: "from-orange-500 to-red-500",
  },
  {
    icon: Layers,
    title: "13+ Block Types",
    description:
      "Text, headings, buttons, images, dividers, sections, columns, containers, HTML — everything you need for professional emails.",
    gradient: "from-emerald-500 to-teal-500",
  },
  {
    icon: Palette,
    title: "Full Styling Control",
    description:
      "Per-block properties panel with fonts, colors, padding, borders, and alignment. Pixel-perfect control over every element.",
    gradient: "from-pink-500 to-rose-500",
  },
  {
    icon: Zap,
    title: "Template Variables",
    description:
      "Insert {{variables}} for dynamic content — names, links, dates. Preview with sample data before sending.",
    gradient: "from-amber-500 to-yellow-500",
  },
  {
    icon: Download,
    title: "One-Click Export",
    description:
      "Export as HTML, react-email JSX, or plain text. Send test emails directly from the editor to verify rendering.",
    gradient: "from-indigo-500 to-blue-500",
  },
  {
    icon: Shield,
    title: "Cross-Client Tested",
    description:
      "Built on react-email's battle-tested rendering engine. Works in Gmail, Outlook, Apple Mail, and every major client.",
    gradient: "from-teal-500 to-green-500",
  },
  {
    icon: Smartphone,
    title: "Mobile-First",
    description:
      "Responsive by default. Emails adapt gracefully across screen sizes without extra configuration.",
    gradient: "from-fuchsia-500 to-purple-500",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.1,
    },
  },
};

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

export const Features = () => {
  return (
    <section id="features" className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
      {/* Section header */}
      <motion.div
        className="mb-16 text-center"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6 }}
      >
        <p className="text-brand-500 mb-3 text-sm font-semibold uppercase tracking-widest">Features</p>
        <h2 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          Everything you need to build
          <br className="hidden sm:block" />
          <span className="text-brand-500"> beautiful emails</span>
        </h2>
        <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg">
          A complete visual editor powered by react-email. No more fighting with table-based layouts.
        </p>
      </motion.div>

      {/* Features grid */}
      <motion.div
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
      >
        {features.map((feature) => (
          <motion.div
            key={feature.title}
            variants={cardVariants}
            className={cn(
              "group relative overflow-hidden rounded-2xl",
              "border border-border/50 bg-card/50",
              "p-6 sm:p-8",
              "hover:border-border hover:shadow-lg",
              "transition-all duration-300",
              "backdrop-blur-sm",
            )}
          >
            {/* Hover gradient */}
            <div
              className={cn(
                "absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-[0.03] transition-opacity duration-500",
                feature.gradient,
              )}
            />

            {/* Icon */}
            <div
              className={cn(
                "mb-5 inline-flex items-center justify-center rounded-xl p-2.5",
                "bg-gradient-to-br text-white shadow-sm",
                feature.gradient,
              )}
            >
              <feature.icon className="size-5" strokeWidth={2} />
            </div>

            {/* Content */}
            <h3 className="text-foreground mb-2 text-lg font-semibold">{feature.title}</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
};

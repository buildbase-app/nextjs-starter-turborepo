"use client";

import { motion, useReducedMotion } from "framer-motion";
import { MousePointerClick, Send, BarChart3, ArrowRight } from "lucide-react";

import { getMotionVariant, fadeUp, staggerContainer } from "@/lib/animation-variants";
import { SiteConfig } from "@/config";

const STEPS = [
  {
    step: "01",
    icon: MousePointerClick,
    title: "Design Your Email",
    description:
      "Open the visual editor, drag blocks onto the canvas, style everything with the properties panel, and preview on desktop and mobile — all without writing a single line of code.",
    accentColor: "#6366F1",
    visual: (
      <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-dark-surface shadow-xl shadow-slate-200/50 dark:shadow-black/30">
        {/* Window chrome */}
        <div className="flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-secondary px-3 py-2.5">
          <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <div className="ml-auto text-[10px] text-slate-400 dark:text-slate-600 font-mono">Editor</div>
        </div>
        {/* Content */}
        <div className="flex">
          {/* Sidebar blocks */}
          <div className="w-20 border-r border-slate-100 dark:border-slate-800 p-2 space-y-1.5">
            {["Text", "Button", "Image", "Divider"].map((b) => (
              <div key={b} className="rounded px-1.5 py-1 bg-slate-50 dark:bg-dark-surface-elevated text-[9px] text-slate-500 dark:text-slate-500 text-center cursor-grab">
                {b}
              </div>
            ))}
          </div>
          {/* Canvas */}
          <div className="flex-1 p-3 bg-slate-100 dark:bg-dark-surface-elevated flex items-center justify-center">
            <div className="w-full max-w-[140px] rounded-lg bg-white dark:bg-dark-surface border border-indigo-200 dark:border-indigo-900 overflow-hidden shadow-sm">
              <div className="bg-indigo-500 px-3 py-4 text-center">
                <div className="h-1.5 w-16 mx-auto rounded bg-white/40 mb-1" />
                <div className="h-1 w-10 mx-auto rounded bg-white/25" />
              </div>
              <div className="p-3 space-y-1.5">
                <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-1.5 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-1.5 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="mt-3 flex justify-center">
                  <div className="rounded bg-indigo-500 px-3 py-1.5">
                    <div className="h-1 w-10 rounded bg-white/70" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Drag indicator */}
        <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-secondary px-3 py-1.5 flex items-center justify-between">
          <span className="text-[9px] text-slate-400 dark:text-slate-600">Drag blocks to design</span>
          <span className="text-[9px] font-semibold text-indigo-500">Live preview ✓</span>
        </div>
      </div>
    ),
  },
  {
    step: "02",
    icon: Send,
    title: "Configure & Send",
    description:
      `Choose your email provider, pick a contact list, add personalization variables, and hit send. ${SiteConfig.name} handles DKIM, SPF, and delivery automatically.`,
    accentColor: "#06B6D4",
    visual: (
      <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-dark-surface shadow-xl shadow-slate-200/50 dark:shadow-black/30">
        <div className="flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-secondary px-3 py-2.5">
          <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <div className="ml-auto text-[10px] text-slate-400 dark:text-slate-600 font-mono">Send Campaign</div>
        </div>
        <div className="p-4 space-y-3">
          {/* Provider */}
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-600">Provider</label>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-elevated px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-black shrink-0" />
              <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">Resend</span>
              <span className="ml-auto text-[10px] text-emerald-500 font-semibold">Connected ✓</span>
            </div>
          </div>
          {/* Recipients */}
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-600">Recipients</label>
            <div className="mt-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-elevated px-3 py-2">
              <span className="text-xs text-slate-700 dark:text-slate-300">Marketing List · 4,231 contacts</span>
            </div>
          </div>
          {/* Send button */}
          <button className="w-full rounded-xl bg-cyan-500 py-2.5 text-xs font-bold text-white shadow-sm shadow-cyan-500/30 flex items-center justify-center gap-2">
            <Send size={12} />
            Send to 4,231 contacts
          </button>
          <div className="text-center text-[10px] text-slate-400 dark:text-slate-600">
            SPF · DKIM · DMARC auto-configured
          </div>
        </div>
      </div>
    ),
  },
  {
    step: "03",
    icon: BarChart3,
    title: "Track & Optimize",
    description:
      `Watch opens, clicks, and conversions flow in real-time. ${SiteConfig.name} tracks every interaction automatically — no extra setup, no third-party pixels.`,
    accentColor: "#10B981",
    visual: (
      <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-dark-surface shadow-xl shadow-slate-200/50 dark:shadow-black/30">
        <div className="flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-secondary px-3 py-2.5">
          <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <div className="ml-auto text-[10px] text-slate-400 dark:text-slate-600 font-mono">Analytics</div>
        </div>
        <div className="p-4 space-y-3">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Open Rate", value: "42.3%", color: "text-emerald-600 dark:text-emerald-400", up: true },
              { label: "Click Rate", value: "12.8%", color: "text-indigo-600 dark:text-indigo-400", up: true },
              { label: "Bounces", value: "0.3%", color: "text-amber-600 dark:text-amber-400", up: false },
            ].map(({ label, value, color, up }) => (
              <div key={label} className="rounded-lg bg-slate-50 dark:bg-dark-surface-elevated p-2 text-center">
                <p className={`text-sm font-bold ${color}`}>{value}</p>
                <p className="text-[9px] text-slate-400 dark:text-slate-600 mt-0.5">{label}</p>
                <p className={`text-[8px] font-medium mt-0.5 ${up ? "text-emerald-500" : "text-red-500"}`}>{up ? "↑" : "↓"} vs last</p>
              </div>
            ))}
          </div>
          {/* Mini chart */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[9px] text-slate-400 dark:text-slate-600">Opens over time</span>
              <span className="text-[9px] text-emerald-500 font-medium">Live</span>
            </div>
            <div className="flex items-end gap-0.5 h-10">
              {[30, 55, 40, 70, 50, 85, 65, 90, 72, 88, 95, 80].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm"
                  style={{
                    height: `${h}%`,
                    background: i >= 10
                      ? "linear-gradient(180deg, #10B981, #06B6D4)"
                      : i >= 8
                        ? "rgba(16,185,129,0.5)"
                        : "rgba(16,185,129,0.2)",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
  },
];

// ─── Connector arrow ──────────────────────────────────────────────────────────

function StepConnector({ color }: { color: string }) {
  return (
    <div className="hidden md:flex items-center justify-center py-6" aria-hidden="true">
      <div className="flex items-center gap-2">
        <div className="h-px w-12 opacity-30" style={{ background: color }} />
        <ArrowRight size={16} style={{ color }} className="opacity-50" />
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function HowItWorks() {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);
  const containerVariant = getMotionVariant(shouldReduce, staggerContainer);

  return (
    <section
      id="how-it-works"
      className="w-full py-24 md:py-36 px-5 md:px-12 bg-slate-50 dark:bg-dark-surface-secondary"
      aria-labelledby="how-heading"
    >
      <div className="mx-auto w-full max-w-[1280px]">
        {/* Header */}
        <motion.div
          variants={headlineVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mb-16 text-center"
        >
          <span className="mk-eyebrow mb-3 block">How It Works</span>
          <h2
            id="how-heading"
            className="font-bold leading-tight text-3xl md:text-5xl text-slate-900 dark:text-slate-50"
          >
            From design to delivery{" "}
            <span className="mk-gradient-text">in minutes.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[540px] leading-relaxed text-lg text-slate-500 dark:text-slate-400">
            Three steps is all it takes. No complicated setup, no dev resources required.
          </p>
        </motion.div>

        {/* Steps */}
        <motion.div
          variants={containerVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="space-y-16 md:space-y-0"
        >
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const isEven = index % 2 === 1;

            return (
              <motion.div
                key={step.step}
                variants={{
                  hidden: { opacity: 0, y: 40 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.6, delay: index * 0.15, ease: [0.25, 0.46, 0.45, 0.94] },
                  },
                }}
                className={`flex flex-col gap-10 md:gap-16 md:items-center ${
                  isEven ? "md:flex-row-reverse" : "md:flex-row"
                }`}
              >
                {/* Text side */}
                <div className="flex-1 max-w-lg">
                  <div className="flex items-center gap-4 mb-5">
                    {/* Step number */}
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-2xl text-white font-extrabold text-lg shadow-lg shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${step.accentColor}CC, ${step.accentColor})`,
                        boxShadow: `0 8px 24px ${step.accentColor}30`,
                      }}
                    >
                      {step.step}
                    </div>
                    {/* Icon */}
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
                      style={{ background: `${step.accentColor}15` }}
                    >
                      <Icon size={18} style={{ color: step.accentColor }} strokeWidth={1.5} />
                    </div>
                  </div>

                  <h3 className="mb-4 font-bold text-2xl md:text-3xl text-slate-900 dark:text-slate-50">
                    {step.title}
                  </h3>
                  <p className="leading-relaxed text-base text-slate-500 dark:text-slate-400">
                    {step.description}
                  </p>

                  {/* Feature bullets */}
                  <div className="mt-6 space-y-2">
                    {(index === 0
                      ? ["13+ block types", "Live desktop & mobile preview", "No code required"]
                      : index === 1
                        ? ["6+ email providers", "Contact list management", "Auto SPF/DKIM/DMARC"]
                        : ["Real-time open tracking", "Click & conversion tracking", "Bounce & unsubscribe management"]
                    ).map((bullet) => (
                      <div key={bullet} className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400">
                        <div
                          className="h-4 w-4 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: `${step.accentColor}20` }}
                        >
                          <div className="h-1.5 w-1.5 rounded-full" style={{ background: step.accentColor }} />
                        </div>
                        {bullet}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual side */}
                <div className="flex-1 max-w-[420px]">
                  {step.visual}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

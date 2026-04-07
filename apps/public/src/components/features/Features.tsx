"use client";

import { useReducedMotion, motion } from "framer-motion";
import {
  MousePointerClick,
  Send,
  Monitor,
  BarChart3,
  Layers,
  Workflow,
  Zap,
  Shield,
} from "lucide-react";

import {
  getMotionVariant,
  fadeUp,
  staggerContainer,
  bentoCard,
} from "@/lib/animation-variants";
import { SiteConfig } from '@/config';

// ─── Feature data ──────────────────────────────────────────────────────────────

const FEATURES = [
  {
    id: "drag-drop",
    label: "Editor",
    title: "Drag & Drop Editor",
    description:
      "Build emails visually with an intuitive canvas. Drag blocks from the palette, reorder with ease, and see changes instantly — no coding required.",
    icon: MousePointerClick,
    gridArea: "core",
    accent: "#6366F1",
    visual: (
      <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-dark-surface">
        {/* Mini editor toolbar */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-3 py-2 bg-white dark:bg-dark-surface">
          {["T", "⬜", "🖼", "—"].map((icon) => (
            <div key={icon} className="flex h-6 w-6 items-center justify-center rounded text-[10px] text-slate-500 bg-slate-100 dark:bg-dark-surface-elevated">
              {icon}
            </div>
          ))}
          <div className="ml-auto flex gap-1">
            <div className="h-4 w-4 rounded bg-slate-100 dark:bg-dark-surface-elevated" />
            <div className="h-4 w-4 rounded bg-indigo-500" />
          </div>
        </div>
        {/* Canvas */}
        <div className="p-3 space-y-2">
          <div className="rounded bg-indigo-500 p-3 text-center">
            <div className="h-2 w-20 mx-auto rounded bg-white/50 mb-1" />
            <div className="h-1.5 w-14 mx-auto rounded bg-white/30" />
          </div>
          <div className="space-y-1 px-1">
            <div className="h-2 w-full rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-2 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-2 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
          <div className="flex justify-center pt-1">
            <div className="rounded bg-indigo-100 dark:bg-indigo-500/20 px-4 py-1.5">
              <div className="h-2 w-12 rounded bg-indigo-400 dark:bg-indigo-500" />
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "multi-provider",
    label: "Sending",
    title: "Multi-Provider Sending",
    description:
      "Send through Resend, SendGrid, Amazon SES, Mailgun, or SMTP. Switch providers anytime — your templates stay the same.",
    icon: Send,
    gridArea: "analytics",
    accent: "#06B6D4",
    visual: (
      <div className="mt-4 space-y-2">
        {[
          { name: "Resend", color: "#000000", active: true },
          { name: "SendGrid", color: "#1A82E2", active: false },
          { name: "AWS SES", color: "#FF9900", active: false },
          { name: "Mailgun", color: "#E0134C", active: false },
        ].map(({ name, color, active }) => (
          <div
            key={name}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              active
                ? "bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-900 text-indigo-700 dark:text-indigo-300"
                : "bg-slate-50 dark:bg-dark-surface-elevated border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className="h-2 w-2 rounded-full shrink-0" style={{ background: color }} />
            {name}
            {active && (
              <span className="ml-auto rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                ACTIVE
              </span>
            )}
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "live-preview",
    label: "Preview",
    title: "Live Preview",
    description:
      "Toggle between desktop and mobile views in real-time. What you see is exactly what recipients get in their inbox.",
    icon: Monitor,
    gridArea: "geo",
    accent: "#8B5CF6",
    visual: (
      <div className="mt-4 flex items-end gap-3">
        {/* Desktop frame */}
        <div className="flex-1 rounded-lg border-2 border-slate-300 dark:border-slate-700 p-1.5 bg-slate-50 dark:bg-dark-surface-elevated">
          <div className="h-1 w-full rounded bg-slate-200 dark:bg-slate-700 mb-1" />
          <div className="space-y-0.5">
            <div className="h-1 w-full rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-1 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-1 w-1/2 rounded bg-indigo-200 dark:bg-indigo-800" />
          </div>
          <div className="mt-1.5 h-1.5 w-8 mx-auto rounded bg-indigo-300 dark:bg-indigo-600" />
        </div>
        {/* Mobile frame */}
        <div className="w-[50px] rounded-lg border-2 border-indigo-400 dark:border-indigo-600 p-1 bg-indigo-50 dark:bg-indigo-500/10 shadow-lg shadow-indigo-500/20">
          <div className="h-0.5 w-3 mx-auto rounded bg-indigo-300 dark:bg-indigo-600 mb-1" />
          <div className="space-y-0.5">
            <div className="h-0.5 w-full rounded bg-indigo-200 dark:bg-indigo-700" />
            <div className="h-0.5 w-4/5 rounded bg-indigo-200 dark:bg-indigo-700" />
            <div className="h-0.5 w-3/5 rounded bg-indigo-200 dark:bg-indigo-700" />
          </div>
          <div className="mt-1 h-1 w-5 mx-auto rounded bg-indigo-400 dark:bg-indigo-500" />
        </div>
        <div className="text-[10px] text-indigo-500 font-medium">Active</div>
      </div>
    ),
  },
  {
    id: "tracking",
    label: "Analytics",
    title: "Open & Click Tracking",
    description:
      "Automatic tracking for every email. See opens, clicks, bounce rates, and unsubscribes — all in real-time from your dashboard.",
    icon: BarChart3,
    gridArea: "api",
    accent: "#10B981",
    visual: (
      <div className="mt-4">
        {/* Mini bar chart */}
        <div className="flex items-end gap-1.5 h-14 mb-2">
          {[45, 62, 38, 78, 55, 88, 72, 95, 63, 80].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-sm"
              style={{
                height: `${h}%`,
                background: i === 9
                  ? "linear-gradient(180deg, #6366F1, #06B6D4)"
                  : i >= 7
                    ? "rgba(99,102,241,0.5)"
                    : "rgba(99,102,241,0.2)",
              }}
            />
          ))}
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">↑ 23.4% open rate</span>
          <span className="text-slate-400 dark:text-slate-600">Last 7 days</span>
        </div>
      </div>
    ),
  },
  {
    id: "block-types",
    label: "Blocks",
    title: "13+ Block Types",
    description:
      "Text, headings, buttons, images, dividers, sections, columns — everything you need for professional, cross-client emails.",
    icon: Layers,
    gridArea: "device",
    accent: "#F59E0B",
    visual: (
      <div className="mt-4 grid grid-cols-4 gap-1.5">
        {[
          { label: "Text", bg: "bg-slate-200 dark:bg-slate-700" },
          { label: "Btn", bg: "bg-indigo-200 dark:bg-indigo-900" },
          { label: "Img", bg: "bg-purple-200 dark:bg-purple-900" },
          { label: "Row", bg: "bg-cyan-200 dark:bg-cyan-900" },
          { label: "Col", bg: "bg-amber-200 dark:bg-amber-900" },
          { label: "Div", bg: "bg-slate-200 dark:bg-slate-700" },
          { label: "Sec", bg: "bg-emerald-200 dark:bg-emerald-900" },
          { label: "+6", bg: "bg-gradient-to-br from-indigo-200 to-cyan-200 dark:from-indigo-900 dark:to-cyan-900" },
        ].map(({ label, bg }) => (
          <div key={label} className={`rounded-lg ${bg} p-2 text-center`}>
            <span className="text-[9px] font-bold text-slate-600 dark:text-slate-400">{label}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "automation",
    label: "Automation",
    title: "Campaign Workflows",
    description:
      "Build multi-step automation workflows visually. Welcome sequences, drip campaigns, follow-ups — automate your entire email strategy.",
    icon: Workflow,
    gridArea: "ab",
    accent: "#EC4899",
    visual: (
      <div className="mt-4 relative">
        {/* Flow diagram */}
        <div className="flex items-center gap-2">
          {[
            { label: "Sign up", color: "bg-indigo-500" },
            { label: "Welcome", color: "bg-purple-500" },
            { label: "Day 3", color: "bg-cyan-500" },
            { label: "Day 7", color: "bg-emerald-500" },
          ].map(({ label, color }, i) => (
            <div key={label} className="flex items-center gap-2">
              {i > 0 && (
                <div className="flex-shrink-0 flex items-center">
                  <div className="h-px w-4 bg-slate-300 dark:bg-slate-700" />
                  <div className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                </div>
              )}
              <div className={`rounded-lg ${color} px-2 py-1.5 flex-shrink-0`}>
                <span className="text-[9px] font-semibold text-white whitespace-nowrap">{label}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-600">
          <span>4-step sequence</span>
          <span className="text-emerald-500">Active · 234 enrolled</span>
        </div>
      </div>
    ),
  },
  {
    id: "api",
    label: "API",
    title: "REST API & Webhooks",
    description:
      "Full programmatic control. Send emails via REST API, receive delivery webhooks, manage templates — all with a type-safe SDK.",
    icon: Zap,
    gridArea: "core2",
    accent: "#6366F1",
    visual: (
      <div className="mt-4 rounded-lg bg-slate-900 dark:bg-black p-3 font-mono text-[10px] leading-relaxed overflow-hidden">
        <span className="text-slate-500">// One API call to send</span>
        <br />
        <span className="text-purple-400">await</span>{" "}
        <span className="text-cyan-400">{SiteConfig.tag}</span>
        <span className="text-slate-400">.</span>
        <span className="text-yellow-400">send</span>
        <span className="text-slate-400">{"({"}</span>
        <br />
        <span className="text-slate-400 ml-3">template: </span>
        <span className="text-emerald-400">"welcome"</span>
        <span className="text-slate-400">,</span>
        <br />
        <span className="text-slate-400 ml-3">to: </span>
        <span className="text-emerald-400">"user@example.com"</span>
        <br />
        <span className="text-slate-400">{"});"}</span>
      </div>
    ),
  },
  {
    id: "security",
    label: "Security",
    title: "Enterprise-Grade Security",
    description:
      "End-to-end encryption, SPF/DKIM/DMARC setup, role-based access, and audit logs. Built for teams that care about deliverability.",
    icon: Shield,
    gridArea: "ab2",
    accent: "#10B981",
    visual: (
      <div className="mt-4 space-y-2">
        {[
          { label: "SPF Record", status: "Verified", ok: true },
          { label: "DKIM Signing", status: "Active", ok: true },
          { label: "DMARC Policy", status: "Enforced", ok: true },
          { label: "Deliverability", status: "98.7%", ok: true },
        ].map(({ label, status, ok }) => (
          <div key={label} className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
            <span className={`text-[10px] font-semibold ${ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
              {ok ? "✓ " : "✗ "}{status}
            </span>
          </div>
        ))}
      </div>
    ),
  },
];

// ─── Bento card ───────────────────────────────────────────────────────────────

function BentoCard({
  feature,
  shouldReduce,
  large = false,
}: {
  feature: typeof FEATURES[0];
  shouldReduce: boolean | null;
  large?: boolean;
}) {
  const Icon = feature.icon;
  const cardVariant = getMotionVariant(shouldReduce, bentoCard);

  return (
    <motion.article
      variants={cardVariant}
      className="mk-card group flex flex-col p-6 relative overflow-hidden"
      style={{ "--grid-area": feature.gridArea } as React.CSSProperties}
      aria-label={feature.title}
    >
      {/* Subtle gradient wash on hover */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background: `radial-gradient(ellipse at 0% 0%, ${feature.accent}08 0%, transparent 60%)`,
        }}
        aria-hidden="true"
      />

      {/* Icon + label row */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
          style={{ background: `${feature.accent}15` }}
          aria-hidden="true"
        >
          <Icon size={18} style={{ color: feature.accent }} strokeWidth={1.5} />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: feature.accent }}>
          {feature.label}
        </span>
      </div>

      {/* Title */}
      <h3 className="font-bold leading-snug text-lg md:text-xl text-slate-900 dark:text-slate-50">
        {feature.title}
      </h3>

      {/* Description */}
      <p className="mt-2 leading-relaxed text-sm text-slate-500 dark:text-slate-400">
        {feature.description}
      </p>

      {/* Visual */}
      {feature.visual && (
        <div className="mt-auto">{feature.visual}</div>
      )}
    </motion.article>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export const Features = () => {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);
  const containerVariant = getMotionVariant(shouldReduce, staggerContainer);

  return (
    <section
      id="features"
      className="w-full py-24 md:py-36 px-5 md:px-12 bg-white dark:bg-dark-surface"
      aria-labelledby="features-heading"
    >
      <div className="mx-auto w-full max-w-[1280px]">

        {/* Section header */}
        <motion.div
          variants={headlineVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mb-16 text-center"
        >
          <span className="mk-eyebrow mb-3 block">Features</span>
          <h2
            id="features-heading"
            className="font-bold leading-tight text-3xl md:text-5xl text-slate-900 dark:text-slate-50"
          >
            Everything you need to{" "}
            <span className="mk-gradient-text">ship great emails.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[600px] leading-relaxed text-lg text-slate-500 dark:text-slate-400">
            A complete email platform — from visual design to multi-provider sending to real-time analytics. No duct tape required.
          </p>
        </motion.div>

        {/* Feature grid */}
        <style>{`
          .mk-features-grid {
            display: grid;
            gap: 1rem;
            grid-template-columns: 1fr;
          }

          @media (min-width: 768px) {
            .mk-features-grid {
              grid-template-columns: repeat(3, 1fr);
              grid-template-rows: auto;
            }
            .mk-features-grid > [data-area="core"]     { grid-column: span 2; }
            .mk-features-grid > [data-area="analytics"]{ grid-column: span 1; }
            .mk-features-grid > [data-area="geo"]      { grid-column: span 1; }
            .mk-features-grid > [data-area="device"]   { grid-column: span 1; }
            .mk-features-grid > [data-area="api"]      { grid-column: span 1; }
            .mk-features-grid > [data-area="ab"]       { grid-column: span 2; }
            .mk-features-grid > [data-area="core2"]    { grid-column: span 2; }
            .mk-features-grid > [data-area="ab2"]      { grid-column: span 1; }
          }
        `}</style>

        <motion.div
          variants={containerVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="mk-features-grid"
        >
          {FEATURES.map((feature) => (
            <div key={feature.id} data-area={feature.gridArea}>
              <BentoCard feature={feature} shouldReduce={shouldReduce} />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

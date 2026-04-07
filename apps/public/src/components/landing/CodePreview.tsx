"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Copy, Zap, Shield, Globe } from "lucide-react";

import { CODE_PREVIEW } from "@/data/landing";
import { getMotionVariant, fadeUp } from "@/lib/animation-variants";
import { SiteConfig } from "@/config";

function syntaxHighlight(code: string) {
  return code.split("\n").map((line, i) => {
    if (line.trimStart().startsWith("//") || line.trimStart().startsWith("#")) {
      return (
        <span key={i} className="text-slate-500 dark:text-slate-600">
          {line}
        </span>
      );
    }

    const highlighted = line
      .replace(/\b(const|await|fetch|method|true|false|null|POST)\b/g, "<k>$1</k>")
      .replace(/("(?:[^"\\]|\\.)*")/g, "<s>$1</s>")
      .replace(/\b(Authorization|Content-Type|from|to|subject|template|variables|tracking|opens|clicks|body|headers)\b/g, "<p>$1</p>");

    const parts = highlighted.split(/(<k>.*?<\/k>|<s>.*?<\/s>|<p>.*?<\/p>)/g);

    return (
      <span key={i}>
        {parts.map((part, j) => {
          if (part.startsWith("<k>"))
            return <span key={j} style={{ color: "#C084FC" }}>{part.replace(/<\/?k>/g, "")}</span>;
          if (part.startsWith("<s>"))
            return <span key={j} style={{ color: "#10B981" }}>{part.replace(/<\/?s>/g, "")}</span>;
          if (part.startsWith("<p>"))
            return <span key={j} style={{ color: "#38BDF8" }}>{part.replace(/<\/?p>/g, "")}</span>;
          return <span key={j} className="text-slate-400 dark:text-slate-500">{part}</span>;
        })}
      </span>
    );
  });
}

const CALLOUTS = [
  {
    icon: Zap,
    title: "One API call",
    description: "Send emails programmatically with a single fetch. Full TypeScript SDK included.",
    color: "#6366F1",
  },
  {
    icon: Shield,
    title: "Type-safe SDK",
    description: "Our SDK is fully typed. Catch mistakes at compile time, not in production.",
    color: "#10B981",
  },
  {
    icon: Globe,
    title: "Any provider",
    description: "Works with Resend, SendGrid, AWS SES, Mailgun, and any SMTP provider.",
    color: "#06B6D4",
  },
];

export function CodePreview() {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);
  const [copied, setCopied] = useState(false);

  const lines = syntaxHighlight(CODE_PREVIEW);

  const handleCopy = () => {
    navigator.clipboard.writeText(CODE_PREVIEW).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      id="code-preview"
      className="w-full py-24 md:py-36 px-5 md:px-12 bg-white dark:bg-dark-surface"
      aria-labelledby="code-heading"
    >
      <div className="mx-auto w-full max-w-[1280px]">
        {/* Header */}
        <motion.div
          variants={headlineVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mb-14 text-center"
        >
          <span className="mk-eyebrow mb-3 block">For Developers</span>
          <h2
            id="code-heading"
            className="font-bold leading-tight text-3xl md:text-5xl text-slate-900 dark:text-slate-50"
          >
            Integrate with{" "}
            <span className="mk-gradient-text">one API call.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] leading-relaxed text-lg text-slate-500 dark:text-slate-400">
            Send templated emails, track delivery, and manage contacts programmatically
            with our REST API and type-safe SDK.
          </p>
        </motion.div>

        {/* Split layout */}
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:gap-16">

          {/* Left: callouts */}
          <motion.div
            variants={headlineVariant}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="flex flex-col gap-6 lg:w-[360px] lg:shrink-0"
          >
            {CALLOUTS.map(({ icon: Icon, title, description, color }) => (
              <div key={title} className="flex items-start gap-4">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: `${color}15` }}
                >
                  <Icon size={18} style={{ color }} strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-50">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>
                </div>
              </div>
            ))}

            {/* Provider logos */}
            <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-secondary p-4">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-600">
                Supported providers
              </p>
              <div className="flex flex-wrap gap-2">
                {["Resend", "SendGrid", "AWS SES", "Mailgun", "SMTP"].map((name) => (
                  <span
                    key={name}
                    className="rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-surface px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right: code block */}
          <motion.div
            variants={headlineVariant}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="flex-1"
          >
            <div
              className="overflow-hidden rounded-2xl border"
              style={{
                borderColor: "rgba(99, 102, 241, 0.2)",
                background: "#0D1117",
                boxShadow: "0 24px 60px rgba(0,0,0,0.2), 0 0 0 1px rgba(99,102,241,0.1)",
              }}
            >
              {/* Terminal header */}
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full" style={{ background: "#EF4444" }} />
                  <div className="h-3 w-3 rounded-full" style={{ background: "#F59E0B" }} />
                  <div className="h-3 w-3 rounded-full" style={{ background: "#10B981" }} />
                </div>
                <span className="ml-2 font-mono text-xs text-slate-500">send-email.ts</span>
                <button
                  onClick={handleCopy}
                  className="ml-auto flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-300"
                  aria-label="Copy code"
                >
                  {copied ? (
                    <>
                      <Check size={11} className="text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={11} />
                      Copy
                    </>
                  )}
                </button>
              </div>

              {/* Line numbers + code */}
              <pre className="overflow-x-auto p-5 font-mono text-sm leading-[1.8] flex gap-4">
                {/* Line numbers */}
                <div className="shrink-0 select-none text-right text-slate-700" aria-hidden="true">
                  {CODE_PREVIEW.split("\n").map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                {/* Code */}
                <code className="flex-1">
                  {lines.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </code>
              </pre>

              {/* Footer */}
              <div className="border-t border-white/[0.06] px-4 py-2.5 flex items-center justify-between">
                <span className="text-[11px] text-slate-600">{SiteConfig.name} REST API v1</span>
                <span className="text-[11px] text-emerald-500">✓ Type-safe SDK available</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

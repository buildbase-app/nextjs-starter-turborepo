"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, X, Minus } from "lucide-react";

import { COMPARISON_FEATURES, COMPARISON_HEADERS, type ComparisonFeature } from "@/data/landing";
import { getMotionVariant, fadeUp } from "@/lib/animation-variants";
import { SiteConfig } from "@/config";

function CellValue({ value, highlight }: { value: boolean | string; highlight?: boolean }) {
  if (value === true) {
    return (
      <span
        className="inline-flex h-7 w-7 items-center justify-center rounded-full"
        style={{ background: highlight ? "rgba(99,102,241,0.15)" : "rgba(16,185,129,0.12)" }}
      >
        <Check size={14} className={highlight ? "text-indigo-500" : "text-emerald-500"} />
      </span>
    );
  }
  if (value === false) {
    return (
      <span
        className="inline-flex h-7 w-7 items-center justify-center rounded-full"
        style={{ background: "rgba(239,68,68,0.08)" }}
      >
        <X size={13} className="text-red-400" />
      </span>
    );
  }
  if (value === "—" || value === "-") {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center">
        <Minus size={14} className="text-slate-300 dark:text-slate-700" />
      </span>
    );
  }
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
      style={{
        background: highlight ? "rgba(99,102,241,0.1)" : "rgba(245,158,11,0.1)",
        color: highlight ? "#6366F1" : "#F59E0B",
      }}
    >
      {value}
    </span>
  );
}

export function ComparisonTable() {
  const shouldReduce = useReducedMotion();
  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);

  return (
    <section
      id="comparison"
      className="w-full py-24 md:py-36 px-5 md:px-12 bg-slate-50 dark:bg-dark-surface-secondary"
      aria-labelledby="compare-heading"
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
          <span className="mk-eyebrow mb-3 block">Comparison</span>
          <h2
            id="compare-heading"
            className="font-bold leading-tight text-3xl md:text-5xl text-slate-900 dark:text-slate-50"
          >
            How we{" "}
            <span className="mk-gradient-text">stack up.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[500px] leading-relaxed text-lg text-slate-500 dark:text-slate-400">
            {SiteConfig.name} is built for developers and marketers who want more control without paying per-email.
          </p>
        </motion.div>

        {/* Table */}
        <motion.div
          variants={headlineVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="relative mx-auto max-w-[960px]"
        >
          {/* Mobile scroll hint */}
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 z-10 w-8 bg-gradient-to-l from-slate-50 dark:from-dark-surface-secondary to-transparent md:hidden" aria-hidden="true" />

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <table className="w-full min-w-[600px] border-collapse bg-white dark:bg-dark-surface" role="table">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-600 w-[220px]">
                    Feature
                  </th>
                  {COMPARISON_HEADERS.map((h) => (
                    <th
                      key={h.key}
                      className={`px-4 py-4 text-center text-sm font-bold ${
                        h.highlight
                          ? "text-indigo-500"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {h.highlight ? (
                        <span className="inline-flex flex-col items-center gap-1">
                          {h.label}
                          <span className="rounded-full bg-indigo-500 px-2 py-0.5 text-[9px] font-bold text-white tracking-wider">
                            US
                          </span>
                        </span>
                      ) : (
                        h.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARISON_FEATURES.map((row: ComparisonFeature, i) => (
                  <tr
                    key={row.feature}
                    className="border-b border-slate-100 dark:border-slate-800/60 last:border-b-0"
                  >
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                      {row.feature}
                    </td>
                    {COMPARISON_HEADERS.map((h) => (
                      <td
                        key={h.key}
                        className="px-4 py-3.5 text-center"
                        style={{
                          background: h.highlight
                            ? i % 2 === 0
                              ? "rgba(99,102,241,0.03)"
                              : undefined
                            : undefined,
                        }}
                      >
                        <CellValue
                          value={row[h.key as keyof ComparisonFeature] as boolean | string}
                          highlight={h.highlight}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bottom badge */}
          <p className="mt-4 text-center text-xs text-slate-400 dark:text-slate-600">
            * Comparison based on publicly available information. Prices and features may change.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

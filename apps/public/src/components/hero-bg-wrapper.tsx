import React from "react";

import { cn } from "@cms/ui/lib/utils";

/**
 * HeroBgWrapper — page hero header used across doc/blog explorer pages.
 * Renders a visually rich section header with radial gradient + grid pattern.
 */
const HeroBgWrapper = ({
  children,
  classNames,
}: {
  children: React.ReactNode;
  classNames?: string;
}) => {
  return (
    <div
      className={cn(
        "relative h-auto rounded-2xl flex flex-col justify-center items-center py-12 md:py-16 px-4 lg:px-8 overflow-hidden",
        "bg-slate-50 dark:bg-dark-surface-secondary text-slate-900 dark:text-slate-50",
        classNames,
      )}
    >
      {/* Radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.12) 0%, rgba(6,182,212,0.06) 50%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      {/* Dot grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(99,102,241,0.15) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage:
            "radial-gradient(ellipse at 50% 50%, black 30%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at 50% 50%, black 30%, transparent 80%)",
        }}
        aria-hidden="true"
      />

      {/* Bottom fade */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-12"
        style={{
          background:
            "linear-gradient(to bottom, transparent, rgb(248 250 252))",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-12 dark:block hidden"
        style={{
          background:
            "linear-gradient(to bottom, transparent, rgb(17 17 24))",
        }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 w-full flex flex-col items-center">
        {children}
      </div>
    </div>
  );
};

export default HeroBgWrapper;

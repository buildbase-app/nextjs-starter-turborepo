"use client";

import React from "react";
import { Button } from "@cms/ui/button";
import { cn } from "@cms/ui/lib/utils";
import { AppIcon } from "./AppIcon";
import { SiteConfig as SharedConfig } from "@cms/utils/config";
import { Zap, Shield, BarChart3 } from "lucide-react";

interface NotLoggedInProps {
  title?: string;
  description?: string;
  buttonText?: string;
  onLoginClick?: () => void;
  className?: string;
  appName?: string;
}

const features = [
  { icon: Zap, label: "Drag-and-drop email builder" },
  { icon: BarChart3, label: "Campaign analytics & tracking" },
  { icon: Shield, label: "Enterprise-grade security" },
];

export const NotLoggedIn = ({
  title = SharedConfig.login.title,
  description = SharedConfig.login.description,
  buttonText = SharedConfig.login.buttonText,
  onLoginClick,
  className,
}: NotLoggedInProps) => {
  const handleLoginClick = () => onLoginClick?.();
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleLoginClick();
    }
  };

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-8 shadow-2xl backdrop-blur-sm md:p-12 dark:border-slate-800/80 dark:bg-slate-950/90",
        "before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl before:bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.06)_0%,transparent_70%)]",
        className
      )}
    >
      {/* Top gradient line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />

      {/* App icon */}
      <div className="mb-8 flex items-center justify-center">
        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-indigo-500/20 blur-xl" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-200/50 bg-gradient-to-br from-indigo-500 to-cyan-500 shadow-lg dark:border-indigo-700/50">
            <AppIcon size="xs" className="brightness-0 invert" />
          </div>
        </div>
      </div>

      {/* Badge */}
      <div className="mb-6 flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:border-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-400">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          EmailBuilder Studio
        </span>
      </div>

      {/* Title */}
      <h1 className="mb-3 text-center text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-slate-50">
        {title.includes("EmailBuilder") || title.includes("Buildbase") ? (
          <>
            Welcome back to{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #4F46E5, #0891B2)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              EmailBuilder Studio
            </span>
          </>
        ) : (
          title
        )}
      </h1>

      {/* Description */}
      <p className="mb-8 text-center text-base leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>

      {/* Feature bullets */}
      <div className="mb-8 flex flex-wrap justify-center gap-x-6 gap-y-2">
        {features.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Icon className="h-3.5 w-3.5 text-indigo-500" />
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* CTA Button */}
      <div className="flex justify-center">
        <Button
          onClick={handleLoginClick}
          onKeyDown={handleKeyDown}
          variant="default"
          size="lg"
          className="relative overflow-hidden bg-indigo-600 px-10 py-6 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all duration-200 hover:bg-indigo-500 hover:shadow-xl hover:shadow-indigo-500/40 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:shadow-indigo-500/20"
          tabIndex={0}
          aria-label={buttonText}
        >
          <span className="relative z-10">{buttonText}</span>
        </Button>
      </div>

      {/* Bottom divider line */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />
    </div>
  );
};

export default NotLoggedIn;

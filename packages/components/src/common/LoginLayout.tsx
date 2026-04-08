"use client";

import React from "react";
import { AppIcon } from "./AppIcon";
import { Zap, BarChart3, Shield, Mail, Users, Layers } from "lucide-react";
import { Button } from "@cms/ui/button";
import { cn } from "@cms/ui/lib/utils";

interface LoginLayoutProps {
  onLoginClick: () => void;
  buttonText?: string;
  /** Changes the right-panel theme and copy for admin vs user */
  variant?: "user" | "admin";
}

const userFeatures = [
  { icon: Layers, label: "Drag-and-drop email builder" },
  { icon: BarChart3, label: "Campaign analytics & tracking" },
  { icon: Users, label: "Contact list management" },
  { icon: Mail, label: "Multi-provider email delivery" },
];

const adminFeatures = [
  { icon: Shield, label: "Platform-wide security controls" },
  { icon: Users, label: "User & workspace management" },
  { icon: BarChart3, label: "Global email analytics" },
  { icon: Mail, label: "Email infrastructure oversight" },
];

/** Floating stat card shown on the right panel */
function FloatCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "absolute rounded-xl border border-white/20 bg-white/10 px-4 py-3 shadow-xl backdrop-blur-md",
        className
      )}
    >
      {children}
    </div>
  );
}

/** SVG-based email template mockup drawn in code */
function EmailMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      {/* Browser chrome */}
      <div className="overflow-hidden rounded-2xl border border-white/20 bg-white/10 shadow-2xl backdrop-blur-sm">
        {/* Title bar */}
        <div className="flex items-center gap-1.5 border-b border-white/10 bg-white/5 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <div className="mx-auto h-2 w-28 rounded-full bg-white/20" />
        </div>
        {/* Email preview */}
        <div className="bg-white/95 p-5">
          {/* Header */}
          <div className="mb-4 flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 py-5">
            <div className="space-y-1.5 text-center">
              <div className="mx-auto h-2 w-20 rounded-full bg-white/80" />
              <div className="mx-auto h-1.5 w-14 rounded-full bg-white/50" />
            </div>
          </div>
          {/* Body lines */}
          <div className="space-y-2 px-2">
            <div className="h-1.5 w-full rounded-full bg-slate-200" />
            <div className="h-1.5 w-4/5 rounded-full bg-slate-200" />
            <div className="h-1.5 w-3/5 rounded-full bg-slate-200" />
          </div>
          {/* CTA button */}
          <div className="mt-4 flex justify-center">
            <div className="h-7 w-24 rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500" />
          </div>
          {/* Footer */}
          <div className="mt-4 space-y-1.5 px-2">
            <div className="h-1 w-2/3 rounded-full bg-slate-100" />
            <div className="h-1 w-1/2 rounded-full bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginLayout({ onLoginClick, buttonText = "Continue to Login", variant = "user" }: LoginLayoutProps) {
  const features = variant === "admin" ? adminFeatures : userFeatures;
  const tagline =
    variant === "admin" ? "Full control over your email platform" : "Build, send and track beautiful emails";
  const headline =
    variant === "admin" ? (
      <>
        Admin <span className="mk-gradient-text">Console</span>
      </>
    ) : (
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
          EmailBuilder
        </span>
      </>
    );

  return (
    <div className="flex min-h-screen">
      {/* ── LEFT COLUMN — white, clean ── */}
      <div className="relative flex w-full flex-col justify-center px-8 py-12 md:w-1/2 md:px-16 lg:px-20">
        {/* Subtle top-left glow */}
        <div
          className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #6366F1, transparent)" }}
        />

        {/* Brand */}
        <div className="mb-12 flex items-center gap-2.5">
          <div className="overflow-hidden rounded-xl shadow-md shadow-indigo-500/30">
            <AppIcon size="sm" />
          </div>
          <span className="text-base font-bold text-slate-900 dark:text-slate-50">
            EmailBuilder <span className="font-normal text-slate-400">Studio</span>
          </span>
        </div>

        {/* Headline */}
        <div className="mb-2">
          <span className="mb-3 inline-block rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:border-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-400">
            {variant === "admin" ? "Admin Access" : "Email Platform"}
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl dark:text-slate-50">
            {headline}
          </h1>
          <p className="mt-3 text-base text-slate-500 dark:text-slate-400">{tagline}</p>
        </div>

        {/* Feature list */}
        <ul className="mb-10 mt-8 space-y-3">
          {features.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 dark:bg-indigo-500/10">
                <Icon className="h-3.5 w-3.5 text-indigo-500" />
              </span>
              {label}
            </li>
          ))}
        </ul>

        {/* CTA */}
        <div className="space-y-3">
          <Button
            onClick={onLoginClick}
            size="lg"
            className="w-full bg-indigo-600 py-6 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all duration-200 hover:bg-indigo-500 hover:shadow-xl hover:shadow-indigo-500/40 focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {buttonText}
          </Button>
          <p className="text-center text-xs text-slate-400 dark:text-slate-600">
            {variant === "admin"
              ? "Admin access only. All activity is logged."
              : "By continuing, you agree to our Terms & Privacy Policy."}
          </p>
        </div>

        {/* Bottom divider */}
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-indigo-200/60 to-transparent md:hidden dark:via-indigo-800/60" />
      </div>

      {/* ── RIGHT COLUMN — gradient + pattern ── */}
      <div className="relative hidden overflow-hidden md:flex md:w-1/2 md:flex-col md:items-center md:justify-center">
        {/* Base gradient — indigo → violet → cyan */}
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 40%, #0891B2 100%)",
          }}
        />

        {/* Animated grid overlay */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        {/* Radial vignette to soften edges */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.25) 100%)",
          }}
        />

        {/* Decorative blobs */}
        <div
          className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full opacity-30 blur-3xl"
          style={{ background: "rgba(99,102,241,0.8)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-16 -right-16 h-72 w-72 rounded-full opacity-30 blur-3xl"
          style={{ background: "rgba(6,182,212,0.8)" }}
        />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-2xl"
          style={{ background: "rgba(167,139,250,0.9)" }}
        />

        {/* Central content */}
        <div className="relative z-10 flex w-full flex-col items-center px-10">
          {/* Email mockup */}
          <EmailMockup />

          {/* Floating stat cards */}
          <FloatCard className="-left-4 top-16 md:-left-2 lg:-left-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/20">
                <BarChart3 className="h-4 w-4 text-emerald-300" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-white/60">Open rate</p>
                <p className="text-sm font-bold text-white">42.8%</p>
              </div>
            </div>
          </FloatCard>

          <FloatCard className="-right-4 top-24 md:-right-2 lg:-right-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400/20">
                <Mail className="h-4 w-4 text-cyan-300" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-white/60">Delivered</p>
                <p className="text-sm font-bold text-white">98.3%</p>
              </div>
            </div>
          </FloatCard>

          <FloatCard className="-left-4 bottom-28 md:-left-2 lg:-left-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-400/20">
                <Users className="h-4 w-4 text-violet-300" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-white/60">Subscribers</p>
                <p className="text-sm font-bold text-white">12,430</p>
              </div>
            </div>
          </FloatCard>

          <FloatCard className="-right-4 bottom-20 md:-right-2 lg:-right-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-400/20">
                <Zap className="h-4 w-4 text-indigo-300" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-white/60">Campaigns</p>
                <p className="text-sm font-bold text-white">24 active</p>
              </div>
            </div>
          </FloatCard>

          {/* Bottom tagline */}
          <div className="mt-10 text-center">
            <p className="text-sm font-semibold text-white/90">Trusted by 2,000+ marketing teams</p>
            <p className="mt-1 text-xs text-white/50">Send beautiful emails without writing a single line of code</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginLayout;

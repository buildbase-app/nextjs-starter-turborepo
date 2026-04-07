"use client";

import { useReducedMotion, motion } from "framer-motion";
import { ArrowRight, Play, Sparkles, Check } from "lucide-react";
import { TbStarFilled } from "react-icons/tb";

import { AvatarCircles } from "@cms/magicui/components/avatar-circles";
import { AnimatedGridPattern } from "@cms/magicui/components/animated-grid-pattern";
import { BorderBeam } from "@cms/magicui/components/border-beam";
import { AnimatedShinyText } from "@cms/magicui/components/animated-shiny-text";

import { SiteConfig } from "@/config";
import { isProductLaunched } from "@/lib/utils/launch-status";
import { useGetStarted } from "@/hooks/use-get-started";
import {
  getMotionVariant,
  heroEyebrow,
  heroHeadline,
  heroCta,
  heroSocialProof,
  heroVisual,
} from "@/lib/animation-variants";

// ─── Types ────────────────────────────────────────────────────────────────────

type HeroProps = {
  showBookDemo?: boolean;
  showCta?: boolean;
  showUsers?: boolean;
};

// ─── Static data ──────────────────────────────────────────────────────────────

const AVATAR_URLS = [
  {
    name: "Dharmendra Jagodana",
    imageUrl: "/users/dharmendra-jagodana.jpeg",
    profileUrl: "https://www.linkedin.com/in/dharmendra-jagodana-156246124/",
  },
  {
    name: "Dharmik Jagodana",
    imageUrl: "/users/dharmik-jagodana.jpeg",
    profileUrl: "https://www.linkedin.com/in/dharmikjagodana/",
  },
  {
    name: "Karupali Patel",
    imageUrl: "/users/krupali-patel.jpeg",
    profileUrl: "https://www.linkedin.com/in/krupali-patel-920961218/",
  },
];

const TRUST_ITEMS = [
  "Drag & drop editor",
  "Multi-provider sending",
  "Real-time analytics",
  "Free tier available",
];

// ─── Background ───────────────────────────────────────────────────────────────

function HeroBackground({ shouldReduce }: { shouldReduce: boolean | null }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Base fill */}
      <div className="absolute inset-0 bg-white dark:bg-dark-surface" />

      {/* Animated grid */}
      {!shouldReduce && (
        <AnimatedGridPattern
          numSquares={40}
          maxOpacity={0.06}
          duration={3}
          className="[mask-image:radial-gradient(600px_circle_at_center,white,transparent)] dark:[mask-image:radial-gradient(600px_circle_at_center,white,transparent)] stroke-slate-200 dark:stroke-slate-800 fill-indigo-500/5"
        />
      )}

      {/* Top center radial glow — indigo */}
      <div
        className="absolute left-1/2 top-0 h-[500px] w-[700px] -translate-x-1/2 -translate-y-1/2"
        style={{
          background: "radial-gradient(ellipse, rgba(99,102,241,0.18) 0%, rgba(6,182,212,0.08) 45%, transparent 70%)",
        }}
      />

      {/* Bottom-right cyan accent */}
      <div
        className="absolute bottom-0 right-0 h-[400px] w-[500px]"
        style={{
          background: "radial-gradient(ellipse at 80% 100%, rgba(6,182,212,0.12) 0%, transparent 60%)",
        }}
      />

      {/* Grain overlay */}
      <div className="mk-grain absolute inset-0 opacity-50" />
    </div>
  );
}

// ─── Editor Mockup ────────────────────────────────────────────────────────────

function EditorMockup() {
  return (
    <div className="w-full overflow-hidden rounded-[20px] bg-slate-50 dark:bg-dark-surface-secondary border border-slate-200 dark:border-slate-800" style={{ boxShadow: "0 32px 80px rgba(0,0,0,0.12), 0 4px 24px rgba(99,102,241,0.15)" }}>
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-surface px-4 py-3">
        <div className="h-3 w-3 rounded-full bg-red-400" />
        <div className="h-3 w-3 rounded-full bg-amber-400" />
        <div className="h-3 w-3 rounded-full bg-emerald-400" />
        <div className="mx-auto flex items-center gap-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-elevated px-3 py-1">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-600">{SiteConfig.userAppUrl}/email-templates</span>
        </div>
        <div className="w-12" />
      </div>

      {/* App content */}
      <div className="flex h-[340px]">
        {/* Left sidebar */}
        <div className="w-[200px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-surface p-3 flex flex-col gap-1">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-600">Blocks</p>
          {[
            { label: "Text", icon: "T" },
            { label: "Button", icon: "⬜" },
            { label: "Image", icon: "🖼" },
            { label: "Divider", icon: "—" },
            { label: "Column", icon: "⬛" },
          ].map(({ label, icon }) => (
            <div key={label} className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-surface-elevated cursor-grab">
              <span className="text-base leading-none">{icon}</span>
              {label}
            </div>
          ))}
          <div className="mt-3 border-t border-slate-200 dark:border-slate-800 pt-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-600">Templates</p>
            {["Welcome", "Password Reset", "Newsletter"].map((t) => (
              <div key={t} className="flex items-center gap-2 rounded px-2 py-1.5 text-xs text-slate-500 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-dark-surface-elevated cursor-pointer truncate">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                {t}
              </div>
            ))}
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 bg-slate-100 dark:bg-dark-surface-elevated flex items-center justify-center p-4 overflow-hidden">
          <div className="w-full max-w-[320px] rounded-xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {/* Email header */}
            <div className="bg-indigo-500 px-5 py-6 text-center">
              <div className="mx-auto mb-2 h-8 w-8 rounded-lg bg-white/20" />
              <div className="h-2 w-32 mx-auto rounded bg-white/30 mb-1" />
              <div className="h-2 w-20 mx-auto rounded bg-white/20" />
            </div>
            {/* Email body */}
            <div className="px-5 py-4 space-y-3">
              <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-2 w-5/6 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-2 w-4/5 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-2 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="mt-4 flex justify-center">
                <div className="rounded-lg bg-indigo-500 px-5 py-2">
                  <div className="h-2.5 w-16 rounded bg-white/80" />
                </div>
              </div>
            </div>
            {/* Email footer */}
            <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-3 text-center">
              <div className="h-2 w-24 mx-auto rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>

          {/* Selection indicator */}
          <div className="absolute pointer-events-none">
            <div className="relative">
              <div className="h-6 w-6 rounded-full bg-indigo-500 shadow-lg shadow-indigo-500/50 flex items-center justify-center">
                <div className="h-2 w-2 rounded-full bg-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="w-[180px] shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-surface p-3 flex flex-col gap-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-600">Properties</p>

          {/* Color picker */}
          <div>
            <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-600">Background</p>
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded border border-slate-200 dark:border-slate-800 bg-indigo-500" />
              <span className="font-mono text-[10px] text-slate-500">#6366F1</span>
            </div>
          </div>

          {/* Font size */}
          <div>
            <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-600">Font Size</p>
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-elevated px-2 py-1">
              <span className="text-[10px] text-slate-600 dark:text-slate-400">16px</span>
            </div>
          </div>

          {/* Padding */}
          <div>
            <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-600">Padding</p>
            <div className="grid grid-cols-2 gap-1">
              {["T", "R", "B", "L"].map((side) => (
                <div key={side} className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-dark-surface-elevated px-1.5 py-1 flex items-center gap-1">
                  <span className="text-[9px] text-slate-400">{side}</span>
                  <span className="text-[10px] text-slate-600 dark:text-slate-400">16</span>
                </div>
              ))}
            </div>
          </div>

          {/* Provider */}
          <div className="mt-auto border-t border-slate-200 dark:border-slate-800 pt-3">
            <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-600">Send via</p>
            <div className="rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              Resend ✓
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-dark-surface px-4 py-2">
        <div className="flex items-center gap-4 text-[10px] text-slate-400 dark:text-slate-600">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live preview
          </span>
          <span>Desktop / Mobile</span>
        </div>
        <button className="rounded-lg bg-indigo-500 px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
          Send Email →
        </button>
      </div>
    </div>
  );
}

// ─── Main Hero component ──────────────────────────────────────────────────────

export const Hero = ({
  showUsers = true,
  showCta = true,
  showBookDemo = true,
}: HeroProps) => {
  const shouldReduce = useReducedMotion();
  const { isLoadingCta, isLoginLoading, onGetStartedClick, isLogged } = useGetStarted();
  const isProductLive = isProductLaunched();

  const shouldShowCta = showCta && isProductLive;

  const eyebrowVariant = getMotionVariant(shouldReduce, heroEyebrow);
  const headlineVariant = getMotionVariant(shouldReduce, heroHeadline);
  const ctaVariant = getMotionVariant(shouldReduce, heroCta);
  const socialVariant = getMotionVariant(shouldReduce, heroSocialProof);
  const visualVariant = getMotionVariant(shouldReduce, heroVisual);

  return (
    <section
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-6 py-24 text-center"
      aria-label="Hero"
    >
      <HeroBackground shouldReduce={shouldReduce} />

      <div className="relative z-10 mx-auto flex w-full max-w-[860px] flex-col items-center gap-6">

        {/* Eyebrow badge */}
        <motion.div
          variants={eyebrowVariant}
          initial="hidden"
          animate="visible"
        >
          <div className="inline-flex items-center rounded-full border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-500/10 px-4 py-1.5 shadow-sm">
            <Sparkles size={13} className="mr-2 text-indigo-500" aria-hidden="true" />
            <AnimatedShinyText className="text-xs font-semibold text-indigo-600 dark:text-indigo-400" shimmerWidth={120}>
              Visual drag &amp; drop email builder
            </AnimatedShinyText>
          </div>
        </motion.div>

        {/* Headline */}
        <motion.div
          variants={headlineVariant}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center gap-0"
        >
          <h1 className="font-extrabold leading-[1.05] tracking-tight text-[2.6rem] md:text-[4rem] lg:text-[5rem] text-slate-900 dark:text-slate-50">
            Build emails that{" "}
            <span className="mk-gradient-text">actually convert.</span>
          </h1>
        </motion.div>

        {/* Sub-headline */}
        <motion.p
          variants={headlineVariant}
          initial="hidden"
          animate="visible"
          className="max-w-[600px] leading-relaxed text-lg md:text-xl text-slate-500 dark:text-slate-400"
        >
          Design stunning emails with drag-and-drop, export as react-email components,
          send through any provider, and track every interaction — all from one beautiful platform.
        </motion.p>

        {/* Trust bullets */}
        <motion.div
          variants={ctaVariant}
          initial="hidden"
          animate="visible"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
        >
          {TRUST_ITEMS.map((item) => (
            <span key={item} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <Check size={13} className="text-emerald-500 shrink-0" />
              {item}
            </span>
          ))}
        </motion.div>

        {/* CTA row */}
        <motion.div
          variants={ctaVariant}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center gap-3 sm:flex-row"
        >
          {shouldShowCta && (
            <button
              onClick={onGetStartedClick}
              disabled={isLoadingCta || isLoginLoading}
              className="group inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed bg-indigo-500 hover:bg-indigo-400 shadow-[0_0_0_0_rgba(99,102,241,0.4)] hover:shadow-[0_0_0_8px_rgba(99,102,241,0)] active:scale-[0.98]"
              aria-label={isLogged ? "Go to the app" : "Start building for free"}
              style={{ boxShadow: "0 4px 24px rgba(99,102,241,0.3)" }}
            >
              {isLogged ? "Go to app" : "Start for free"}
              <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          )}

          {showBookDemo && (
            <button
              onClick={() =>
                window.open(SiteConfig.calendlyLink, "_blank", "noopener,noreferrer")
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-7 py-3.5 text-sm font-medium text-slate-600 dark:text-slate-400 transition-all duration-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white dark:bg-dark-surface-elevated hover:shadow-sm active:scale-[0.98]"
              aria-label="Watch demo"
            >
              <Play size={13} strokeWidth={2.5} className="fill-current opacity-70" />
              Watch demo
            </button>
          )}
        </motion.div>

        {/* Social proof strip */}
        {showUsers && (
          <motion.div
            variants={socialVariant}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5"
            aria-label="Social proof"
          >
            <AvatarCircles numPeople={999} avatarUrls={AVATAR_URLS} />
            <div className="flex flex-col items-center sm:items-start">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Trusted by 1,000+ developers
              </p>
              <div className="mt-0.5 flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <TbStarFilled
                    key={i}
                    className="h-3.5 w-3.5"
                    style={{ color: "#F59E0B" }}
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1.5 text-xs text-slate-400 dark:text-slate-600">
                  5.0 · 200+ reviews
                </span>
              </div>
            </div>
          </motion.div>
        )}

      </div>

      {/* Hero visual — editor mockup */}
      <motion.div
        variants={visualVariant}
        initial="hidden"
        animate="visible"
        className="relative z-10 mt-16 w-full max-w-[900px] px-4"
      >
        {/* Multi-layer glow */}
        <div
          className="pointer-events-none absolute inset-x-0 -top-8 h-16 blur-3xl opacity-60"
          style={{ background: "linear-gradient(90deg, rgba(99,102,241,0.5), rgba(6,182,212,0.3))" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-8 inset-x-0 h-16 blur-3xl opacity-40"
          style={{ background: "rgba(99,102,241,0.3)" }}
          aria-hidden="true"
        />

        <div className="relative rounded-[24px] overflow-hidden" style={{ boxShadow: "0 0 0 1px rgba(99,102,241,0.2), 0 40px 100px rgba(0,0,0,0.15)" }}>
          <BorderBeam
            colorFrom="#6366F1"
            colorTo="#06B6D4"
            size={300}
            duration={12}
          />
          <EditorMockup />
        </div>
      </motion.div>
    </section>
  );
};

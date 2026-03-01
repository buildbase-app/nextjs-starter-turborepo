"use client";

import { motion } from "framer-motion";
import { ArrowRightIcon, Mail, Sparkles, Zap, Code2, MousePointerClick } from "lucide-react";
import { TbCalendarDue, TbStarFilled } from "react-icons/tb";

import { AuroraText } from "@cms/magicui/components/aurora-text";
import { AvatarCircles } from "@cms/magicui/components/avatar-circles";
import { NumberTicker } from "@cms/magicui/components/number-ticker";
import { TextAnimate } from "@cms/magicui/components/text-animate";
import { Button } from "@cms/ui/button";

import { SiteConfig } from "@/config";
import { cn } from "@cms/ui/lib/utils";
import { isProductLaunched } from "@/lib/utils/launch-status";
import { useGetStarted } from "@/hooks/use-get-started";

type HeroProps = {
  showBookDemo?: boolean;
  showCta?: boolean;
  showUsers?: boolean;
};

const userBy = [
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

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const floatingVariants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

// Floating badge component for the editor preview
function FloatingBadge({
  icon: Icon,
  label,
  className,
  delay = 0,
}: {
  icon: React.ElementType;
  label: string;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={cn(
        "bg-background/80 border-border/60 absolute flex items-center gap-2 rounded-full border px-3 py-1.5 shadow-lg backdrop-blur-md",
        className,
      )}
      initial={{ opacity: 0, scale: 0.8, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 1.2 + delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <Icon className="text-brand-500 size-4" />
      <span className="text-foreground text-xs font-medium">{label}</span>
    </motion.div>
  );
}

export const Hero = ({ showUsers = true, showCta = true, showBookDemo = true }: HeroProps) => {
  const { isLoadingCta, onGetStartedClick, isLogged } = useGetStarted();
  const isProductLive = isProductLaunched();
  const shouldShowCta = showCta && isProductLive;

  const handleGetStartedClick = () => {
    onGetStartedClick();
  };

  const handleBookDemoClick = () => {
    window.open(SiteConfig.calendlyLink, "_blank", "noopener,noreferrer");
  };

  return (
    <section className="relative overflow-hidden">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="from-brand-500/5 via-brand-400/3 absolute inset-0 bg-gradient-to-b to-transparent" />
        <div className="bg-grid-pattern absolute inset-0 opacity-[0.02]" />
      </div>

      <motion.div
        className="mx-auto flex max-w-7xl flex-col items-center gap-16 px-4 pb-16 pt-8 sm:px-6 lg:gap-20 lg:pb-24 lg:pt-16"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Announcement badge */}
        <motion.div variants={itemVariants}>
          <a
            href="#features"
            className="bg-brand-500/10 text-brand-600 dark:text-brand-400 hover:bg-brand-500/15 group inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
          >
            <Sparkles className="size-3.5" />
            <span>Open-source drag & drop email builder</span>
            <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </a>
        </motion.div>

        {/* Headline — centered */}
        <motion.div variants={itemVariants} className="text-center">
          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            <span className="text-foreground">Build emails </span>
            <AuroraText>visually</AuroraText>
            <br />
            <span className="text-foreground">ship as </span>
            <span className="text-brand-500">react-email</span>
          </h1>

          <motion.div variants={itemVariants} className="mt-6">
            <TextAnimate
              animation="blurInUp"
              by="word"
              className="text-muted-foreground mx-auto max-w-2xl text-lg leading-relaxed sm:text-xl"
            >
              Drag-and-drop email editor that outputs clean, cross-client HTML using react-email components. No more
              table-based layouts or Outlook debugging.
            </TextAnimate>
          </motion.div>
        </motion.div>

        {/* CTA Buttons — centered */}
        <motion.div variants={itemVariants} className="flex flex-col items-center gap-4 sm:flex-row">
          {shouldShowCta && (
            <Button
              onClick={handleGetStartedClick}
              size="lg"
              variant="brand"
              disabled={isLoadingCta}
              className={cn(
                "shadow-brand-500/25 hover:shadow-brand-500/35 group relative h-13 px-8 text-base font-semibold shadow-lg transition-all duration-300 hover:shadow-xl",
                "hover:scale-[1.03] active:scale-[0.98]",
              )}
              aria-label={isLogged ? "Go to application" : "Start building for free"}
            >
              <span className="flex items-center gap-2">
                <Mail className="size-4" />
                {isLogged ? "Go to app" : "Start building — it's free"}
              </span>
              <ArrowRightIcon className="ml-2 size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          )}
          {showBookDemo && (
            <Button
              onClick={handleBookDemoClick}
              size="lg"
              variant="outline"
              className={cn(
                "hover:bg-accent/50 h-13 border-2 px-8 text-base font-medium transition-all duration-300",
                "hover:scale-[1.03] active:scale-[0.98]",
              )}
              aria-label="Schedule a demo call"
            >
              <TbCalendarDue className="mr-2 size-5" />
              Book a demo
            </Button>
          )}
        </motion.div>

        {/* Social Proof — centered */}
        {showUsers && (
          <motion.div variants={itemVariants} className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <AvatarCircles numPeople={999} avatarUrls={userBy} />
              <div className="flex flex-col">
                <p className="text-foreground text-sm font-semibold leading-tight">
                  Trusted by{" "}
                  <span className="inline-flex items-baseline">
                    <NumberTicker value={1000} className="text-foreground font-bold" />
                    <span className="ml-1">+</span>
                  </span>{" "}
                  developers
                </p>
                <div className="mt-1 flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <TbStarFilled key={i} className="size-4 fill-yellow-500 text-yellow-500" aria-hidden="true" />
                  ))}
                  <span className="text-muted-foreground ml-2 text-xs font-medium">5.0 rating</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Editor Preview — full width with floating badges */}
        <motion.div variants={floatingVariants} className="relative w-full max-w-5xl">
          {/* Floating badges */}
          <FloatingBadge icon={MousePointerClick} label="Drag & Drop" className="-left-4 top-8 sm:-left-8" delay={0} />
          <FloatingBadge icon={Code2} label="react-email output" className="-right-4 top-16 sm:-right-8" delay={0.15} />
          <FloatingBadge icon={Zap} label="Cross-client HTML" className="-left-2 bottom-12 sm:-left-6" delay={0.3} />

          {/* Main editor screenshot container */}
          <div className="border-border/50 bg-card/30 relative overflow-hidden rounded-xl border shadow-2xl ring-1 ring-black/5 backdrop-blur-sm dark:ring-white/5">
            {/* Browser chrome bar */}
            <div className="border-border/50 bg-muted/50 flex items-center gap-2 border-b px-4 py-3">
              <div className="flex gap-1.5">
                <div className="size-3 rounded-full bg-red-400/80" />
                <div className="size-3 rounded-full bg-yellow-400/80" />
                <div className="size-3 rounded-full bg-green-400/80" />
              </div>
              <div className="bg-background/60 border-border/50 mx-auto flex-1 max-w-md rounded-md border px-3 py-1 text-center">
                <span className="text-muted-foreground text-xs">app.yourdomain.com/editor</span>
              </div>
            </div>

            {/* Editor mockup content */}
            <div className="flex min-h-[400px] sm:min-h-[480px]">
              {/* Left sidebar — block palette */}
              <div className="border-border/30 hidden w-48 flex-shrink-0 border-r p-3 sm:block">
                <p className="text-muted-foreground mb-3 text-[10px] font-semibold uppercase tracking-wider">Blocks</p>
                {[
                  { icon: "T", label: "Text" },
                  { icon: "□", label: "Button" },
                  { icon: "▣", label: "Image" },
                  { icon: "⊟", label: "Divider" },
                  { icon: "⊞", label: "Section" },
                  { icon: "▤", label: "Columns" },
                ].map((block) => (
                  <motion.div
                    key={block.label}
                    className="bg-muted/40 hover:bg-muted/70 mb-2 flex cursor-default items-center gap-2 rounded-md px-2.5 py-2 transition-colors"
                    whileHover={{ x: 2 }}
                  >
                    <span className="text-muted-foreground text-sm">{block.icon}</span>
                    <span className="text-foreground/80 text-xs font-medium">{block.label}</span>
                  </motion.div>
                ))}
              </div>

              {/* Center — email canvas */}
              <div className="bg-muted/20 flex flex-1 items-start justify-center p-4 sm:p-8">
                <div className="bg-background w-full max-w-[400px] rounded-lg shadow-sm">
                  {/* Mock email header */}
                  <div className="from-brand-500 to-brand-600 rounded-t-lg bg-gradient-to-r px-6 py-8 text-center text-white">
                    <div className="mx-auto mb-2 size-10 rounded-full bg-white/20" />
                    <div className="mx-auto h-4 w-32 rounded bg-white/40" />
                  </div>
                  {/* Mock email body */}
                  <div className="space-y-4 px-6 py-6">
                    <div className="bg-muted/50 h-3 w-3/4 rounded" />
                    <div className="bg-muted/40 h-3 w-full rounded" />
                    <div className="bg-muted/40 h-3 w-5/6 rounded" />
                    <div className="py-2">
                      <div className="bg-brand-500/80 mx-auto h-10 w-40 rounded-md" />
                    </div>
                    <div className="bg-muted/30 h-3 w-2/3 rounded" />
                  </div>
                </div>
              </div>

              {/* Right sidebar — properties */}
              <div className="border-border/30 hidden w-56 flex-shrink-0 border-l p-3 lg:block">
                <p className="text-muted-foreground mb-3 text-[10px] font-semibold uppercase tracking-wider">
                  Properties
                </p>
                <div className="space-y-3">
                  {[
                    { label: "Font Size", value: "16px" },
                    { label: "Color", value: "#374151" },
                    { label: "Alignment", value: "Left" },
                    { label: "Padding", value: "16px" },
                  ].map((prop) => (
                    <div key={prop.label}>
                      <p className="text-muted-foreground mb-1 text-[10px] font-medium">{prop.label}</p>
                      <div className="bg-muted/50 border-border/50 rounded border px-2 py-1.5">
                        <span className="text-foreground/70 text-xs">{prop.value}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Glow effect behind the preview */}
          <div className="from-brand-500/20 via-brand-400/10 pointer-events-none absolute -inset-4 -z-10 rounded-2xl bg-gradient-to-r to-purple-500/10 opacity-60 blur-3xl" />
        </motion.div>
      </motion.div>
    </section>
  );
};

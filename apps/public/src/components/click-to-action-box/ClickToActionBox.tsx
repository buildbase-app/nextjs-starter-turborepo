"use client";

import { motion } from "framer-motion";
import { ArrowRight, Mail, Sparkles } from "lucide-react";
import { TbCalendarDue, TbCircleCheck } from "react-icons/tb";

import { withPostLaunchOnly } from "@/components/hoc/launch/withLaunchStatus";
import { Button } from "@cms/ui/button";
import { cn } from "@cms/ui/lib/utils";

import { SiteConfig } from "@/config";
import { useGetStarted } from "@/hooks/use-get-started";

const ClickToActionBoxComponent = () => {
  const { isLoadingCta, onGetStartedClick } = useGetStarted();

  return (
    <section className="px-4 py-20 sm:px-6">
      <motion.div
        className="relative mx-auto max-w-4xl overflow-hidden rounded-2xl"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
      >
        {/* Background gradient */}
        <div className="from-brand-600 via-brand-500 to-brand-700 absolute inset-0 bg-gradient-to-br" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyem0wLTR2Mkgy NHYtMmgxMnptMC00VjI4SDI0di0yaDEyem0wLTRWMjRIMjR2LTJoMTJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30" />

        {/* Content */}
        <div className="relative px-8 py-14 text-center sm:px-12 sm:py-16">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-white/90 backdrop-blur-sm">
              <Sparkles className="size-3.5" />
              Ready to build better emails?
            </div>
          </motion.div>

          <h2 className="mb-4 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Start building emails
            <br />
            <span className="text-white/90">your users will love</span>
          </h2>

          <p className="mx-auto mb-8 max-w-xl text-base text-white/80 sm:text-lg">
            Join thousands of developers and marketers building beautiful, cross-client emails with our visual editor.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button
              onClick={onGetStartedClick}
              size="lg"
              disabled={isLoadingCta}
              className={cn(
                "h-13 bg-white px-8 text-base font-semibold shadow-lg transition-all duration-300",
                "text-brand-700 hover:bg-white/95 hover:shadow-xl",
                "hover:scale-[1.03] active:scale-[0.98]",
              )}
            >
              <Mail className="mr-2 size-4" />
              Start building — it&apos;s free
              <ArrowRight className="ml-2 size-4" />
            </Button>

            <a
              href={SiteConfig.calendlyLink}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex h-13 items-center gap-2 rounded-md border-2 border-white/30 px-8 text-base font-medium text-white",
                "transition-all duration-300 hover:border-white/50 hover:bg-white/10",
                "hover:scale-[1.03] active:scale-[0.98]",
              )}
            >
              <TbCalendarDue className="size-5" />
              Book a demo
            </a>
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 text-sm text-white/70 sm:flex-row sm:gap-8">
            <div className="flex items-center gap-2">
              <TbCircleCheck className="size-4 text-white/80" />
              <span>Free tier included</span>
            </div>
            <div className="flex items-center gap-2">
              <TbCircleCheck className="size-4 text-white/80" />
              <span>Credit card required for paid plans</span>
            </div>
            <div className="flex items-center gap-2">
              <TbCircleCheck className="size-4 text-white/80" />
              <span>Free tier available</span>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
};

export const ClickToActionBox = withPostLaunchOnly(ClickToActionBoxComponent);

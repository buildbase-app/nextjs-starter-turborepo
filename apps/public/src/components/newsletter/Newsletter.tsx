"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckIcon, ChevronRightIcon, Bell } from "lucide-react";

import { withPostLaunchOnly } from "@/components/hoc/launch/withLaunchStatus";
import { AnimatedSubscribeButton } from "@cms/magicui/components/animated-subscribe-button";
import { Input } from "@cms/ui/input";

import useSendNewsletterEmail from "@/hooks/use-send-newsletter-email";
import { useToast } from "@cms/ui/hooks/use-toast";
import { getMotionVariant, fadeUp } from "@/lib/animation-variants";

interface IFormDetail {
  email: string;
}

const ACTION_DURATION = 5000;

const NewsletterComponent = () => {
  const [email, setEmail] = useState("");
  const { toast } = useToast();
  const { sendNewsletterEmail, isLoading } = useSendNewsletterEmail();
  const [success, setSuccess] = useState<boolean>(false);
  const shouldReduce = useReducedMotion();

  const headlineVariant = getMotionVariant(shouldReduce, fadeUp);

  const tempError = useMemo(() => validateInputObject({ email }), [email]);

  const onSubscribeToNewsletter = () => {
    if (tempError.email.length === 0) {
      try {
        sendNewsletterEmail(
          { email: email.toString() },
          () => {
            setSuccess(true);
            toast({
              title: "Success",
              description: "You've been subscribed to our newsletter!",
              variant: "default",
              duration: ACTION_DURATION,
            });
            setEmail("");
            setTimeout(() => setSuccess(false), ACTION_DURATION);
          },
          () => {
            setSuccess(false);
            toast({
              title: "Uh oh! Something went wrong.",
              description: "Something went wrong. Please try again later.",
              variant: "destructive",
              duration: ACTION_DURATION,
            });
          },
        );
      } catch {
        toast({
          title: "Uh oh! Something went wrong.",
          description: "There was a problem with your request.",
          variant: "destructive",
          duration: ACTION_DURATION,
        });
      }
    } else {
      toast({
        title: "Invalid email",
        description: tempError.email,
        variant: "destructive",
        duration: ACTION_DURATION,
      });
    }
  };

  return (
    <section
      className="w-full py-20 md:py-28 px-5 md:px-12 bg-white dark:bg-dark-surface"
      aria-label="Newsletter signup"
    >
      <motion.div
        variants={headlineVariant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="mx-auto max-w-[640px]"
      >
        {/* Card */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-50 to-white dark:from-dark-surface-secondary dark:to-dark-surface-elevated p-8 md:p-10 text-center shadow-sm">
          {/* Background glow */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: "radial-gradient(ellipse at 50% -10%, rgba(99,102,241,0.08) 0%, transparent 60%)",
            }}
            aria-hidden="true"
          />

          {/* Icon */}
          <div className="relative mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-900">
            <Bell size={22} className="text-indigo-500" />
          </div>

          <span className="mk-eyebrow mb-3 block relative">Newsletter</span>
          <h2 className="relative mb-4 font-bold leading-tight text-2xl md:text-3xl text-slate-900 dark:text-slate-50">
            Stay in the loop.
          </h2>
          <p className="relative mb-8 leading-relaxed text-base text-slate-500 dark:text-slate-400 max-w-[400px] mx-auto">
            Get product updates, email design tips, and new feature announcements.
            No spam — just useful stuff for email builders.
          </p>

          <div className="relative mx-auto flex max-w-[440px] flex-col items-stretch gap-3 sm:flex-row">
            <Input
              type="email"
              placeholder="you@company.com"
              className="flex-1 rounded-xl border px-4 py-2.5 text-sm bg-white dark:bg-dark-surface border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-50 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
              value={email}
              disabled={isLoading}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSubscribeToNewsletter()}
            />

            <AnimatedSubscribeButton
              className="min-w-[130px] shrink-0"
              isLoading={isLoading}
              isSubscribed={success}
              onClick={onSubscribeToNewsletter}
            >
              <span className="group inline-flex items-center">
                Subscribe
                <ChevronRightIcon className="ml-1 size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
              <span className="group inline-flex items-center">
                <CheckIcon className="mr-2 size-4" />
                Subscribed
              </span>
            </AnimatedSubscribeButton>
          </div>

          <p className="relative mt-4 text-xs text-slate-400 dark:text-slate-600">
            Join 1,000+ developers. No spam. Unsubscribe anytime.
          </p>
        </div>
      </motion.div>
    </section>
  );
};

export const Newsletter = withPostLaunchOnly(NewsletterComponent);

function validateInputObject(text: IFormDetail) {
  const errors = { firstName: "", lastName: "", contactNumber: "", email: "", message: "" };
  const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

  if (text.email.trim().length === 0) {
    errors.email = "*Email required";
  } else if (!emailRegex.test(text.email)) {
    errors.email = "*Email must be in test@example.com format";
  }

  return errors;
}

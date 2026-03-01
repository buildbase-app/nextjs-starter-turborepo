"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckIcon, ChevronRightIcon, Send } from "lucide-react";

import { withPostLaunchOnly } from "@/components/hoc/launch/withLaunchStatus";
import { AnimatedSubscribeButton } from "@cms/magicui/components/animated-subscribe-button";
import { Input } from "@cms/ui/input";

import useSendNewsletterEmail from "@/hooks/use-send-newsletter-email";
import { useToast } from "@cms/ui/hooks/use-toast";

interface IFormDetail {
  email: string;
}

const ACTION_DURATION = 5000;

const NewsletterComponent = () => {
  const [email, setEmail] = useState("");
  const { toast } = useToast();
  const { sendNewsletterEmail, isLoading } = useSendNewsletterEmail();
  const [success, setSuccess] = useState<boolean>(false);

  const tempError = useMemo(() => {
    return validateInputObject({ email });
  }, [email]);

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
            setTimeout(() => {
              setSuccess(false);
            }, ACTION_DURATION);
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
      } catch (e) {
        console.error(e);
        toast({
          title: "Uh oh! Something went wrong.",
          description: "There was a problem with your request.",
          variant: "destructive",
          duration: ACTION_DURATION,
        });
      }
    } else {
      toast({
        title: "Uh oh! fields are not correct.",
        description: tempError.email,
        variant: "destructive",
        duration: ACTION_DURATION,
      });
    }
  };

  return (
    <motion.section
      className="px-4 py-16 sm:px-6"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6 }}
    >
      <div className="border-border/50 bg-card/50 mx-auto max-w-3xl rounded-2xl border p-8 text-center backdrop-blur-sm sm:p-12">
        <div className="bg-brand-500/10 mb-5 inline-flex items-center justify-center rounded-xl p-2.5">
          <Send className="text-brand-500 size-5" />
        </div>

        <h2 className="text-foreground mb-3 text-2xl font-bold sm:text-3xl">Stay in the loop</h2>
        <p className="text-muted-foreground mx-auto mb-8 max-w-md text-base">
          Get product updates, email design tips, and new feature announcements. No spam — just useful stuff for email
          builders.
        </p>

        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 sm:flex-row">
          <Input
            type="email"
            placeholder="you@company.com"
            className="bg-background h-11 flex-1 rounded-lg px-4"
            value={email}
            disabled={isLoading}
            onChange={(e) => setEmail(e.target.value)}
          />

          <AnimatedSubscribeButton
            className="min-w-36"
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

        <p className="text-muted-foreground mt-4 text-xs">No spam. Unsubscribe anytime.</p>
      </div>
    </motion.section>
  );
};

export const Newsletter = withPostLaunchOnly(NewsletterComponent);

function validateInputObject(text: IFormDetail) {
  const errors = {
    firstName: "",
    lastName: "",
    contactNumber: "",
    email: "",
    message: "",
  };
  const emailregex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

  if (text.email.trim().length === 0) {
    errors.email = "*Email required";
  }

  if (emailregex.test(text.email) === false && text.email.length !== 0) {
    errors.email = "*Email be in test@example.com this format";
  }

  return errors;
}

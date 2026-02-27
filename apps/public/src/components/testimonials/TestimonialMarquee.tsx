"use client";

import { Heart, MessageCircle, X } from "lucide-react";

import { Marquee } from "@cms/magicui/components/marquee";
import { Avatar, AvatarFallback, AvatarImage } from "@cms/ui/avatar";
import { Badge } from "@cms/ui/badge";
import { Card, CardContent } from "@cms/ui/card";

import { useIsMobile } from "@cms/ui/hooks/use-mobile";

export interface ITestimonial {
  id: number;
  author: {
    name: string;
    username: string;
    avatar: string;
    verified: boolean;
    role?: string;
  };
  content: string;
  date: string;
  metrics: {
    likes: number;
    replies: number;
  };
}

interface TestimonialMarqueeProps {
  testimonials: ITestimonial[];
}

const ReviewCard = (testimonial: ITestimonial) => {
  return (
    <div
      key={testimonial.id}
      className="mk-card overflow-hidden mk-card-static bg-slate-50 dark:bg-dark-surface-secondary"
    >
      <div className="p-6">
        <div className="flex gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={testimonial.author.avatar} alt={testimonial.author.name} />
            <AvatarFallback>{testimonial.author.name[0]}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="truncate font-semibold text-slate-900 dark:text-slate-50">{testimonial.author.name}</div>
              {testimonial.author.verified && (
                <Badge variant="secondary" className="text-xs bg-indigo-500/[0.08] dark:bg-indigo-500/12 text-indigo-500">
                  <X className="h-3 w-3" />
                </Badge>
              )}
            </div>
            <div className="truncate text-sm text-slate-400 dark:text-slate-600">{testimonial.author.username}</div>
            {testimonial.author.role && (
              <div className="mt-1 text-sm text-slate-400 dark:text-slate-600">{testimonial.author.role}</div>
            )}
          </div>
        </div>
        <div className="mt-4 space-y-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-400">{testimonial.content}</div>
        <div className="mt-4 flex items-center gap-4 text-sm text-slate-400 dark:text-slate-600">
          <div className="flex items-center gap-1">
            <Heart className="h-4 w-4" />
            {testimonial.metrics.likes}
          </div>
          <div className="flex items-center gap-1">
            <MessageCircle className="h-4 w-4" />
            {testimonial.metrics.replies}
          </div>
          <div className="text-xs">{testimonial.date}</div>
        </div>
      </div>
    </div>
  );
};

const TestimonialMarquee = ({ testimonials }: TestimonialMarqueeProps) => {
  const isMobile = useIsMobile();

  return (
    <div className="relative flex h-[500px] w-full flex-row items-center justify-center overflow-hidden">
      {isMobile ? (
        <Marquee pauseOnHover vertical className="[--duration:20s]">
          {testimonials.map(review => (
            <ReviewCard key={review.author.username} {...review} />
          ))}
        </Marquee>
      ) : (
        <>
          <Marquee pauseOnHover vertical className="[--duration:20s]">
            {testimonials
              .filter((x, index) => index % 2 == 0)
              .map(review => (
                <ReviewCard key={review.author.username} {...review} />
              ))}
          </Marquee>
          <Marquee reverse pauseOnHover vertical className="[--duration:20s]">
            {testimonials
              .filter((x, index) => index % 2 == 1)
              .map(review => (
                <ReviewCard key={review.author.username} {...review} />
              ))}
          </Marquee>
        </>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white dark:from-dark-surface" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white dark:from-dark-surface" />
    </div>
  );
};

export default TestimonialMarquee;

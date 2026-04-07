"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

import { STATS } from "@/data/landing";
import { getMotionVariant, fadeUp, staggerContainer } from "@/lib/animation-variants";

function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const shouldReduce = useReducedMotion();

  useEffect(() => {
    if (!isInView) return;
    if (shouldReduce) {
      setCount(value);
      return;
    }

    const duration = 1800;
    const startTime = performance.now();

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * value));
      if (progress < 1) requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }, [isInView, value, shouldReduce]);

  return (
    <span ref={ref}>
      {count}
      {suffix}
    </span>
  );
}

export function StatsBar() {
  const shouldReduce = useReducedMotion();
  const containerVariant = getMotionVariant(shouldReduce, staggerContainer);
  const itemVariant = getMotionVariant(shouldReduce, fadeUp);

  return (
    <section
      className="w-full px-5 md:px-12 bg-white dark:bg-dark-surface"
      aria-label="Key metrics"
    >
      <div className="mx-auto w-full max-w-[1280px] border-y border-slate-100 dark:border-slate-800/60">
        <motion.div
          variants={containerVariant}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="flex flex-wrap items-center justify-around divide-x divide-slate-100 dark:divide-slate-800/60 py-0"
        >
          {STATS.map((stat) => (
            <motion.div
              key={stat.label}
              variants={itemVariant}
              className="flex flex-col items-center gap-1 text-center px-8 py-8"
            >
              <span className="font-extrabold text-3xl md:text-4xl tracking-tight text-slate-900 dark:text-slate-50">
                <AnimatedCounter value={stat.value} suffix={stat.suffix} />
              </span>
              <span className="text-xs font-medium uppercase tracking-widest text-slate-400 dark:text-slate-600">
                {stat.label}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

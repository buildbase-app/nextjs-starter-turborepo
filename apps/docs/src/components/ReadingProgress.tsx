"use client";

import { useEffect, useRef, useState } from "react";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const updateProgress = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        setProgress(Math.min(scrollPercent, 100));
      });
    };

    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (progress < 1) return null;

  return (
    <div className="docs-reading-progress" aria-hidden="true">
      <div
        className="docs-reading-progress-bar"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

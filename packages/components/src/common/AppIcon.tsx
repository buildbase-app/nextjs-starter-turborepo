"use client";

import Image from "next/image";
import { cn } from "@cms/ui/lib/utils";

interface AppIconProps {
  /**
   * Size of the icon in pixels
   * @default "lg"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl";

  /**
   * Custom className for the container
   */
  className?: string;
}

const pixelSizes = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
};

export const AppIcon = ({ size = "lg", className }: AppIconProps) => {
  const px = pixelSizes[size];

  return (
    <div className={cn("shrink-0", className)}>
      <Image src="/apple-touch-icon.png" alt="App icon" width={px} height={px} className="rounded-md" priority />
    </div>
  );
};

export default AppIcon;

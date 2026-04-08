"use client";

import Image from "next/image";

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

  return <Image src="/apple-touch-icon.png" alt="App icon" width={px} height={px} className={className} priority />;
};

export default AppIcon;

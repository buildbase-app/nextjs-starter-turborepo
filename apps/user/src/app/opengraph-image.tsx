import { ImageResponse } from "next/og";
import { OGImage } from "@cms/ui/og";

export const runtime = "edge";
export const alt = "EmailBuilder Studio — User Dashboard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OGImage
      title="Your email campaigns,"
      titleGradient="all in one place."
      subtitle="Design · Send · Automate · Track — from your dashboard"
      badge="User Dashboard"
    />,
    { ...size }
  );
}

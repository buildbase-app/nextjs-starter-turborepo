import { ImageResponse } from "next/og";
import { OGImage } from "@cms/ui/og";

export const runtime = "edge";
export const alt = "EmailBuilder Studio — Documentation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OGImage
      title="Everything you need"
      titleGradient="to get started."
      subtitle="Guides · API Reference · Examples · Integrations"
      badge="Documentation"
    />,
    { ...size }
  );
}

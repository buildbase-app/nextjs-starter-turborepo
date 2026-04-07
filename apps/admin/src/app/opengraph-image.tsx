import { ImageResponse } from "next/og";
import { OGImage } from "@cms/ui/og";

export const runtime = "edge";
export const alt = "EmailBuilder Studio — Admin Panel";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OGImage
      title="Manage your platform"
      titleGradient="with full control."
      subtitle="Users · Billing · Analytics · Settings — admin panel"
      badge="Admin Panel"
    />,
    { ...size }
  );
}

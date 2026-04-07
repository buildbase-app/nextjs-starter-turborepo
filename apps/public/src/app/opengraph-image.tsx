import { ImageResponse } from "next/og";
import { OGImage } from "@cms/ui/og";

export const runtime = "edge";
export const alt = "EmailBuilder Studio — Visual Drag & Drop Email Editor";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OGImage
      title="Build emails that"
      titleGradient="actually convert."
      subtitle="Drag-and-drop editor · Multi-provider sending · Real-time analytics"
    />,
    { ...size }
  );
}

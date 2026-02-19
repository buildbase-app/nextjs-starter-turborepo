"use client";

import { QRCodeSVG } from "@cms/qr/svg";

interface QRCodePreviewProps {
  shortLink: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  className?: string;
}

export function QRCodePreview({
  shortLink,
  size = 128,
  fgColor = "#000000",
  bgColor = "#ffffff",
  className,
}: QRCodePreviewProps) {
  const qrUrl = `${shortLink}?qr=1`;

  return (
    <div className={className}>
      <QRCodeSVG
        value={qrUrl}
        size={size}
        fgColor={fgColor}
        bgColor={bgColor}
        level="Q"
        margin={2}
      />
    </div>
  );
}

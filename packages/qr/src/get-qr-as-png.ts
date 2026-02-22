import { Resvg } from "@resvg/resvg-js";
import { getQRAsSVGString } from "./get-qr-as-svg-string";
import type { QRProps } from "./types";

/**
 * Generate QR code as a PNG buffer (server-side only).
 * Uses resvg-js for high-quality SVG-to-PNG conversion.
 */
export function getQRAsPng(props: Omit<QRProps, "imageSettings" | "style">): Buffer {
  const svgString = getQRAsSVGString(props);
  const resvg = new Resvg(svgString, {
    fitTo: { mode: "width", value: props.size || 1024 },
  });
  const pngData = resvg.render();
  return pngData.asPng();
}

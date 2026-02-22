/**
 * Server-only exports for QR code generation
 * This file only exports server-side functions to avoid bundling client components
 */

export { getQRAsSVGString } from "./get-qr-as-svg-string";
export { getQRAsPng } from "./get-qr-as-png";
export type { QRProps } from "./types";
export {
  ERROR_LEVEL_MAP,
  DEFAULT_SIZE,
  DEFAULT_LEVEL,
  DEFAULT_BGCOLOR,
  DEFAULT_FGCOLOR,
  DEFAULT_MARGIN,
  QR_LEVELS,
} from "./constants";

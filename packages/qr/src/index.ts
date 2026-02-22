// Client components - only export types to avoid bundling in server routes
export type { QRProps, QRPropsCanvas, QRPropsSVG, ImageSettings, Modules, Excavation } from "./types";

// Re-export client components only when explicitly imported from main index
// This prevents server routes from accidentally importing client code
export { QRCodeSVG } from "./qr-svg";
export { QRCodeCanvas, getQRAsCanvas } from "./qr-canvas";

// Server-side utilities - re-exported for convenience but prefer direct imports
export { getQRAsSVGDataUri } from "./get-qr-as-svg";
export { getQRAsSVGString } from "./get-qr-as-svg-string";
export { generatePath, excavateModules, getImageSettings, convertImageSettingsToPixels } from "./utils";
export {
  ERROR_LEVEL_MAP,
  DEFAULT_SIZE,
  DEFAULT_LEVEL,
  DEFAULT_BGCOLOR,
  DEFAULT_FGCOLOR,
  DEFAULT_MARGIN,
  QR_LEVELS,
} from "./constants";

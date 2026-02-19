export { QRCodeSVG } from "./qr-svg";
export { QRCodeCanvas, getQRAsCanvas } from "./qr-canvas";
export { getQRAsSVGDataUri } from "./get-qr-as-svg";
export { getQRAsSVGString } from "./get-qr-as-svg-string";
export type { QRProps, QRPropsCanvas, QRPropsSVG, ImageSettings, Modules, Excavation } from "./types";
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

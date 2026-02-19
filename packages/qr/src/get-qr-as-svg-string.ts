import qrcodegen from "./codegen";
import {
  DEFAULT_BGCOLOR,
  DEFAULT_FGCOLOR,
  DEFAULT_LEVEL,
  DEFAULT_MARGIN,
  DEFAULT_SIZE,
  ERROR_LEVEL_MAP,
} from "./constants";
import type { QRProps } from "./types";
import { generatePath } from "./utils";

/**
 * Generate QR code as a raw SVG string (no browser APIs needed).
 * Suitable for server-side rendering and raster conversion.
 */
export function getQRAsSVGString(props: Omit<QRProps, "imageSettings" | "style">): string {
  const {
    value,
    size = DEFAULT_SIZE,
    level = DEFAULT_LEVEL,
    bgColor = DEFAULT_BGCOLOR,
    fgColor = DEFAULT_FGCOLOR,
    margin = DEFAULT_MARGIN,
  } = props;

  const ecl = ERROR_LEVEL_MAP[level] ?? qrcodegen.QrCode.Ecc.MEDIUM;
  const cells = qrcodegen.QrCode.encodeText(value, ecl).getModules();
  const numCells = cells.length + margin * 2;
  const fgPath = generatePath(cells, margin);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" height="${size}" width="${size}" viewBox="0 0 ${numCells} ${numCells}">`,
    `<path fill="${bgColor}" d="M0,0 h${numCells}v${numCells}H0z" shapeRendering="crispEdges"></path>`,
    `<path fill="${fgColor}" d="${fgPath}" shapeRendering="crispEdges"></path>`,
    "</svg>",
  ].join("");
}

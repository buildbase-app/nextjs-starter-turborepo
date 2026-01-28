import QRCode from "qrcode";

/**
 * Error correction level for QR codes
 * L - Low (~7% recovery)
 * M - Medium (~15% recovery)
 * Q - Quartile (~25% recovery)
 * H - High (~30% recovery)
 */
export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

/**
 * Output format for QR code generation
 */
export type QROutputFormat = "base64" | "svg" | "dataUrl";

/**
 * Options for QR code generation
 */
export interface QRCodeOptions {
  /** Width/height of the QR code in pixels (default: 200) */
  size?: number;
  /** Error correction level (default: 'M') */
  errorCorrectionLevel?: ErrorCorrectionLevel;
  /** Margin around the QR code in modules (default: 4) */
  margin?: number;
  /** Foreground color in hex format (default: '#000000') */
  color?: string;
  /** Background color in hex format (default: '#FFFFFF') */
  backgroundColor?: string;
  /** Output format (default: 'dataUrl') */
  format?: QROutputFormat;
}

/**
 * Result of QR code generation
 */
export interface QRCodeResult {
  /** The generated QR code data (base64, SVG string, or data URL) */
  data: string;
  /** The format of the output */
  format: QROutputFormat;
  /** Width of the QR code */
  width: number;
  /** Height of the QR code */
  height: number;
}

/**
 * Default options for QR code generation
 */
const DEFAULT_OPTIONS: Required<QRCodeOptions> = {
  size: 200,
  errorCorrectionLevel: "M",
  margin: 4,
  color: "#000000",
  backgroundColor: "#FFFFFF",
  format: "dataUrl",
};

/**
 * Generate a QR code from the given data
 *
 * @param data - The data to encode in the QR code (URL, text, etc.)
 * @param options - Options for QR code generation
 * @returns Promise resolving to the QR code result
 *
 * @example
 * ```ts
 * // Generate a basic QR code as data URL
 * const result = await generateQRCode('https://example.com');
 * console.log(result.data); // 'data:image/png;base64,...'
 *
 * // Generate with custom options
 * const result = await generateQRCode('https://example.com', {
 *   size: 400,
 *   errorCorrectionLevel: 'H',
 *   color: '#0066cc',
 *   format: 'svg'
 * });
 * ```
 */
export async function generateQRCode(data: string, options: QRCodeOptions = {}): Promise<QRCodeResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  if (!data) {
    throw new Error("Data is required for QR code generation");
  }

  const qrOptions = {
    errorCorrectionLevel: opts.errorCorrectionLevel,
    margin: opts.margin,
    width: opts.size,
    color: {
      dark: opts.color,
      light: opts.backgroundColor,
    },
  };

  let result: string;

  switch (opts.format) {
    case "svg":
      result = await QRCode.toString(data, {
        ...qrOptions,
        type: "svg",
      });
      break;
    case "base64":
      result = await QRCode.toDataURL(data, qrOptions);
      // Remove the data URL prefix to get just base64
      result = result.replace(/^data:image\/png;base64,/, "");
      break;
    case "dataUrl":
    default:
      result = await QRCode.toDataURL(data, qrOptions);
      break;
  }

  return {
    data: result,
    format: opts.format,
    width: opts.size,
    height: opts.size,
  };
}

/**
 * Generate a QR code as PNG data URL (convenience function)
 *
 * @param data - The data to encode
 * @param size - Size in pixels (default: 200)
 * @returns Promise resolving to a data URL string
 */
export async function generateQRCodeDataUrl(data: string, size = 200): Promise<string> {
  const result = await generateQRCode(data, { size, format: "dataUrl" });
  return result.data;
}

/**
 * Generate a QR code as SVG string (convenience function)
 *
 * @param data - The data to encode
 * @param size - Size in pixels (default: 200)
 * @returns Promise resolving to an SVG string
 */
export async function generateQRCodeSVG(data: string, size = 200): Promise<string> {
  const result = await generateQRCode(data, { size, format: "svg" });
  return result.data;
}

/**
 * Generate a high-resolution QR code for download
 *
 * @param data - The data to encode
 * @param size - Size in pixels (default: 1024)
 * @param errorCorrectionLevel - Error correction level (default: 'H' for logo support)
 * @returns Promise resolving to QR code result
 */
export async function generateQRCodeHighRes(
  data: string,
  size = 1024,
  errorCorrectionLevel: ErrorCorrectionLevel = "H"
): Promise<QRCodeResult> {
  return generateQRCode(data, {
    size,
    errorCorrectionLevel,
    format: "dataUrl",
  });
}

/**
 * Check if a string is a valid URL
 */
export function isValidUrl(str: string): boolean {
  try {
    const url = new URL(str);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Generate a mailto: URI for email QR codes
 */
export function generateMailtoUri(email: string, subject?: string, body?: string): string {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);

  const queryString = params.toString();
  return `mailto:${email}${queryString ? `?${queryString}` : ""}`;
}

/**
 * Generate a tel: URI for phone QR codes
 */
export function generateTelUri(phoneNumber: string): string {
  // Remove all non-digit characters except leading +
  const cleaned = phoneNumber.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

/**
 * Generate an sms: URI for SMS QR codes
 */
export function generateSmsUri(phoneNumber: string, message?: string): string {
  const cleaned = phoneNumber.replace(/[^\d+]/g, "");
  if (message) {
    return `sms:${cleaned}?body=${encodeURIComponent(message)}`;
  }
  return `sms:${cleaned}`;
}

/**
 * WiFi security type
 */
export type WifiSecurityType = "WPA" | "WEP" | "nopass";

/**
 * Options for WiFi QR code
 */
export interface WifiOptions {
  ssid: string;
  password?: string;
  security?: WifiSecurityType;
  hidden?: boolean;
}

/**
 * Generate a WiFi config string for QR codes
 */
export function generateWifiString(options: WifiOptions): string {
  const { ssid, password, security = "WPA", hidden = false } = options;

  // Escape special characters in SSID and password
  const escapedSsid = ssid.replace(/[\\;,:]/g, "\\$&");
  const escapedPassword = password?.replace(/[\\;,:]/g, "\\$&") || "";

  let result = `WIFI:T:${security};S:${escapedSsid};`;

  if (password && security !== "nopass") {
    result += `P:${escapedPassword};`;
  }

  if (hidden) {
    result += "H:true;";
  }

  result += ";";
  return result;
}

/**
 * vCard contact info
 */
export interface VCardOptions {
  name: string;
  phone?: string;
  email?: string;
  company?: string;
  title?: string;
  website?: string;
  address?: string;
}

/**
 * Generate a vCard 3.0 string for contact QR codes
 */
export function generateVCard(options: VCardOptions): string {
  const lines: string[] = ["BEGIN:VCARD", "VERSION:3.0", `FN:${options.name}`];

  if (options.phone) {
    lines.push(`TEL:${options.phone}`);
  }
  if (options.email) {
    lines.push(`EMAIL:${options.email}`);
  }
  if (options.company) {
    lines.push(`ORG:${options.company}`);
  }
  if (options.title) {
    lines.push(`TITLE:${options.title}`);
  }
  if (options.website) {
    lines.push(`URL:${options.website}`);
  }
  if (options.address) {
    lines.push(`ADR:;;${options.address};;;;`);
  }

  lines.push("END:VCARD");
  return lines.join("\n");
}

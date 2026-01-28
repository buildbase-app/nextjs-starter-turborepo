# @cms/qr-generator

QR code generation utilities for the CMS monorepo.

## Installation

This package is internal to the monorepo. Import it using:

```ts
import { generateQRCode } from "@cms/qr-generator";
```

## Usage

### Basic QR Code Generation

```ts
import { generateQRCode } from "@cms/qr-generator";

// Generate a basic QR code
const result = await generateQRCode("https://example.com");
console.log(result.data); // data:image/png;base64,...

// With custom options
const result = await generateQRCode("https://example.com", {
  size: 400,
  errorCorrectionLevel: "H",
  color: "#0066cc",
  backgroundColor: "#ffffff",
  format: "svg",
});
```

### Convenience Functions

```ts
import {
  generateQRCodeDataUrl,
  generateQRCodeSVG,
  generateQRCodeHighRes,
} from "@cms/qr-generator";

// Quick data URL generation
const dataUrl = await generateQRCodeDataUrl("https://example.com", 300);

// SVG generation
const svg = await generateQRCodeSVG("https://example.com", 300);

// High-res for downloads (default 1024px, H error correction)
const highRes = await generateQRCodeHighRes("https://example.com");
```

### URI Generators

```ts
import {
  generateMailtoUri,
  generateTelUri,
  generateSmsUri,
  generateWifiString,
  generateVCard,
} from "@cms/qr-generator";

// Email
const mailtoUri = generateMailtoUri("test@example.com", "Subject", "Body");

// Phone
const telUri = generateTelUri("+1234567890");

// SMS
const smsUri = generateSmsUri("+1234567890", "Hello!");

// WiFi
const wifiString = generateWifiString({
  ssid: "MyNetwork",
  password: "secret123",
  security: "WPA",
});

// vCard
const vcard = generateVCard({
  name: "John Doe",
  phone: "+1234567890",
  email: "john@example.com",
  company: "Acme Inc",
});
```

## Options

| Option                 | Type                             | Default     | Description            |
| ---------------------- | -------------------------------- | ----------- | ---------------------- |
| `size`                 | `number`                         | `200`       | Width/height in pixels |
| `errorCorrectionLevel` | `'L' \| 'M' \| 'Q' \| 'H'`       | `'M'`       | Error correction level |
| `margin`               | `number`                         | `4`         | Margin in modules      |
| `color`                | `string`                         | `'#000000'` | Foreground color (hex) |
| `backgroundColor`      | `string`                         | `'#FFFFFF'` | Background color (hex) |
| `format`               | `'base64' \| 'svg' \| 'dataUrl'` | `'dataUrl'` | Output format          |

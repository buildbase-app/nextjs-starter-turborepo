"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import {
  generateQRCodeDataUrl,
  generateQRCodeHighRes,
  generateMailtoUri,
  isValidUrl,
} from "@cms/qr-generator";
import { QRTypeTabs, QRType, useQRType } from "./QRTypeTabs";

/**
 * Custom hook for debouncing a value
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

const MAX_TEXT_LENGTH = 500;

function QRGeneratorFormContent() {
  const currentType = useQRType();
  const [qrType, setQRType] = useState<QRType>(currentType);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Sync type from URL params
  useEffect(() => {
    setQRType(currentType);
  }, [currentType]);

  // Debounce inputs by 300ms
  const debouncedUrl = useDebounce(url, 300);
  const debouncedText = useDebounce(text, 300);
  const debouncedEmail = useDebounce(email, 300);
  const debouncedEmailSubject = useDebounce(emailSubject, 300);
  const debouncedEmailBody = useDebounce(emailBody, 300);

  // Email validation helper
  const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Get current data based on type
  const getCurrentData = useCallback((): string => {
    switch (qrType) {
      case "url":
        return debouncedUrl;
      case "text":
        return debouncedText;
      case "email":
        if (!debouncedEmail) return "";
        return generateMailtoUri(debouncedEmail, debouncedEmailSubject, debouncedEmailBody);
      default:
        return "";
    }
  }, [qrType, debouncedUrl, debouncedText, debouncedEmail, debouncedEmailSubject, debouncedEmailBody]);

  // Generate QR code
  const generateQR = useCallback(async (data: string) => {
    setError(null);

    if (!data.trim()) {
      setQrCode(null);
      return;
    }

    // Validate based on type
    if (qrType === "url" && !isValidUrl(data)) {
      setError("Please enter a valid URL (e.g., https://example.com)");
      setQrCode(null);
      return;
    }

    if (qrType === "email" && !isValidEmail(debouncedEmail)) {
      setError("Please enter a valid email address");
      setQrCode(null);
      return;
    }

    setIsGenerating(true);
    try {
      const dataUrl = await generateQRCodeDataUrl(data, 200);
      setQrCode(dataUrl);
    } catch (err) {
      setError("Failed to generate QR code. Please try again.");
      setQrCode(null);
    } finally {
      setIsGenerating(false);
    }
  }, [qrType, debouncedEmail]);

  // Effect to generate QR code when data changes
  useEffect(() => {
    const data = getCurrentData();
    if (["url", "text", "email"].includes(qrType)) {
      generateQR(data);
    }
  }, [getCurrentData, generateQR, qrType]);

  // Download QR code as high-resolution PNG
  const handleDownloadPNG = useCallback(async () => {
    const data = getCurrentData();
    if (!data) return;
    if (qrType === "url" && !isValidUrl(data)) return;

    setIsDownloading(true);
    try {
      const result = await generateQRCodeHighRes(data, 1024);
      const link = document.createElement("a");
      link.href = result.data;
      link.download = "qrcode.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Failed to download QR code:", err);
    } finally {
      setIsDownloading(false);
    }
  }, [getCurrentData, qrType]);

  // Render input based on QR type
  const renderInput = () => {
    switch (qrType) {
      case "url":
        return (
          <div>
            <label htmlFor="url-input" className="block text-sm font-medium mb-2">
              Enter URL
            </label>
            <input
              id="url-input"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              aria-describedby={error ? "url-error" : undefined}
            />
            {error && (
              <p id="url-error" className="mt-2 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        );
      case "text":
        return (
          <div>
            <label htmlFor="text-input" className="block text-sm font-medium mb-2">
              Enter Text
            </label>
            <textarea
              id="text-input"
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT_LENGTH))}
              placeholder="Enter your text here..."
              rows={5}
              maxLength={MAX_TEXT_LENGTH}
              className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
            />
            <p className="mt-2 text-xs text-muted-foreground text-right">
              {text.length}/{MAX_TEXT_LENGTH} characters
            </p>
          </div>
        );
      case "email":
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="email-input" className="block text-sm font-medium mb-2">
                Email Address <span className="text-destructive">*</span>
              </label>
              <input
                id="email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
              {error && email && (
                <p className="mt-2 text-sm text-destructive">{error}</p>
              )}
            </div>
            <div>
              <label htmlFor="email-subject" className="block text-sm font-medium mb-2">
                Subject <span className="text-muted-foreground text-xs">(optional)</span>
              </label>
              <input
                id="email-subject"
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                placeholder="Email subject"
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label htmlFor="email-body" className="block text-sm font-medium mb-2">
                Body <span className="text-muted-foreground text-xs">(optional)</span>
              </label>
              <textarea
                id="email-body"
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                placeholder="Email body text..."
                rows={3}
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
              />
            </div>
          </div>
        );
      default:
        return (
          <div className="p-4 border border-dashed border-muted-foreground/30 rounded-lg text-center">
            <p className="text-muted-foreground">
              {qrType.charAt(0).toUpperCase() + qrType.slice(1)} QR codes coming soon...
            </p>
          </div>
        );
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* QR Type Tabs */}
      <div className="mb-8">
        <QRTypeTabs activeType={qrType} onTypeChange={setQRType} />
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {/* Input Section */}
        <div className="space-y-4">{renderInput()}</div>

        {/* Preview Section */}
        <div className="flex flex-col items-center justify-center">
          <div className="w-[200px] h-[200px] border border-border rounded-lg flex items-center justify-center bg-white">
            {isGenerating ? (
              <div className="animate-pulse text-muted-foreground">
                Generating...
              </div>
            ) : qrCode ? (
              <img
                src={qrCode}
                alt="Generated QR Code"
                width={200}
                height={200}
                className="rounded"
              />
            ) : (
              <div className="text-center p-4">
                <div className="w-16 h-16 mx-auto mb-2 border-2 border-dashed border-muted-foreground/30 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-muted-foreground/50"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h2M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                    />
                  </svg>
                </div>
                <p className="text-sm text-muted-foreground">
                  Enter data to generate QR code
                </p>
              </div>
            )}
          </div>
          {qrCode && (
            <p className="mt-2 text-xs text-muted-foreground">200 × 200 px</p>
          )}

          {/* Download Button */}
          <button
            onClick={handleDownloadPNG}
            disabled={!qrCode || isDownloading}
            className="mt-4 px-6 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isDownloading ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Downloading...
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download PNG
              </>
            )}
          </button>
          {qrCode && (
            <p className="mt-1 text-xs text-muted-foreground">
              High resolution: 1024 × 1024 px
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// Wrapper with Suspense for useSearchParams
export function QRGeneratorForm() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-2xl mx-auto animate-pulse">
          <div className="h-12 bg-muted rounded-lg mb-8" />
          <div className="grid gap-8 md:grid-cols-2">
            <div className="h-32 bg-muted rounded-lg" />
            <div className="h-[200px] bg-muted rounded-lg" />
          </div>
        </div>
      }
    >
      <QRGeneratorFormContent />
    </Suspense>
  );
}

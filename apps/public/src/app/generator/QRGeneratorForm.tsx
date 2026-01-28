"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import {
  generateQRCode,
  generateMailtoUri,
  generateTelUri,
  generateSmsUri,
  generateVCard,
  generateWifiString,
  isValidUrl,
  type WifiSecurityType,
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
  const [phone, setPhone] = useState("");
  const [smsPhone, setSmsPhone] = useState("");
  const [smsMessage, setSmsMessage] = useState("");
  const [vcardName, setVcardName] = useState("");
  const [vcardPhone, setVcardPhone] = useState("");
  const [vcardEmail, setVcardEmail] = useState("");
  const [vcardCompany, setVcardCompany] = useState("");
  const [vcardTitle, setVcardTitle] = useState("");
  const [vcardWebsite, setVcardWebsite] = useState("");
  const [vcardAddress, setVcardAddress] = useState("");
  const [wifiSsid, setWifiSsid] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [wifiSecurity, setWifiSecurity] = useState<WifiSecurityType>("WPA");
  const [wifiHidden, setWifiHidden] = useState(false);
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  const [appStoreUrl, setAppStoreUrl] = useState("");
  const [appStoreType, setAppStoreType] = useState<"ios" | "android">("ios");
  const [foregroundColor, setForegroundColor] = useState("#000000");
  const [backgroundColor, setBackgroundColor] = useState("#FFFFFF");
  const [downloadSize, setDownloadSize] = useState(1024);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Sync type from URL params
  useEffect(() => {
    setQRType(currentType);
  }, [currentType]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only trigger if not typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const isMod = e.metaKey || e.ctrlKey;

      if (isMod && e.key === "s" && !e.shiftKey) {
        e.preventDefault();
        if (qrCode && !isDownloading) {
          handleDownloadPNG();
        }
      } else if (isMod && e.key === "s" && e.shiftKey) {
        e.preventDefault();
        if (qrCode && !isDownloading) {
          handleDownloadSVG();
        }
      } else if (isMod && e.key === "c" && !e.shiftKey) {
        e.preventDefault();
        if (qrCode) {
          handleCopyToClipboard();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [qrCode, isDownloading, handleDownloadPNG, handleDownloadSVG, handleCopyToClipboard]);

  // Debounce inputs by 300ms
  const debouncedUrl = useDebounce(url, 300);
  const debouncedText = useDebounce(text, 300);
  const debouncedEmail = useDebounce(email, 300);
  const debouncedEmailSubject = useDebounce(emailSubject, 300);
  const debouncedEmailBody = useDebounce(emailBody, 300);
  const debouncedPhone = useDebounce(phone, 300);
  const debouncedSmsPhone = useDebounce(smsPhone, 300);
  const debouncedSmsMessage = useDebounce(smsMessage, 300);
  const debouncedVcardName = useDebounce(vcardName, 300);
  const debouncedVcardPhone = useDebounce(vcardPhone, 300);
  const debouncedVcardEmail = useDebounce(vcardEmail, 300);
  const debouncedVcardCompany = useDebounce(vcardCompany, 300);
  const debouncedVcardTitle = useDebounce(vcardTitle, 300);
  const debouncedVcardWebsite = useDebounce(vcardWebsite, 300);
  const debouncedVcardAddress = useDebounce(vcardAddress, 300);
  const debouncedWifiSsid = useDebounce(wifiSsid, 300);
  const debouncedWifiPassword = useDebounce(wifiPassword, 300);
  const debouncedAppStoreUrl = useDebounce(appStoreUrl, 300);

  // Email validation helper
  const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // App Store URL validation
  const isValidAppStoreUrl = (url: string, type: "ios" | "android"): boolean => {
    if (type === "ios") {
      return url.includes("apps.apple.com") || url.includes("itunes.apple.com");
    }
    return url.includes("play.google.com");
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
      case "phone":
        if (!debouncedPhone) return "";
        return generateTelUri(debouncedPhone);
      case "sms":
        if (!debouncedSmsPhone) return "";
        return generateSmsUri(debouncedSmsPhone, debouncedSmsMessage);
      case "vcard":
        if (!debouncedVcardName) return "";
        return generateVCard({
          name: debouncedVcardName,
          phone: debouncedVcardPhone || undefined,
          email: debouncedVcardEmail || undefined,
          company: debouncedVcardCompany || undefined,
          title: debouncedVcardTitle || undefined,
          website: debouncedVcardWebsite || undefined,
          address: debouncedVcardAddress || undefined,
        });
      case "wifi":
        if (!debouncedWifiSsid) return "";
        return generateWifiString({
          ssid: debouncedWifiSsid,
          password: debouncedWifiPassword || undefined,
          security: wifiSecurity,
          hidden: wifiHidden,
        });
      case "appstore":
        return debouncedAppStoreUrl;
      default:
        return "";
    }
  }, [qrType, debouncedUrl, debouncedText, debouncedEmail, debouncedEmailSubject, debouncedEmailBody, debouncedPhone, debouncedSmsPhone, debouncedSmsMessage, debouncedVcardName, debouncedVcardPhone, debouncedVcardEmail, debouncedVcardCompany, debouncedVcardTitle, debouncedVcardWebsite, debouncedVcardAddress, debouncedWifiSsid, debouncedWifiPassword, wifiSecurity, wifiHidden, debouncedAppStoreUrl]);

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

    if (qrType === "appstore" && !isValidAppStoreUrl(data, appStoreType)) {
      setError(
        appStoreType === "ios"
          ? "Please enter a valid App Store URL (apps.apple.com)"
          : "Please enter a valid Play Store URL (play.google.com)"
      );
      setQrCode(null);
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateQRCode(data, {
        size: 200,
        color: foregroundColor,
        backgroundColor: backgroundColor,
        format: "dataUrl",
      });
      setQrCode(result.data);
    } catch (err) {
      setError("Failed to generate QR code. Please try again.");
      setQrCode(null);
    } finally {
      setIsGenerating(false);
    }
  }, [qrType, debouncedEmail, appStoreType, foregroundColor, backgroundColor]);

  // Effect to generate QR code when data changes
  useEffect(() => {
    const data = getCurrentData();
    if (["url", "text", "email", "phone", "sms", "vcard", "wifi", "appstore"].includes(qrType)) {
      generateQR(data);
    }
  }, [getCurrentData, generateQR, qrType, foregroundColor, backgroundColor]);

  // Download QR code as high-resolution PNG
  const handleDownloadPNG = useCallback(async () => {
    const data = getCurrentData();
    if (!data) return;
    if (qrType === "url" && !isValidUrl(data)) return;

    setIsDownloading(true);
    try {
      const result = await generateQRCode(data, {
        size: downloadSize,
        color: foregroundColor,
        backgroundColor: backgroundColor,
        errorCorrectionLevel: "H",
        format: "dataUrl",
      });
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
  }, [getCurrentData, qrType, foregroundColor, backgroundColor, downloadSize]);

  // Copy QR code to clipboard
  const handleCopyToClipboard = useCallback(async () => {
    if (!qrCode) return;

    try {
      // Convert data URL to blob
      const response = await fetch(qrCode);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }, [qrCode]);

  // Download QR code as SVG
  const handleDownloadSVG = useCallback(async () => {
    const data = getCurrentData();
    if (!data) return;
    if (qrType === "url" && !isValidUrl(data)) return;

    setIsDownloading(true);
    try {
      const result = await generateQRCode(data, {
        size: 200,
        color: foregroundColor,
        backgroundColor: backgroundColor,
        format: "svg",
      });
      const blob = new Blob([result.data], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "qrcode.svg";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download SVG:", err);
    } finally {
      setIsDownloading(false);
    }
  }, [getCurrentData, qrType, foregroundColor, backgroundColor]);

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
      case "phone":
        return (
          <div>
            <label htmlFor="phone-input" className="block text-sm font-medium mb-2">
              Phone Number
            </label>
            <input
              id="phone-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 234 567 8900"
              className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Include country code for international numbers
            </p>
          </div>
        );
      case "sms":
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="sms-phone" className="block text-sm font-medium mb-2">
                Phone Number <span className="text-destructive">*</span>
              </label>
              <input
                id="sms-phone"
                type="tel"
                value={smsPhone}
                onChange={(e) => setSmsPhone(e.target.value)}
                placeholder="+1 234 567 8900"
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label htmlFor="sms-message" className="block text-sm font-medium mb-2">
                Message <span className="text-muted-foreground text-xs">(optional, max 160 chars)</span>
              </label>
              <textarea
                id="sms-message"
                value={smsMessage}
                onChange={(e) => setSmsMessage(e.target.value.slice(0, 160))}
                placeholder="Pre-filled message..."
                rows={3}
                maxLength={160}
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
              />
              <p className="mt-1 text-xs text-muted-foreground text-right">
                {smsMessage.length}/160 characters
              </p>
            </div>
          </div>
        );
      case "vcard":
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="vcard-name" className="block text-sm font-medium mb-1">
                Name <span className="text-destructive">*</span>
              </label>
              <input
                id="vcard-name"
                type="text"
                value={vcardName}
                onChange={(e) => setVcardName(e.target.value)}
                placeholder="John Doe"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="vcard-phone" className="block text-sm font-medium mb-1">Phone</label>
                <input
                  id="vcard-phone"
                  type="tel"
                  value={vcardPhone}
                  onChange={(e) => setVcardPhone(e.target.value)}
                  placeholder="+1 234 567 8900"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
                />
              </div>
              <div>
                <label htmlFor="vcard-email" className="block text-sm font-medium mb-1">Email</label>
                <input
                  id="vcard-email"
                  type="email"
                  value={vcardEmail}
                  onChange={(e) => setVcardEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="vcard-company" className="block text-sm font-medium mb-1">Company</label>
                <input
                  id="vcard-company"
                  type="text"
                  value={vcardCompany}
                  onChange={(e) => setVcardCompany(e.target.value)}
                  placeholder="Acme Inc"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
                />
              </div>
              <div>
                <label htmlFor="vcard-title" className="block text-sm font-medium mb-1">Title</label>
                <input
                  id="vcard-title"
                  type="text"
                  value={vcardTitle}
                  onChange={(e) => setVcardTitle(e.target.value)}
                  placeholder="Software Engineer"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="vcard-website" className="block text-sm font-medium mb-1">Website</label>
              <input
                id="vcard-website"
                type="url"
                value={vcardWebsite}
                onChange={(e) => setVcardWebsite(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
              />
            </div>
            <div>
              <label htmlFor="vcard-address" className="block text-sm font-medium mb-1">Address</label>
              <input
                id="vcard-address"
                type="text"
                value={vcardAddress}
                onChange={(e) => setVcardAddress(e.target.value)}
                placeholder="123 Main St, City, Country"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
              />
            </div>
          </div>
        );
      case "appstore":
        return (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-3">Store Type</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAppStoreType("ios")}
                  className={`flex-1 px-4 py-2 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    appStoreType === "ios"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                  </svg>
                  iOS
                </button>
                <button
                  type="button"
                  onClick={() => setAppStoreType("android")}
                  className={`flex-1 px-4 py-2 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    appStoreType === "android"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24c-1.43-.59-3.02-.91-4.47-.91-1.44 0-3.03.32-4.47.91L5.65 5.67c-.19-.29-.54-.39-.83-.22-.31.17-.43.54-.26.85L6.4 9.48C2.97 11.25 .76 14.6 0 18.48h24c-.76-3.88-2.97-7.23-6.4-9z"/>
                  </svg>
                  Android
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="appstore-url" className="block text-sm font-medium mb-2">
                App URL <span className="text-destructive">*</span>
              </label>
              <input
                id="appstore-url"
                type="url"
                value={appStoreUrl}
                onChange={(e) => setAppStoreUrl(e.target.value)}
                placeholder={
                  appStoreType === "ios"
                    ? "https://apps.apple.com/app/..."
                    : "https://play.google.com/store/apps/..."
                }
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
              {error && appStoreUrl && (
                <p className="mt-2 text-sm text-destructive">{error}</p>
              )}
            </div>
          </div>
        );
      case "wifi":
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="wifi-ssid" className="block text-sm font-medium mb-2">
                Network Name (SSID) <span className="text-destructive">*</span>
              </label>
              <input
                id="wifi-ssid"
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                placeholder="MyWiFiNetwork"
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label htmlFor="wifi-password" className="block text-sm font-medium mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="wifi-password"
                  type={showWifiPassword ? "text" : "password"}
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  placeholder="WiFi password"
                  className="w-full px-4 py-3 pr-12 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowWifiPassword(!showWifiPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showWifiPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="wifi-security" className="block text-sm font-medium mb-2">
                Security Type
              </label>
              <select
                id="wifi-security"
                value={wifiSecurity}
                onChange={(e) => setWifiSecurity(e.target.value as WifiSecurityType)}
                className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              >
                <option value="WPA">WPA/WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="wifi-hidden"
                type="checkbox"
                checked={wifiHidden}
                onChange={(e) => setWifiHidden(e.target.checked)}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
              <label htmlFor="wifi-hidden" className="text-sm">
                Hidden Network
              </label>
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
        <div className="space-y-4">
          {renderInput()}

          {/* Customization Options */}
          <div className="pt-4 border-t border-border space-y-4">
            <div>
              <p className="text-sm font-medium mb-3">Colors</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fg-color" className="block text-xs text-muted-foreground mb-1">
                    Foreground
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="fg-color"
                      type="color"
                      value={foregroundColor}
                      onChange={(e) => setForegroundColor(e.target.value)}
                      className="w-8 h-8 rounded border border-border cursor-pointer"
                    />
                    <input
                      type="text"
                      value={foregroundColor}
                      onChange={(e) => setForegroundColor(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs border border-border rounded bg-background uppercase"
                      maxLength={7}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="bg-color" className="block text-xs text-muted-foreground mb-1">
                    Background
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="bg-color"
                      type="color"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="w-8 h-8 rounded border border-border cursor-pointer"
                    />
                    <input
                      type="text"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs border border-border rounded bg-background uppercase"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div>
              <label htmlFor="download-size" className="block text-sm font-medium mb-2">
                Download Size
              </label>
              <select
                id="download-size"
                value={downloadSize}
                onChange={(e) => setDownloadSize(Number(e.target.value))}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm"
              >
                <option value={256}>Small (256px)</option>
                <option value={512}>Medium (512px)</option>
                <option value={1024}>Large (1024px)</option>
                <option value={2048}>XL (2048px)</option>
              </select>
            </div>
          </div>
        </div>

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

          {/* Download & Copy Buttons - Touch-friendly on mobile */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleDownloadPNG}
              disabled={!qrCode || isDownloading}
              title="Download PNG (Ctrl/Cmd + S)"
              className="flex-1 px-3 py-3 bg-primary text-primary-foreground rounded-lg font-medium transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-sm min-h-[44px]"
            >
              {isDownloading ? (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              )}
              PNG
            </button>
            <button
              onClick={handleDownloadSVG}
              disabled={!qrCode || isDownloading}
              title="Download SVG (Ctrl/Cmd + Shift + S)"
              className="flex-1 px-3 py-3 border border-border text-foreground rounded-lg font-medium transition-all hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-sm min-h-[44px]"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              SVG
            </button>
            <button
              onClick={handleCopyToClipboard}
              disabled={!qrCode}
              title="Copy to clipboard (Ctrl/Cmd + C)"
              className="flex-1 px-3 py-3 border border-border text-foreground rounded-lg font-medium transition-all hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-sm min-h-[44px]"
            >
              {copySuccess ? (
                <>
                  <svg className="h-4 w-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy
                </>
              )}
            </button>
          </div>
          {qrCode && (
            <p className="mt-1 text-xs text-muted-foreground text-center">
              PNG: {downloadSize}px • SVG: Scalable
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

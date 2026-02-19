"use client";

import { useState, useCallback } from "react";
import { QRCodeSVG } from "@cms/qr/svg";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@cms/ui/dialog";

interface QRCodeModalProps {
  shortLink: string;
  isOpen: boolean;
  onClose: () => void;
}

const SIZE_OPTIONS = [256, 512, 1024] as const;
const LEVEL_OPTIONS = ["L", "M", "Q", "H"] as const;

export function QRCodeModal({ shortLink, isOpen, onClose }: QRCodeModalProps) {
  const [size, setSize] = useState(512);
  const [fgColor, setFgColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [level, setLevel] = useState("Q");

  const qrUrl = `${shortLink}?qr=1`;

  const handleDownload = useCallback(() => {
    const svgElement = document.querySelector("[data-qr-modal-svg] svg");
    if (!svgElement) {
      return;
    }

    const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
    clonedSvg.setAttribute("width", String(size));
    clonedSvg.setAttribute("height", String(size));

    const svgData = new XMLSerializer().serializeToString(clonedSvg);
    const blob = new Blob([svgData], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = url;
    const slug = shortLink.split("/").pop() || "qrcode";
    anchor.download = `qr-${slug}.svg`;
    anchor.click();

    URL.revokeObjectURL(url);
  }, [shortLink, size]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
    } catch {
      // Fallback: silently fail if clipboard is unavailable
    }
  }, [qrUrl]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code</DialogTitle>
          <DialogDescription>
            Customize and download the QR code for your link.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center py-4" data-qr-modal-svg>
          <QRCodeSVG
            value={qrUrl}
            size={Math.min(size, 300)}
            fgColor={fgColor}
            bgColor={bgColor}
            level={level}
            margin={2}
          />
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Size</label>
            <div className="flex gap-2 mt-1">
              {SIZE_OPTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${
                    size === s
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-accent border-input"
                  }`}
                >
                  {s}px
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-6">
            <div>
              <label className="text-sm font-medium">Foreground</label>
              <input
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="block mt-1 w-10 h-8 cursor-pointer rounded border border-input"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Background</label>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="block mt-1 w-10 h-8 cursor-pointer rounded border border-input"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Error Correction</label>
            <div className="flex gap-2 mt-1">
              {LEVEL_OPTIONS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLevel(l)}
                  className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${
                    level === l
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-accent border-input"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-4 py-2 border border-input rounded-lg text-sm font-medium hover:bg-accent transition-colors"
          >
            Copy Link
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Download SVG
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

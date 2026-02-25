"use client";

import React, { useState, useEffect } from "react";
import { Monitor, Smartphone, Copy, Check } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";

interface PreviewModeProps {
  html: string;
  variables?: Record<string, unknown>;
  subject?: string;
  templateName?: string;
}

type ViewMode = "desktop" | "mobile";

const DESKTOP_WIDTH = 600;
const MOBILE_WIDTH = 375;

export const PreviewMode: React.FC<PreviewModeProps> = ({
  html,
  variables = {},
  subject,
  templateName,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>("desktop");
  const [renderedHtml, setRenderedHtml] = useState<string>(html);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Render template with variables via API
  useEffect(() => {
    const render = async () => {
      if (!html) return;

      setIsLoading(true);
      try {
        const response = await fetch("/api/email/render", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ html, variables }),
        });

        if (!response.ok) {
          throw new Error("Failed to render email");
        }

        const data = await response.json();
        setRenderedHtml(data.html);
      } catch (error) {
        console.error("Render error:", error);
        setRenderedHtml(html); // Fallback to original if render fails
      } finally {
        setIsLoading(false);
      }
    };

    render();
  }, [html, variables]);

  const handleCopyHtml = () => {
    navigator.clipboard.writeText(renderedHtml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const containerWidth = viewMode === "mobile" ? MOBILE_WIDTH : DESKTOP_WIDTH;

  return (
    <div className="space-y-4">
      {/* Header with toggle */}
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h3 className="font-semibold">{templateName || "Email Preview"}</h3>
          {subject && <p className="text-sm text-muted-foreground">Subject: {subject}</p>}
        </div>
        <div className="flex items-center gap-2">
          {/* Copy to clipboard */}
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopyHtml}
            className="gap-2"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy HTML
              </>
            )}
          </Button>

          {/* View mode toggle */}
          <div className="flex items-center gap-1 rounded-md border bg-muted/50 p-1">
            <Button
              size="sm"
              variant={viewMode === "desktop" ? "default" : "ghost"}
              onClick={() => setViewMode("desktop")}
              className="gap-2"
              title="Desktop (600px)"
            >
              <Monitor className="h-4 w-4" />
              <span className="hidden sm:inline">Desktop</span>
            </Button>
            <Button
              size="sm"
              variant={viewMode === "mobile" ? "default" : "ghost"}
              onClick={() => setViewMode("mobile")}
              className="gap-2"
              title="Mobile (375px)"
            >
              <Smartphone className="h-4 w-4" />
              <span className="hidden sm:inline">Mobile</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Preview container */}
      <div className="flex justify-center bg-muted/30 py-8">
        <div
          className="relative overflow-hidden rounded-lg border bg-white shadow-lg transition-all"
          style={{ width: `${containerWidth}px` }}
        >
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-10">
              <div className="text-sm font-medium">Rendering...</div>
            </div>
          )}

          {/* Sandboxed iframe for rendered HTML */}
          <iframe
            className="w-full border-0"
            style={{ minHeight: "600px" }}
            srcDoc={renderedHtml}
            title={`Email preview - ${viewMode} view`}
            sandbox={{
              scripts: false,
              plugins: false,
              topNavigation: false,
              forms: false,
              pointerLock: false,
              popups: false,
            }}
          />
        </div>
      </div>

      {/* View dimensions info */}
      <div className="flex items-center justify-between border-t pt-4">
        <Badge variant="secondary" className="text-xs">
          {viewMode === "desktop" ? "Desktop" : "Mobile"} • {containerWidth}px wide
        </Badge>
        <p className="text-xs text-muted-foreground">
          {viewMode === "desktop"
            ? "Optimal for desktop email clients (Outlook, Gmail)"
            : "Optimal for mobile devices (iPhone, Android)"}
        </p>
      </div>
    </div>
  );
};

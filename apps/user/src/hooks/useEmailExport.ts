import { useState, useCallback } from "react";
import type { EmailNode } from "@/types/email-editor";

interface ExportOptions {
  nodes: EmailNode[];
  fileName?: string;
}

interface ExportResult {
  html: string;
  fileName: string;
}

/**
 * Hook for exporting email as HTML
 * - Calls /api/export/render to render EmailNode → HTML
 * - Provides download and copy-to-clipboard functions
 */
export function useEmailExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportToHtml = useCallback(async (options: ExportOptions): Promise<ExportResult | null> => {
    setIsExporting(true);
    setError(null);

    try {
      const response = await fetch("/api/export/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodes: options.nodes,
          fileName: options.fileName || "email.html",
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Export failed with status ${response.status}`);
      }

      const data: ExportResult = await response.json();
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to export email";
      setError(message);
      console.error("[useEmailExport] Error:", message);
      return null;
    } finally {
      setIsExporting(false);
    }
  }, []);

  /**
   * Download HTML as file
   */
  const downloadHtml = useCallback(
    async (options: ExportOptions) => {
      const result = await exportToHtml(options);
      if (!result) return false;

      try {
        const blob = new Blob([result.html], { type: "text/html;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = result.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to download";
        setError(message);
        console.error("[useEmailExport] Download error:", message);
        return false;
      }
    },
    [exportToHtml]
  );

  /**
   * Copy HTML to clipboard
   */
  const copyToClipboard = useCallback(
    async (options: ExportOptions) => {
      const result = await exportToHtml(options);
      if (!result) return false;

      try {
        await navigator.clipboard.writeText(result.html);
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to copy to clipboard";
        setError(message);
        console.error("[useEmailExport] Copy error:", message);
        return false;
      }
    },
    [exportToHtml]
  );

  return {
    isExporting,
    error,
    exportToHtml,
    downloadHtml,
    copyToClipboard,
  };
}

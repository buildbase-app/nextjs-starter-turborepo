"use client";

import { useCallback } from "react";
import { ArrowLeft, Copy, ExternalLink, Lock, Clock, Archive, QrCode } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ILink } from "@/services/shortlink";

interface LinkDetailHeaderProps {
  link: ILink;
  onEdit: () => void;
  onQrCode: () => void;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function LinkDetailHeader({ link, onEdit, onQrCode }: LinkDetailHeaderProps) {
  const router = useRouter();

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(link.shortLink);
      toast.success("Short URL copied");
    } catch {
      toast.error("Failed to copy");
    }
  }, [link.shortLink]);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => router.push("/links")}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to links
      </button>

      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="font-mono text-xl font-semibold text-gray-900">{link.shortLink}</h1>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              title="Copy short URL"
            >
              <Copy className="h-4 w-4" />
            </button>

            {/* Status badges */}
            {link.password && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                <Lock className="h-3 w-3" />
                Password
              </span>
            )}
            {link.expiresAt && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">
                <Clock className="h-3 w-3" />
                Expires {formatDate(link.expiresAt)}
              </span>
            )}
            {link.archived && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                <Archive className="h-3 w-3" />
                Archived
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-sm text-gray-500">
            <ExternalLink className="h-3.5 w-3.5" />
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-700 hover:underline"
            >
              {link.url}
            </a>
          </div>

          {/* Tags */}
          {link.tags && link.tags.length > 0 && (
            <div className="flex items-center gap-1 pt-1">
              {link.tags.map(tag => (
                <span
                  key={tag.id}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: tag.color ? `${tag.color}20` : "#e5e7eb",
                    color: tag.color || "#6b7280",
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tag.color || "#6b7280" }} />
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onQrCode}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <QrCode className="h-4 w-4" />
            QR Code
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Edit Link
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex gap-6 rounded-lg border bg-gray-50/50 px-4 py-3">
        <div>
          <p className="text-xs text-gray-500">Total Clicks</p>
          <p className="text-lg font-semibold">{link.clicks.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Created</p>
          <p className="text-lg font-semibold">{formatDate(link.createdAt)}</p>
        </div>
        {link.lastClickedAt && (
          <div>
            <p className="text-xs text-gray-500">Last Clicked</p>
            <p className="text-lg font-semibold">{formatDate(link.lastClickedAt)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

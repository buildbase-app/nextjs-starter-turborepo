"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  MoreHorizontal,
  Pencil,
  Trash2,
  QrCode,
  Archive,
  ArchiveRestore,
  ExternalLink,
  Lock,
  Globe,
  Smartphone,
  Clock,
  MousePointerClick,
  CopyPlus,
  ArrowRightLeft,
} from "lucide-react";
import { toast } from "sonner";
import type { ILink } from "@/services/shortlink";
import { useDeleteLink, useDuplicateLink, useUpdateLink } from "@/hooks/use-shortlinks";

interface LinkCardProps {
  link: ILink;
  index?: number;
  selected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
  onEdit?: (link: ILink) => void;
  onQrCode?: (link: ILink) => void;
  onTransfer?: (link: ILink) => void;
}

function truncateUrl(url: string, max = 50): string {
  if (url.length <= max) return url;
  return url.slice(0, max) + "...";
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatClicks(clicks: number): string {
  if (clicks >= 1000000) return `${(clicks / 1000000).toFixed(1)}M`;
  if (clicks >= 1000) return `${(clicks / 1000).toFixed(1)}K`;
  return String(clicks);
}

export function LinkCard({ link, selected, onSelect, onEdit, onQrCode, onTransfer }: LinkCardProps) {
  const router = useRouter();
  const deleteLink = useDeleteLink();
  const duplicateLink = useDuplicateLink();
  const updateLink = useUpdateLink();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleCopyShortUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(link.shortLink);
      toast.success("Short URL copied to clipboard");
    } catch {
      toast.error("Failed to copy URL");
    }
  }, [link.shortLink]);

  const handleDuplicate = useCallback(() => {
    duplicateLink.mutate(link.id, {
      onSuccess: () => toast.success("Link duplicated"),
      onError: () => toast.error("Failed to duplicate link"),
    });
    setIsMenuOpen(false);
  }, [duplicateLink, link.id]);

  const handleArchiveToggle = useCallback(() => {
    updateLink.mutate(
      { id: link.id, archived: !link.archived },
      {
        onSuccess: () => toast.success(link.archived ? "Link unarchived" : "Link archived"),
        onError: () => toast.error("Failed to update link"),
      }
    );
    setIsMenuOpen(false);
  }, [updateLink, link.id, link.archived]);

  const handleDelete = useCallback(() => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    deleteLink.mutate(link.id, {
      onSuccess: () => {
        toast.success("Link deleted");
        setConfirmDelete(false);
      },
      onError: () => toast.error("Failed to delete link"),
    });
    setIsMenuOpen(false);
  }, [deleteLink, link.id, confirmDelete]);

  const handleNavigateToDetail = useCallback(() => {
    router.push(`/links/${link.id}`);
  }, [router, link.id]);

  return (
    <div className="group rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-sm">
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Selection checkbox */}
        {onSelect && (
          <input
            type="checkbox"
            checked={selected ?? false}
            onChange={e => onSelect(link.id, e.target.checked)}
            className="h-4 w-4 rounded border-gray-300"
          />
        )}

        {/* Favicon + URLs */}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNavigateToDetail}
              className="truncate font-mono text-sm font-medium text-gray-900 hover:underline"
            >
              {link.shortLink}
            </button>
            <button
              type="button"
              onClick={handleCopyShortUrl}
              className="shrink-0 text-gray-400 hover:text-gray-600"
              title="Copy short URL"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>

            {/* Status icons */}
            {link.password && (
              <span title="Password protected">
                <Lock className="h-3.5 w-3.5 text-amber-500" />
              </span>
            )}
            {link.expiresAt && (
              <span title={`Expires ${formatDate(link.expiresAt)}`}>
                <Clock className="h-3.5 w-3.5 text-orange-500" />
              </span>
            )}
            {link.archived && (
              <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                Archived
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <ExternalLink className="h-3 w-3 shrink-0 text-gray-400" />
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate text-xs text-gray-500 hover:text-gray-700"
              title={link.url}
            >
              {truncateUrl(link.url)}
            </a>
          </div>
        </div>

        {/* Tags */}
        <div className="hidden items-center gap-1 md:flex">
          {link.tags?.slice(0, 3).map(tag => (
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
          {(link.tags?.length ?? 0) > 3 && (
            <span className="text-xs text-gray-400">+{(link.tags?.length ?? 0) - 3}</span>
          )}
        </div>

        {/* Click count */}
        <div className="flex shrink-0 items-center gap-1 text-sm text-gray-500" title={`${link.clicks} clicks`}>
          <MousePointerClick className="h-3.5 w-3.5" />
          <span className="tabular-nums">{formatClicks(link.clicks)}</span>
        </div>

        {/* Date */}
        <span className="hidden shrink-0 text-xs text-gray-400 lg:inline">{formatDate(link.createdAt)}</span>

        {/* Actions dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen(!isMenuOpen);
              setConfirmDelete(false);
            }}
            className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {isMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsMenuOpen(false)} />
              <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border bg-white py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    onEdit?.(link);
                    setIsMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleDuplicate}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <CopyPlus className="h-4 w-4" />
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onQrCode?.(link);
                    setIsMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <QrCode className="h-4 w-4" />
                  QR Code
                </button>
                <button
                  type="button"
                  onClick={handleCopyShortUrl}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Copy className="h-4 w-4" />
                  Copy Short URL
                </button>
                <div className="my-1 border-t border-gray-100" />
                <button
                  type="button"
                  onClick={() => {
                    onTransfer?.(link);
                    setIsMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <ArrowRightLeft className="h-4 w-4" />
                  Transfer
                </button>
                <button
                  type="button"
                  onClick={handleArchiveToggle}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  {link.archived ? (
                    <>
                      <ArchiveRestore className="h-4 w-4" />
                      Unarchive
                    </>
                  ) : (
                    <>
                      <Archive className="h-4 w-4" />
                      Archive
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {confirmDelete ? "Confirm Delete" : "Delete"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

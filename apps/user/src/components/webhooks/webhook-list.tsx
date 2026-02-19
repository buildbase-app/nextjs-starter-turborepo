"use client";

import { useState, useCallback } from "react";
import { Pencil, Trash2, Eye, EyeOff, Copy, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useWebhooks, useDeleteWebhook } from "@/hooks/use-webhooks";
import type { IWebhook } from "@/services/webhook";

interface WebhookListProps {
  onEdit: (webhook: IWebhook) => void;
}

const TRIGGER_LABELS: Record<string, string> = {
  "link.created": "Link Created",
  "link.updated": "Link Updated",
  "link.deleted": "Link Deleted",
  "link.clicked": "Link Clicked",
};

function truncateUrl(url: string, max = 45): string {
  if (url.length <= max) return url;
  return url.slice(0, max) + "...";
}

export function WebhookList({ onEdit }: WebhookListProps) {
  const { data: webhooks, isLoading, error } = useWebhooks();
  const deleteWebhook = useDeleteWebhook();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [revealedSecrets, setRevealedSecrets] = useState<Set<string>>(new Set());

  const handleDelete = useCallback(
    (id: string) => {
      if (confirmDeleteId !== id) {
        setConfirmDeleteId(id);
        return;
      }
      deleteWebhook.mutate(id, {
        onSuccess: () => {
          toast.success("Webhook deleted");
          setConfirmDeleteId(null);
        },
        onError: () => toast.error("Failed to delete webhook"),
      });
    },
    [confirmDeleteId, deleteWebhook]
  );

  const toggleSecret = useCallback((id: string) => {
    setRevealedSecrets(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleCopySecret = useCallback(async (secret: string) => {
    try {
      await navigator.clipboard.writeText(secret);
      toast.success("Secret copied");
    } catch {
      toast.error("Failed to copy");
    }
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-lg border bg-gray-50" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Failed to load webhooks.
      </div>
    );
  }

  if (!webhooks?.length) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
        <p className="text-sm font-medium text-gray-900">No webhooks configured</p>
        <p className="mt-1 text-sm text-gray-500">Add a webhook to receive real-time notifications.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {webhooks.map(webhook => (
        <div key={webhook.id} className="rounded-lg border border-gray-200 bg-white">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900">{webhook.name}</span>
                {webhook.active ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                    Disabled
                  </span>
                )}
                {webhook.consecutiveFailures > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                    <AlertCircle className="h-3 w-3" />
                    {webhook.consecutiveFailures} failures
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-xs text-gray-500" title={webhook.url}>
                {truncateUrl(webhook.url)}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {webhook.triggers.map(trigger => (
                  <span key={trigger} className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                    {TRIGGER_LABELS[trigger] ?? trigger}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(webhook)}
                className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(webhook.id)}
                className={`rounded-md p-1.5 ${
                  confirmDeleteId === webhook.id
                    ? "bg-red-50 text-red-600"
                    : "text-gray-400 hover:bg-red-50 hover:text-red-600"
                }`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Secret section */}
          {webhook.secret && (
            <div className="flex items-center gap-2 border-t border-gray-100 px-4 py-2">
              <span className="text-xs text-gray-500">Secret:</span>
              <code className="flex-1 text-xs text-gray-600">
                {revealedSecrets.has(webhook.id) ? webhook.secret : "••••••••••••••••"}
              </code>
              <button
                type="button"
                onClick={() => toggleSecret(webhook.id)}
                className="rounded p-1 text-gray-400 hover:text-gray-600"
              >
                {revealedSecrets.has(webhook.id) ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => handleCopySecret(webhook.secret!)}
                className="rounded p-1 text-gray-400 hover:text-gray-600"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

"use client";

import { useState, useCallback } from "react";
import { Plus } from "lucide-react";
import { WebhookList, WebhookFormDialog } from "@/components/webhooks";
import type { IWebhook } from "@/services/webhook";

export default function WebhooksPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<IWebhook | null>(null);

  const handleEdit = useCallback((webhook: IWebhook) => {
    setEditingWebhook(webhook);
    setIsDialogOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setIsDialogOpen(false);
    setEditingWebhook(null);
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Webhooks</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure webhooks to receive real-time notifications when events occur.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingWebhook(null);
            setIsDialogOpen(true);
          }}
          className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Webhook
        </button>
      </div>

      <WebhookList onEdit={handleEdit} />

      <WebhookFormDialog webhook={editingWebhook} isOpen={isDialogOpen} onClose={handleClose} />
    </div>
  );
}

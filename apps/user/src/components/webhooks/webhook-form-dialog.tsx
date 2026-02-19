"use client";

import { useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@cms/ui/dialog";
import { Loader2 } from "lucide-react";
import { useCreateWebhook, useUpdateWebhook } from "@/hooks/use-webhooks";
import type { IWebhook } from "@/services/webhook";

const TRIGGER_OPTIONS = [
  { value: "link.created", label: "Link Created" },
  { value: "link.updated", label: "Link Updated" },
  { value: "link.deleted", label: "Link Deleted" },
  { value: "link.clicked", label: "Link Clicked" },
] as const;

const webhookSchema = z.object({
  name: z.string().min(1, "Name is required"),
  url: z.string().url("Please enter a valid URL"),
  triggers: z.array(z.string()).min(1, "Select at least one trigger"),
  receiverType: z.string().optional(),
});

type WebhookFormData = z.infer<typeof webhookSchema>;

interface WebhookFormDialogProps {
  webhook: IWebhook | null;
  isOpen: boolean;
  onClose: () => void;
}

export function WebhookFormDialog({ webhook, isOpen, onClose }: WebhookFormDialogProps) {
  const createWebhook = useCreateWebhook();
  const updateWebhook = useUpdateWebhook();
  const isEditing = !!webhook;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WebhookFormData>({
    resolver: zodResolver(webhookSchema),
    defaultValues: {
      name: "",
      url: "",
      triggers: [],
      receiverType: "http",
    },
  });

  const selectedTriggers = watch("triggers");

  useEffect(() => {
    if (isOpen && webhook) {
      reset({
        name: webhook.name,
        url: webhook.url,
        triggers: webhook.triggers,
        receiverType: webhook.receiverType,
      });
    } else if (isOpen) {
      reset({ name: "", url: "", triggers: [], receiverType: "http" });
    }
  }, [isOpen, webhook, reset]);

  const handleTriggerToggle = useCallback(
    (trigger: string) => {
      const updated = selectedTriggers.includes(trigger)
        ? selectedTriggers.filter(t => t !== trigger)
        : [...selectedTriggers, trigger];
      setValue("triggers", updated, { shouldValidate: true });
    },
    [selectedTriggers, setValue]
  );

  const onSubmit = useCallback(
    (data: WebhookFormData) => {
      if (isEditing && webhook) {
        updateWebhook.mutate(
          { id: webhook.id, ...data },
          {
            onSuccess: () => {
              toast.success("Webhook updated");
              onClose();
            },
            onError: () => toast.error("Failed to update webhook"),
          }
        );
      } else {
        createWebhook.mutate(data, {
          onSuccess: created => {
            toast.success("Webhook created");
            if (created.secret) {
              toast.info(`Secret: ${created.secret} — copy it now, it won't be shown again`, {
                duration: 15000,
              });
            }
            onClose();
          },
          onError: () => toast.error("Failed to create webhook"),
        });
      }
    },
    [isEditing, webhook, createWebhook, updateWebhook, onClose]
  );

  const isPending = createWebhook.isPending || updateWebhook.isPending;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open: boolean) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Webhook" : "Add Webhook"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the webhook configuration."
              : "Configure a webhook to receive real-time notifications."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Name</label>
            <input
              {...register("name")}
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              placeholder="My Webhook"
            />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">URL</label>
            <input
              {...register("url")}
              type="url"
              className="h-10 w-full rounded-lg border border-gray-200 px-3 font-mono text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              placeholder="https://example.com/webhook"
            />
            {errors.url && <p className="mt-1 text-xs text-red-500">{errors.url.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Triggers</label>
            <div className="flex flex-wrap gap-2">
              {TRIGGER_OPTIONS.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleTriggerToggle(option.value)}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                    selectedTriggers.includes(option.value)
                      ? "border-primary bg-primary/5 text-primary font-medium"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {errors.triggers && <p className="mt-1 text-xs text-red-500">{errors.triggers.message}</p>}
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Save" : "Create"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

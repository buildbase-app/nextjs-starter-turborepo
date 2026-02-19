"use client";

import { useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@cms/ui/dialog";
import { Loader2 } from "lucide-react";
import { useCreateUtmTemplate, useUpdateUtmTemplate } from "@/hooks/use-utm-templates";
import type { IUtmTemplate } from "@/services/utm-template";

const utmTemplateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  utmTerm: z.string().optional(),
  utmContent: z.string().optional(),
  ref: z.string().optional(),
});

type UtmTemplateFormData = z.infer<typeof utmTemplateSchema>;

interface UtmTemplateFormDialogProps {
  template: IUtmTemplate | null;
  isOpen: boolean;
  onClose: () => void;
}

export function UtmTemplateFormDialog({ template, isOpen, onClose }: UtmTemplateFormDialogProps) {
  const createTemplate = useCreateUtmTemplate();
  const updateTemplate = useUpdateUtmTemplate();
  const isEditing = !!template;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UtmTemplateFormData>({
    resolver: zodResolver(utmTemplateSchema),
    defaultValues: {
      name: "",
      utmSource: "",
      utmMedium: "",
      utmCampaign: "",
      utmTerm: "",
      utmContent: "",
      ref: "",
    },
  });

  useEffect(() => {
    if (isOpen && template) {
      reset({
        name: template.name,
        utmSource: template.utmSource ?? "",
        utmMedium: template.utmMedium ?? "",
        utmCampaign: template.utmCampaign ?? "",
        utmTerm: template.utmTerm ?? "",
        utmContent: template.utmContent ?? "",
        ref: template.ref ?? "",
      });
    } else if (isOpen) {
      reset({ name: "", utmSource: "", utmMedium: "", utmCampaign: "", utmTerm: "", utmContent: "", ref: "" });
    }
  }, [isOpen, template, reset]);

  const onSubmit = useCallback(
    (data: UtmTemplateFormData) => {
      const payload = {
        name: data.name,
        utmSource: data.utmSource || undefined,
        utmMedium: data.utmMedium || undefined,
        utmCampaign: data.utmCampaign || undefined,
        utmTerm: data.utmTerm || undefined,
        utmContent: data.utmContent || undefined,
        ref: data.ref || undefined,
      };

      if (isEditing && template) {
        updateTemplate.mutate(
          { id: template.id, ...payload },
          {
            onSuccess: () => {
              toast.success("Template updated");
              onClose();
            },
            onError: () => toast.error("Failed to update template"),
          }
        );
      } else {
        createTemplate.mutate(payload, {
          onSuccess: () => {
            toast.success("Template created");
            onClose();
          },
          onError: () => toast.error("Failed to create template"),
        });
      }
    },
    [isEditing, template, createTemplate, updateTemplate, onClose]
  );

  const isPending = createTemplate.isPending || updateTemplate.isPending;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open: boolean) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Template" : "Create Template"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update UTM template parameters." : "Create a reusable UTM parameter template."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Template Name</label>
            <input
              {...register("name")}
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              placeholder="e.g., Google Ads Campaign"
            />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600">Source</label>
              <input
                {...register("utmSource")}
                className="h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none"
                placeholder="google"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600">Medium</label>
              <input
                {...register("utmMedium")}
                className="h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none"
                placeholder="cpc"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600">Campaign</label>
              <input
                {...register("utmCampaign")}
                className="h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none"
                placeholder="spring_sale"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600">Term</label>
              <input
                {...register("utmTerm")}
                className="h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none"
                placeholder="keyword"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600">Content</label>
              <input
                {...register("utmContent")}
                className="h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none"
                placeholder="ad_variant"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600">Ref</label>
              <input
                {...register("ref")}
                className="h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none"
                placeholder="optional"
              />
            </div>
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

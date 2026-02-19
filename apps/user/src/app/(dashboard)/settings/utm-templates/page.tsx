"use client";

import { useState, useCallback } from "react";
import { Plus } from "lucide-react";
import { UtmTemplateList, UtmTemplateFormDialog } from "@/components/utm-templates";
import type { IUtmTemplate } from "@/services/utm-template";

export default function UtmTemplatesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<IUtmTemplate | null>(null);

  const handleEdit = useCallback((template: IUtmTemplate) => {
    setEditingTemplate(template);
    setIsDialogOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setIsDialogOpen(false);
    setEditingTemplate(null);
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">UTM Templates</h1>
          <p className="mt-1 text-sm text-gray-500">Create reusable UTM parameter templates for your short links.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTemplate(null);
            setIsDialogOpen(true);
          }}
          className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" />
          Create Template
        </button>
      </div>

      <UtmTemplateList onEdit={handleEdit} />

      <UtmTemplateFormDialog template={editingTemplate} isOpen={isDialogOpen} onClose={handleClose} />
    </div>
  );
}

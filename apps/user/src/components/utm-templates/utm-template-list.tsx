"use client";

import { useState, useCallback } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useUtmTemplates, useDeleteUtmTemplate } from "@/hooks/use-utm-templates";
import type { IUtmTemplate } from "@/services/utm-template";

interface UtmTemplateListProps {
  onEdit: (template: IUtmTemplate) => void;
}

export function UtmTemplateList({ onEdit }: UtmTemplateListProps) {
  const { data: templates, isLoading, error } = useUtmTemplates();
  const deleteTemplate = useDeleteUtmTemplate();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleDelete = useCallback(
    (id: string) => {
      if (confirmDeleteId !== id) {
        setConfirmDeleteId(id);
        return;
      }
      deleteTemplate.mutate(id, {
        onSuccess: () => {
          toast.success("Template deleted");
          setConfirmDeleteId(null);
        },
        onError: () => toast.error("Failed to delete template"),
      });
    },
    [confirmDeleteId, deleteTemplate]
  );

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg border bg-gray-50" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Failed to load UTM templates.
      </div>
    );
  }

  if (!templates?.length) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
        <p className="text-sm font-medium text-gray-900">No UTM templates</p>
        <p className="mt-1 text-sm text-gray-500">Create a template to quickly apply UTM parameters to your links.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <table className="w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2.5 text-left font-medium text-gray-600">Name</th>
            <th className="px-4 py-2.5 text-left font-medium text-gray-600">Source</th>
            <th className="px-4 py-2.5 text-left font-medium text-gray-600">Medium</th>
            <th className="px-4 py-2.5 text-left font-medium text-gray-600">Campaign</th>
            <th className="w-20 px-4 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {templates.map(template => (
            <tr key={template.id} className="hover:bg-gray-50/50">
              <td className="px-4 py-2.5 font-medium text-gray-900">{template.name}</td>
              <td className="px-4 py-2.5 text-gray-600">{template.utmSource || "—"}</td>
              <td className="px-4 py-2.5 text-gray-600">{template.utmMedium || "—"}</td>
              <td className="px-4 py-2.5 text-gray-600">{template.utmCampaign || "—"}</td>
              <td className="px-4 py-2.5">
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(template)}
                    className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(template.id)}
                    className={`rounded-md p-1.5 ${
                      confirmDeleteId === template.id
                        ? "bg-red-50 text-red-600"
                        : "text-gray-400 hover:bg-red-50 hover:text-red-600"
                    }`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { Plus, BarChart3, Globe, Link2 } from "lucide-react";

interface QuickActionsProps {
  onCreateLink: () => void;
}

export function QuickActions({ onCreateLink }: QuickActionsProps) {
  const router = useRouter();

  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={onCreateLink}
        className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
      >
        <Plus className="h-4 w-4" />
        Create Link
      </button>
      <button
        type="button"
        onClick={() => router.push("/analytics")}
        className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        <BarChart3 className="h-4 w-4" />
        View Analytics
      </button>
      <button
        type="button"
        onClick={() => router.push("/links")}
        className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        <Link2 className="h-4 w-4" />
        Manage Links
      </button>
      <button
        type="button"
        onClick={() => router.push("/settings/domains")}
        className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        <Globe className="h-4 w-4" />
        Domains
      </button>
    </div>
  );
}

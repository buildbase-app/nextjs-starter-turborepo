"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, GitFork, Trash2, Users, Play } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";
import { Routes } from "@/data/routes";

interface Workflow {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export function WorkflowList() {
  const router = useRouter();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchWorkflows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/workflows");
      const json = (await res.json()) as { workflows?: Workflow[] };
      setWorkflows(json.workflows ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWorkflows();
  }, [fetchWorkflows]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this workflow? All assignments and executions will also be removed.")) return;
    setDeletingId(id);
    try {
      await fetch(`/api/workflows/${id}`, { method: "DELETE" });
      void fetchWorkflows();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
            <GitFork className="text-primary h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Workflows</h1>
            <p className="text-muted-foreground text-sm">Automate email sequences for your audience</p>
          </div>
        </div>
        <Button onClick={() => router.push(Routes.workflowsNew)}>
          <Plus className="mr-2 h-4 w-4" /> New workflow
        </Button>
      </div>

      {loading ? (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-16">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading…
        </div>
      ) : workflows.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed py-16 text-center">
          <GitFork className="text-muted-foreground mx-auto mb-3 h-10 w-10" />
          <p className="font-medium">No workflows yet</p>
          <p className="text-muted-foreground mt-1 text-sm">Create a workflow to automate email sequences.</p>
          <Button className="mt-4" onClick={() => router.push(Routes.workflowsNew)}>
            <Plus className="mr-2 h-4 w-4" /> Create workflow
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map(wf => (
            <div key={wf.id} className="group rounded-xl border p-5 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold">{wf.name}</h3>
                    <Badge variant={wf.isActive ? "secondary" : "outline"} className="shrink-0 text-xs">
                      {wf.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  {wf.description && (
                    <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">{wf.description}</p>
                  )}
                  <p className="text-muted-foreground mt-2 text-xs">
                    Created {new Date(wf.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => router.push(`${Routes.workflows}/${wf.id}`)}
                >
                  <GitFork className="mr-1.5 h-3.5 w-3.5" /> Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => router.push(`${Routes.workflows}/${wf.id}/assign`)}>
                  <Users className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`${Routes.workflows}/${wf.id}/executions`)}
                >
                  <Play className="h-3.5 w-3.5" />
                </Button>
                <button
                  onClick={() => void handleDelete(wf.id)}
                  disabled={deletingId === wf.id}
                  className="text-muted-foreground hover:text-destructive ml-1 transition-colors disabled:opacity-40"
                  title="Delete workflow"
                >
                  {deletingId === wf.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

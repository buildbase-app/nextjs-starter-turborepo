"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { WorkflowBuilder } from "./WorkflowBuilder";
import type { Node, Edge } from "@xyflow/react";

interface Workflow {
  id: string;
  name: string;
  description?: string;
  flow: { nodes: Node[]; edges: Edge[] };
}

export function WorkflowBuilderWrapper({ workflowId }: { workflowId: string }) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/workflows/${workflowId}`);
      if (!res.ok) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const json = (await res.json()) as { workflow?: Workflow };
      setWorkflow(json.workflow ?? null);
      setLoading(false);
    })();
  }, [workflowId]);

  if (loading) {
    return (
      <div className="text-muted-foreground flex h-64 items-center justify-center gap-2">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading workflow…
      </div>
    );
  }
  if (notFound || !workflow) {
    return <div className="p-8 text-center text-sm">Workflow not found.</div>;
  }

  return (
    <WorkflowBuilder
      workflowId={workflow.id}
      initialName={workflow.name}
      initialDescription={workflow.description}
      initialFlow={workflow.flow}
    />
  );
}

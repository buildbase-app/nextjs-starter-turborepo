"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { WorkflowAssignForm } from "./WorkflowAssignForm";

interface Props {
  workflowId: string;
}

export function WorkflowAssignWrapper({ workflowId }: Props) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/workflows/${workflowId}`);
      const json = (await res.json()) as { workflow?: { name: string } };
      setName(json.workflow?.name ?? "");
      setLoading(false);
    })();
  }, [workflowId]);

  if (loading) {
    return (
      <div className="text-muted-foreground flex h-64 items-center justify-center gap-2">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading…
      </div>
    );
  }

  return <WorkflowAssignForm workflowId={workflowId} workflowName={name} />;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Loader2, CheckCircle2, XCircle, Clock, ChevronRight } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Badge } from "@cms/ui/components/ui/badge";
import { Routes } from "@/data/routes";

interface Execution {
  id: string;
  stepIndex: number;
  stepName?: string;
  scheduledAt: string;
  sentAt?: string;
  status: string;
  errorMessage?: string;
  assignment: {
    userEmail: string;
    userName?: string;
    workflow: { name: string };
  };
}

type StatusFilter = "ALL" | "PENDING" | "SENT" | "FAILED" | "SKIPPED";

const STATUS_ICONS: Record<string, React.ReactNode> = {
  SENT: <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />,
  FAILED: <XCircle className="h-3.5 w-3.5 text-red-500" />,
  PENDING: <Clock className="text-muted-foreground h-3.5 w-3.5" />,
  SKIPPED: <span className="text-muted-foreground text-xs">—</span>,
};

const STATUS_BADGE: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  SENT: "secondary",
  FAILED: "destructive",
  PENDING: "outline",
  SKIPPED: "outline",
};

interface Props {
  workflowId?: string;
  workflowName?: string;
}

export function WorkflowExecutionDashboard({ workflowId, workflowName }: Props) {
  const router = useRouter();
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState<StatusFilter>("ALL");

  const fetchExecutions = useCallback(async () => {
    setLoading(true);
    try {
      const statusParam = status !== "ALL" ? `&status=${status}` : "";
      const res = await fetch(`/api/workflow-executions?page=${page}&limit=20${statusParam}`);
      const json = (await res.json()) as {
        executions?: Execution[];
        pagination?: { totalPages: number; total: number };
      };
      setExecutions(json.executions ?? []);
      setTotalPages(json.pagination?.totalPages ?? 1);
      setTotalCount(json.pagination?.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void fetchExecutions();
  }, [fetchExecutions]);

  const TABS: { key: StatusFilter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "PENDING", label: "Pending" },
    { key: "SENT", label: "Sent" },
    { key: "FAILED", label: "Failed" },
    { key: "SKIPPED", label: "Skipped" },
  ];

  return (
    <div className="p-6 md:p-8">
      {workflowId && (
        <button
          onClick={() => router.push(`${Routes.workflows}/${workflowId}`)}
          className="text-muted-foreground hover:text-foreground mb-4 flex items-center gap-1 text-sm"
        >
          <ChevronLeft className="h-4 w-4" /> Back {workflowName ? `to ${workflowName}` : ""}
        </button>
      )}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{workflowName ? `${workflowName} — Executions` : "Execution Log"}</h1>
          <p className="text-muted-foreground text-sm">Track all scheduled email sends across your workflows</p>
        </div>
        {!workflowId && (
          <Button variant="outline" size="sm" onClick={() => router.push(Routes.workflows)}>
            All Workflows
          </Button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => {
              setStatus(tab.key);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              status === tab.key
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-16">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading…
        </div>
      ) : executions.length === 0 ? (
        <div className="text-muted-foreground rounded-xl border-2 border-dashed py-16 text-center text-sm">
          No executions {status !== "ALL" ? `with status "${status}"` : "yet"}.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b text-left">
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium">Workflow</th>
                  <th className="px-4 py-3 font-medium">Step</th>
                  <th className="px-4 py-3 font-medium">Scheduled</th>
                  <th className="px-4 py-3 font-medium">Sent</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {executions.map(ex => (
                  <tr key={ex.id} className="hover:bg-muted/30 border-b last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-medium">{ex.assignment.userName ?? ex.assignment.userEmail}</p>
                      {ex.assignment.userName && (
                        <p className="text-muted-foreground text-xs">{ex.assignment.userEmail}</p>
                      )}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">{ex.assignment.workflow.name}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {STATUS_ICONS[ex.status] ?? null}
                        <span className="text-xs">{ex.stepName ?? `Step ${ex.stepIndex + 1}`}</span>
                      </div>
                      {ex.errorMessage && <p className="text-destructive mt-0.5 text-xs">{ex.errorMessage}</p>}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {new Date(ex.scheduledAt).toLocaleString()}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {ex.sentAt ? new Date(ex.sentAt).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_BADGE[ex.status] ?? "outline"} className="text-xs">
                        {ex.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {totalCount.toLocaleString()} results · Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Loader2,
  UserPlus,
  Users,
  CheckCircle,
  Clock,
  Pause,
  Play,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Input } from "@cms/ui/components/ui/input";
import { Label } from "@cms/ui/components/ui/label";
import { Badge } from "@cms/ui/components/ui/badge";
import { Routes } from "@/data/routes";

interface Execution {
  id: string;
  stepIndex: number;
  stepName?: string;
  status: string;
  scheduledAt: string;
  sentAt?: string;
}

interface Assignment {
  id: string;
  userEmail: string;
  userName?: string;
  status: string;
  startedAt: string;
  executions: Execution[];
}

interface Props {
  workflowId: string;
  workflowName: string;
}

const STATUS_BADGE: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  ACTIVE: "secondary",
  COMPLETED: "default",
  CANCELLED: "destructive",
  PAUSED: "outline",
};

const EXEC_STATUS_ICON: Record<string, React.ReactNode> = {
  SENT: <CheckCircle className="h-3 w-3 shrink-0 text-green-500" />,
  FAILED: <AlertCircle className="h-3 w-3 shrink-0 text-red-500" />,
  PENDING: <Clock className="text-muted-foreground h-3 w-3 shrink-0" />,
  SKIPPED: <span className="text-muted-foreground shrink-0 text-xs">—</span>,
};

export function WorkflowAssignForm({ workflowId, workflowName }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchAssignments = useCallback(async () => {
    setLoadingAssignments(true);
    try {
      const res = await fetch(`/api/workflows/${workflowId}/assign`);
      const json = (await res.json()) as { assignments?: Assignment[] };
      setAssignments(json.assignments ?? []);
    } finally {
      setLoadingAssignments(false);
    }
  }, [workflowId]);

  useEffect(() => {
    void fetchAssignments();
  }, [fetchAssignments]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setAssigning(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/workflows/${workflowId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userEmail: email.trim(), userName: name.trim() || undefined }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setMessage({ type: "error", text: json.error ?? "Failed to assign" });
      } else {
        setMessage({ type: "success", text: json.message ?? "Workflow assigned successfully" });
        setEmail("");
        setName("");
        void fetchAssignments();
      }
    } finally {
      setAssigning(false);
    }
  };

  const updateStatus = async (assignmentId: string, status: "ACTIVE" | "PAUSED" | "CANCELLED") => {
    setUpdatingId(assignmentId);
    try {
      const res = await fetch(`/api/workflows/${workflowId}/assignments/${assignmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        // Optimistically update local state
        setAssignments(prev => prev.map(a => (a.id === assignmentId ? { ...a, status } : a)));
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6">
        <button
          onClick={() => router.push(`${Routes.workflows}/${workflowId}`)}
          className="text-muted-foreground hover:text-foreground mb-3 flex items-center gap-1 text-sm"
        >
          <ChevronLeft className="h-4 w-4" /> Back to {workflowName}
        </button>
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
            <Users className="text-primary h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Assign Workflow</h1>
            <p className="text-muted-foreground text-sm">{workflowName}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* Assign form */}
        <div className="rounded-xl border p-5">
          <h2 className="mb-4 font-semibold">Add recipient</h2>
          <form onSubmit={e => void handleAssign(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">
                Email address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="user@example.com"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">
                Full name <span className="text-muted-foreground text-xs">(optional)</span>
              </Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Jane Doe" />
            </div>
            {message && (
              <div
                className={`rounded-lg px-3 py-2 text-sm ${
                  message.type === "success"
                    ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                    : "bg-destructive/10 text-destructive"
                }`}
              >
                {message.text}
              </div>
            )}
            <Button type="submit" disabled={assigning} className="w-full">
              {assigning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
              Assign workflow
            </Button>
          </form>

          {/* Legend */}
          <div className="mt-5 space-y-1.5 rounded-lg border p-3 text-xs">
            <p className="text-sm font-medium">Assignment controls</p>
            <p className="text-muted-foreground">
              <span className="font-medium">Pause</span> — stops the next step from being sent. The pending execution
              stays in queue until resumed.
            </p>
            <p className="text-muted-foreground">
              <span className="font-medium">Resume</span> — cron picks up the pending step on the next run.
            </p>
            <p className="text-muted-foreground">
              <span className="font-medium">Cancel</span> — permanently stops the chain. The pending step is marked
              skipped and no future steps are created.
            </p>
          </div>
        </div>

        {/* Assignments list */}
        <div className="rounded-xl border p-5">
          <h2 className="mb-4 font-semibold">
            Assignments
            {assignments.length > 0 && (
              <span className="text-muted-foreground ml-2 text-sm font-normal">({assignments.length})</span>
            )}
          </h2>

          {loadingAssignments ? (
            <div className="text-muted-foreground flex items-center gap-2 py-8">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : assignments.length === 0 ? (
            <p className="text-muted-foreground text-sm">No assignments yet.</p>
          ) : (
            <div className="space-y-3">
              {assignments.map(a => {
                const isUpdating = updatingId === a.id;
                const canControl = a.status !== "COMPLETED" && a.status !== "CANCELLED";

                return (
                  <div key={a.id} className="rounded-lg border p-4">
                    {/* Header row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{a.userName ?? a.userEmail}</p>
                        {a.userName && <p className="text-muted-foreground text-xs">{a.userEmail}</p>}
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          Started {new Date(a.startedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant={STATUS_BADGE[a.status] ?? "outline"} className="shrink-0 text-xs">
                        {a.status}
                      </Badge>
                    </div>

                    {/* Execution steps */}
                    {a.executions.length > 0 && (
                      <div className="mt-3 space-y-1 border-t pt-3">
                        {a.executions.map(ex => (
                          <div key={ex.id} className="flex items-center gap-2 text-xs">
                            {EXEC_STATUS_ICON[ex.status] ?? null}
                            <span className="text-muted-foreground flex-1 truncate">
                              {ex.stepName ?? `Step ${ex.stepIndex + 1}`}
                            </span>
                            <span className="text-muted-foreground shrink-0">
                              {ex.sentAt
                                ? `Sent ${new Date(ex.sentAt).toLocaleDateString()}`
                                : `Due ${new Date(ex.scheduledAt).toLocaleDateString()}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Controls */}
                    {canControl && (
                      <div className="mt-3 flex gap-2 border-t pt-3">
                        {a.status === "ACTIVE" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => void updateStatus(a.id, "PAUSED")}
                            className="gap-1.5 text-xs"
                          >
                            {isUpdating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Pause className="h-3 w-3" />}
                            Pause
                          </Button>
                        ) : a.status === "PAUSED" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => void updateStatus(a.id, "ACTIVE")}
                            className="gap-1.5 text-xs"
                          >
                            {isUpdating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                            Resume
                          </Button>
                        ) : null}

                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => {
                            if (confirm(`Cancel workflow for ${a.userName ?? a.userEmail}? This cannot be undone.`)) {
                              void updateStatus(a.id, "CANCELLED");
                            }
                          }}
                          className="gap-1.5 text-xs text-red-600 hover:text-red-700"
                        >
                          {isUpdating ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

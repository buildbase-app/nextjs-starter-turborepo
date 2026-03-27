"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
  type NodeChange,
  type EdgeChange,
  BackgroundVariant,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Loader2, Save, ChevronLeft, AlertCircle, Mail, Clock } from "lucide-react";
import { Button } from "@cms/ui/components/ui/button";
import { Input } from "@cms/ui/components/ui/input";
import { Label } from "@cms/ui/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@cms/ui/components/ui/select";
import { StartNode } from "./nodes/StartNode";
import { EmailNode } from "./nodes/EmailNode";
import { DelayNode } from "./nodes/DelayNode";
import { Routes } from "@/data/routes";
import { Trash2 } from "lucide-react";

interface Template {
  id: string;
  name: string;
  subject: string;
}

interface WorkflowBuilderProps {
  workflowId?: string;
  initialName?: string;
  initialDescription?: string;
  initialFlow?: { nodes: Node[]; edges: Edge[] };
}

const nodeTypes = {
  start: StartNode,
  email: EmailNode,
  delay: DelayNode,
};

const DEFAULT_NODES: Node[] = [{ id: "start-1", type: "start", data: { label: "Start" }, position: { x: 200, y: 50 } }];

function validateFlow(nodes: Node[], edges: Edge[]): string | null {
  const startNodes = nodes.filter(n => n.type === "start");
  if (startNodes.length === 0) return "Workflow must have a Start node";
  if (startNodes.length > 1) return "Workflow can only have one Start node";

  const emailNodes = nodes.filter(n => n.type === "email");
  if (emailNodes.length === 0) return "Workflow must have at least one Email node";

  // Check all non-start nodes have incoming edges
  const targets = new Set(edges.map(e => e.target));
  for (const node of nodes) {
    if (node.type !== "start" && !targets.has(node.id)) {
      return `Node "${(node.data.templateName as string) || node.type}" is not connected`;
    }
  }

  // Check email nodes have a template
  for (const node of emailNodes) {
    if (!node.data.templateId) {
      return "All Email nodes must have a template selected";
    }
  }

  return null;
}

export function WorkflowBuilder({
  workflowId,
  initialName = "",
  initialDescription = "",
  initialFlow,
}: WorkflowBuilderProps) {
  const router = useRouter();
  const isEditing = Boolean(workflowId);

  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialFlow?.nodes ?? DEFAULT_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialFlow?.edges ?? []);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nodeIdRef = useRef(100);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/email-templates?limit=100");
      const json = (await res.json()) as { success?: boolean; data?: { data?: Template[] } };
      if (json.success) setTemplates(json.data?.data ?? []);
    })();
  }, []);

  const onConnect = useCallback(
    (connection: Connection) => setEdges(eds => addEdge({ ...connection, animated: true }, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const addNode = (type: "email" | "delay") => {
    const id = `${type}-${++nodeIdRef.current}`;
    const lastNode = nodes[nodes.length - 1];
    const position = lastNode ? { x: lastNode.position.x, y: lastNode.position.y + 150 } : { x: 200, y: 200 };

    const newNode: Node =
      type === "email"
        ? { id, type, data: { templateId: "", templateName: "" }, position }
        : { id, type, data: { days: 7 }, position };

    setNodes(nds => [...nds, newNode]);
  };

  const deleteSelectedNode = () => {
    if (!selectedNode || selectedNode.type === "start") return;
    setNodes(nds => nds.filter(n => n.id !== selectedNode.id));
    setEdges(eds => eds.filter(e => e.source !== selectedNode.id && e.target !== selectedNode.id));
    setSelectedNode(null);
  };

  const updateSelectedNode = (data: Record<string, unknown>) => {
    if (!selectedNode) return;
    setNodes(nds => nds.map(n => (n.id === selectedNode.id ? { ...n, data: { ...n.data, ...data } } : n)));
    setSelectedNode(prev => (prev ? { ...prev, data: { ...prev.data, ...data } } : null));
  };

  const handleSave = async () => {
    const validationError = validateFlow(nodes, edges);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!name.trim()) {
      setError("Workflow name is required");
      return;
    }
    setError(null);
    setSaving(true);

    try {
      const payload = { name: name.trim(), description: description.trim(), flow: { nodes, edges } };
      const res = await fetch(isEditing ? `/api/workflows/${workflowId}` : "/api/workflows", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { workflow?: { id: string }; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to save");
        return;
      }
      router.push(`${Routes.workflows}/${workflowId ?? json.workflow!.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);
    },
    [onNodesChange]
  );

  const handleEdgesChange = useCallback((changes: EdgeChange[]) => onEdgesChange(changes), [onEdgesChange]);

  return (
    <div className="flex h-screen flex-col">
      {/* Top bar */}
      <div className="flex shrink-0 items-center justify-between border-b px-5 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(Routes.workflows)}
            className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
          <div className="flex flex-col gap-0.5">
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Workflow name…"
              className="h-7 w-64 text-sm font-semibold"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {error && (
            <div className="flex items-center gap-1.5 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}
          <Button size="sm" onClick={() => void handleSave()} disabled={saving}>
            {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
            {isEditing ? "Save changes" : "Save workflow"}
          </Button>
        </div>
      </div>

      {/* Canvas + sidebar */}
      <div className="flex min-h-0 flex-1">
        {/* React Flow Canvas */}
        <div className="flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            nodeTypes={nodeTypes}
            fitView
            className="bg-muted/20"
          >
            <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
            <Controls />
            <MiniMap />
            <Panel position="top-left">
              <div className="flex flex-col gap-2 rounded-xl border bg-white p-3 shadow-sm dark:bg-gray-900">
                <p className="text-xs font-semibold text-gray-500">Add node</p>
                <button
                  onClick={() => addNode("email")}
                  className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300"
                >
                  <Mail className="h-3.5 w-3.5" /> Email
                </button>
                <button
                  onClick={() => addNode("delay")}
                  className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-300"
                >
                  <Clock className="h-3.5 w-3.5" /> Delay
                </button>
              </div>
            </Panel>
          </ReactFlow>
        </div>

        {/* Properties Sidebar */}
        <div className="w-72 shrink-0 overflow-y-auto border-l bg-white p-4 dark:bg-gray-900">
          {selectedNode ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold capitalize">{selectedNode.type} node</h3>
                {selectedNode.type !== "start" && (
                  <button
                    onClick={deleteSelectedNode}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                    title="Delete node"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {selectedNode.type === "email" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Email template</Label>
                    <Select
                      value={(selectedNode.data.templateId as string) || ""}
                      onValueChange={value => {
                        const t = templates.find(t => t.id === value);
                        updateSelectedNode({ templateId: value, templateName: t?.name ?? "" });
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Select template…" />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map(t => (
                          <SelectItem key={t.id} value={t.id} className="text-xs">
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {templates.length === 0 && (
                      <p className="text-muted-foreground text-xs">No templates. Create one first.</p>
                    )}
                  </div>
                </div>
              )}

              {selectedNode.type === "delay" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Wait (days)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={365}
                    value={(selectedNode.data.days as number) ?? 0}
                    onChange={e => updateSelectedNode({ days: Number(e.target.value) })}
                    className="h-8 text-sm"
                  />
                  <p className="text-muted-foreground text-xs">Delay before the next step.</p>
                </div>
              )}

              {selectedNode.type === "start" && (
                <p className="text-muted-foreground text-xs">
                  Entry point for the workflow. Connect it to the first email node.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Workflow settings</h3>
                <p className="text-muted-foreground mt-0.5 text-xs">Click a node to edit its properties.</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Description</Label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Optional description…"
                  rows={3}
                  className="focus:ring-ring w-full rounded-md border px-3 py-2 text-xs focus:outline-none focus:ring-1"
                />
              </div>
              <div className="space-y-1.5 rounded-lg border p-3 text-xs">
                <p className="font-medium">Flow summary</p>
                <p className="text-muted-foreground">{nodes.filter(n => n.type === "email").length} email nodes</p>
                <p className="text-muted-foreground">{nodes.filter(n => n.type === "delay").length} delay nodes</p>
                <p className="text-muted-foreground">{edges.length} connections</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

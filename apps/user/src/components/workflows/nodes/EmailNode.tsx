"use client";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { Mail } from "lucide-react";

interface EmailNodeData {
  templateId: string;
  templateName: string;
}

export function EmailNode({ data, selected }: NodeProps) {
  const nodeData = data as unknown as EmailNodeData;
  return (
    <div
      className={`min-w-[200px] rounded-xl border-2 bg-blue-50 px-4 py-3 shadow-sm dark:bg-blue-950 ${
        selected ? "border-blue-500" : "border-blue-300"
      }`}
    >
      <Handle type="target" position={Position.Top} className="!h-3 !w-3 !bg-blue-400" />
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-400">
          <Mail className="h-3 w-3 text-white" />
        </div>
        <span className="text-xs font-semibold text-blue-800 dark:text-blue-200">Email</span>
      </div>
      {nodeData.templateName ? (
        <p className="mt-1.5 truncate text-xs font-medium text-blue-700 dark:text-blue-300">{nodeData.templateName}</p>
      ) : (
        <p className="mt-1.5 text-xs italic text-blue-400">No template selected</p>
      )}
      <Handle type="source" position={Position.Bottom} className="!h-3 !w-3 !bg-blue-400" />
    </div>
  );
}

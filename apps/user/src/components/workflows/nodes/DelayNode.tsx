"use client";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { Clock } from "lucide-react";

interface DelayNodeData {
  days: number;
  onChange?: (days: number) => void;
}

export function DelayNode({ data, selected }: NodeProps) {
  const nodeData = data as unknown as DelayNodeData;
  return (
    <div
      className={`min-w-[180px] rounded-xl border-2 bg-amber-50 px-4 py-3 shadow-sm dark:bg-amber-950 ${
        selected ? "border-amber-500" : "border-amber-300"
      }`}
    >
      <Handle type="target" position={Position.Top} className="!h-3 !w-3 !bg-amber-400" />
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400">
          <Clock className="h-3 w-3 text-white" />
        </div>
        <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">Wait</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="number"
          min={0}
          max={365}
          value={nodeData.days ?? 0}
          onChange={e => nodeData.onChange?.(Number(e.target.value))}
          className="nodrag w-16 rounded border border-amber-300 bg-white px-2 py-1 text-center text-sm focus:outline-none focus:ring-1 focus:ring-amber-400"
          onClick={e => e.stopPropagation()}
        />
        <span className="text-xs text-amber-700 dark:text-amber-300">day{nodeData.days !== 1 ? "s" : ""}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-3 !w-3 !bg-amber-400" />
    </div>
  );
}

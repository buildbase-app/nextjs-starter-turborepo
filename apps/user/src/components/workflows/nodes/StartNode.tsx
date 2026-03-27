import { Handle, Position } from "@xyflow/react";
import { Play } from "lucide-react";

export function StartNode() {
  return (
    <div className="flex items-center gap-2 rounded-xl border-2 border-green-400 bg-green-50 px-4 py-2.5 shadow-sm dark:bg-green-950">
      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500">
        <Play className="h-3 w-3 fill-white text-white" />
      </div>
      <span className="text-sm font-semibold text-green-800 dark:text-green-200">Start</span>
      <Handle type="source" position={Position.Bottom} className="!h-3 !w-3 !bg-green-400" />
    </div>
  );
}

/**
 * VariablesPanel
 *
 * Displays all {{variables}} found in the email template.
 * Allows users to:
 * - See all extracted variables at a glance
 * - Click to copy variable syntax
 * - Enter sample values for preview rendering
 *
 * Task #280 — Variable management UI in editor
 */

"use client";

import { useMemo, useState, useCallback } from "react";
import { Braces, Copy, Check, ChevronDown, ChevronRight } from "lucide-react";
import { useEmailEditorStore } from "@/store/email-editor/email-editor.store";
import type { EmailNode } from "@/types/email-editor";

// ─── Variable extraction ──────────────────────────────────────────────────────

const VARIABLE_REGEX = /\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;

function extractVariablesFromNode(node: EmailNode): string[] {
  const vars: string[] = [];
  const props = node.props as Record<string, unknown>;

  // Check all string props for {{variable}} patterns
  for (const value of Object.values(props)) {
    if (typeof value === "string") {
      const matches = value.matchAll(VARIABLE_REGEX);
      for (const match of matches) {
        if (match[1]) vars.push(match[1]);
      }
    }
  }

  // Recursively check children
  for (const child of node.children) {
    vars.push(...extractVariablesFromNode(child));
  }

  return vars;
}

function useExtractedVariables(): string[] {
  const nodes = useEmailEditorStore(s => s.nodes);

  return useMemo(() => {
    const allVars: string[] = [];
    for (const node of nodes) {
      allVars.push(...extractVariablesFromNode(node));
    }
    // Deduplicate while preserving order
    return [...new Set(allVars)];
  }, [nodes]);
}

// ─── Common variables for quick insert ────────────────────────────────────────

const COMMON_VARIABLES = [
  { name: "firstName", description: "Recipient first name" },
  { name: "lastName", description: "Recipient last name" },
  { name: "email", description: "Recipient email address" },
  { name: "companyName", description: "Company or brand name" },
  { name: "unsubscribeUrl", description: "Unsubscribe link" },
  { name: "resetUrl", description: "Password reset link" },
  { name: "verifyUrl", description: "Verification link" },
  { name: "currentYear", description: "Current year (e.g. 2026)" },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface VariablesPanelProps {
  sampleValues: Record<string, string>;
  onSampleValuesChange: (values: Record<string, string>) => void;
}

export function VariablesPanel({ sampleValues, onSampleValuesChange }: VariablesPanelProps) {
  const variables = useExtractedVariables();
  const [copiedVar, setCopiedVar] = useState<string | null>(null);
  const [showCommon, setShowCommon] = useState(false);

  const handleCopy = useCallback((varName: string) => {
    navigator.clipboard.writeText(`{{${varName}}}`);
    setCopiedVar(varName);
    setTimeout(() => setCopiedVar(null), 1500);
  }, []);

  const handleSampleChange = useCallback(
    (varName: string, value: string) => {
      onSampleValuesChange({ ...sampleValues, [varName]: value });
    },
    [sampleValues, onSampleValuesChange]
  );

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Braces className="size-4 text-violet-400" />
        <h3 className="text-sm font-semibold text-slate-200">Template Variables</h3>
        <span className="ml-auto rounded-full bg-slate-700/60 px-2 py-0.5 text-[10px] font-medium text-slate-400">
          {variables.length}
        </span>
      </div>

      {/* Found variables */}
      {variables.length > 0 ? (
        <div className="space-y-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Detected in template</p>
          {variables.map(v => (
            <div
              key={v}
              className="group flex flex-col gap-1.5 rounded-lg bg-slate-800/50 px-3 py-2.5 transition-colors hover:bg-slate-800/80"
            >
              <div className="flex items-center gap-2">
                <code className="flex-1 font-mono text-xs text-violet-300">{`{{${v}}}`}</code>
                <button
                  type="button"
                  onClick={() => handleCopy(v)}
                  className="flex size-6 items-center justify-center rounded text-slate-500 opacity-0 transition-all hover:bg-slate-700 hover:text-slate-300 group-hover:opacity-100"
                  title="Copy variable"
                >
                  {copiedVar === v ? <Check className="size-3 text-green-400" /> : <Copy className="size-3" />}
                </button>
              </div>
              {/* Sample value input */}
              <input
                type="text"
                placeholder={`Sample value for ${v}`}
                value={sampleValues[v] ?? ""}
                onChange={e => handleSampleChange(v, e.target.value)}
                className="w-full rounded border border-slate-700/60 bg-slate-900/50 px-2 py-1 text-xs text-slate-300 placeholder:text-slate-600 focus:border-violet-500/50 focus:outline-none focus:ring-1 focus:ring-violet-500/30"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-700/50 px-3 py-6 text-center">
          <Braces className="mx-auto mb-2 size-6 text-slate-600" />
          <p className="text-xs text-slate-500">No variables detected yet.</p>
          <p className="mt-1 text-[10px] text-slate-600">
            Add <code className="text-violet-400/70">{"{{variableName}}"}</code> to any text block.
          </p>
        </div>
      )}

      {/* Common variables — quick insert */}
      <div>
        <button
          type="button"
          onClick={() => setShowCommon(!showCommon)}
          className="flex w-full items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-500 hover:text-slate-400"
        >
          {showCommon ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
          Common variables
        </button>

        {showCommon && (
          <div className="mt-2 space-y-1">
            {COMMON_VARIABLES.filter(cv => !variables.includes(cv.name)).map(cv => (
              <button
                key={cv.name}
                type="button"
                onClick={() => handleCopy(cv.name)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-slate-800/60"
              >
                <code className="font-mono text-[11px] text-violet-400/70">{`{{${cv.name}}}`}</code>
                <span className="flex-1 text-[10px] text-slate-600">{cv.description}</span>
                {copiedVar === cv.name ? (
                  <Check className="size-3 text-green-400" />
                ) : (
                  <Copy className="size-3 text-slate-600 opacity-0 group-hover:opacity-100" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Hint */}
      <p className="text-[10px] leading-relaxed text-slate-600">
        Variables are replaced at send time by your email service. Use the sample values above to preview how your email
        will look with real data.
      </p>
    </div>
  );
}

// ─── Export variable extraction utility for use in preview/render ──────────────

export { extractVariablesFromNode, useExtractedVariables, VARIABLE_REGEX };

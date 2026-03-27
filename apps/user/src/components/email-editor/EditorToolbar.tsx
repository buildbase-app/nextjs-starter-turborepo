"use client";

import { useCallback, useRef, useState } from "react";
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Monitor,
  Smartphone,
  Save,
  Check,
  Loader2,
  Download,
  Copy,
  Send,
  X,
} from "lucide-react";
import Link from "next/link";

import { useEmailEditorStore, useCanUndo, useCanRedo, useIsDirty } from "@/store/email-editor/email-editor.store";
import { useTemplateSave } from "@/hooks/useTemplateSave";
import { useEmailExport } from "@/hooks/useEmailExport";

interface EditorToolbarProps {
  templateId?: string;
  templateName?: string;
}

export function EditorToolbar({ templateId, templateName: _templateName }: EditorToolbarProps) {
  const { templateName, setTemplateName, undo, redo, previewMode, setPreviewMode, isSaving, nodes } =
    useEmailEditorStore();

  const canUndo = useCanUndo();
  const canRedo = useCanRedo();
  const isDirty = useIsDirty();
  const [justSaved, setJustSaved] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [showSendTest, setShowSendTest] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [sendTestFeedback, setSendTestFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const { save } = useTemplateSave();
  const { isExporting, downloadHtml, copyToClipboard, exportToHtml } = useEmailExport();

  const handleSave = useCallback(async () => {
    if (!isDirty || isSaving) return;
    const result = await save();
    if (result.success) {
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    }
  }, [isDirty, isSaving, save]);

  const handleDownloadHtml = useCallback(async () => {
    const success = await downloadHtml({
      nodes,
      fileName: `${templateName.replace(/\s+/g, "-")}.html`,
    });
    if (success) {
      setShowExportMenu(false);
    }
  }, [nodes, templateName, downloadHtml]);

  const handleSendTest = useCallback(async () => {
    if (!testEmail.includes("@") || isSendingTest || nodes.length === 0) return;
    setIsSendingTest(true);
    setSendTestFeedback(null);
    try {
      // Render HTML first
      const exported = await exportToHtml({ nodes, fileName: `${templateName}.html` });
      if (!exported) {
        setSendTestFeedback({ ok: false, msg: "Failed to render email HTML" });
        return;
      }
      // Send test
      const res = await fetch("/api/email-templates/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testEmail, subject: `[Test] ${templateName}`, html: exported.html }),
      });
      const json = (await res.json()) as { success: boolean; message?: string };
      setSendTestFeedback({ ok: json.success, msg: json.message ?? (json.success ? "Sent!" : "Failed") });
    } catch (err) {
      setSendTestFeedback({ ok: false, msg: err instanceof Error ? err.message : "Failed" });
    } finally {
      setIsSendingTest(false);
    }
  }, [testEmail, isSendingTest, nodes, templateName, exportToHtml]);

  const handleCopyHtml = useCallback(async () => {
    const success = await copyToClipboard({
      nodes,
      fileName: `${templateName}.html`,
    });
    if (success) {
      setCopyFeedback(true);
      setShowExportMenu(false);
      setTimeout(() => setCopyFeedback(false), 2000);
    }
  }, [nodes, templateName, copyToClipboard]);

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    },
    [undo, redo, handleSave]
  );

  return (
    <>
      <header
        onKeyDown={handleKeyDown}
        style={{
          height: 56,
          background: "#0A0A0F",
          borderBottom: "1px solid #1E293B",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 16px",
          flexShrink: 0,
          zIndex: 50,
        }}
      >
        {/* Back */}
        <Link
          href="/email-templates"
          style={{
            color: "#94A3B8",
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            textDecoration: "none",
          }}
          title="Back to templates"
        >
          <ArrowLeft size={16} />
          <span>Templates</span>
        </Link>

        <div style={{ width: 1, height: 20, background: "#1E293B", margin: "0 8px" }} />

        {/* Template name (inline editable) */}
        {editingName ? (
          <input
            ref={nameInputRef}
            value={templateName}
            onChange={e => setTemplateName(e.target.value)}
            onBlur={() => setEditingName(false)}
            onKeyDown={e => e.key === "Enter" && setEditingName(false)}
            autoFocus
            style={{
              background: "#1A1A24",
              border: "1px solid #6366F1",
              borderRadius: 6,
              color: "#F8FAFC",
              fontSize: 13,
              padding: "3px 8px",
              outline: "none",
              width: 220,
              maxWidth: 240,
            }}
          />
        ) : (
          <button
            onClick={() => setEditingName(true)}
            style={{
              background: "none",
              border: "none",
              color: "#F8FAFC",
              fontSize: 13,
              cursor: "text",
              padding: "3px 6px",
              borderRadius: 6,
              maxWidth: 240,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title="Click to rename"
          >
            {templateName}
            {isDirty && <span style={{ color: "#F59E0B", marginLeft: 6 }}>●</span>}
          </button>
        )}

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Undo / Redo */}
        <button onClick={undo} disabled={!canUndo} title="Undo (⌘Z)" style={iconBtnStyle(!canUndo)}>
          <Undo2 size={16} />
        </button>
        <button onClick={redo} disabled={!canRedo} title="Redo (⌘Y)" style={iconBtnStyle(!canRedo)}>
          <Redo2 size={16} />
        </button>

        <div style={{ width: 1, height: 20, background: "#1E293B", margin: "0 8px" }} />

        {/* Preview toggle */}
        <div style={{ display: "flex", background: "#1A1A24", borderRadius: 8, padding: 2, gap: 2 }}>
          <button
            onClick={() => setPreviewMode("desktop")}
            style={previewToggleStyle(previewMode === "desktop")}
            title="Desktop preview"
          >
            <Monitor size={14} />
          </button>
          <button
            onClick={() => setPreviewMode("mobile")}
            style={previewToggleStyle(previewMode === "mobile")}
            title="Mobile preview (375px)"
          >
            <Smartphone size={14} />
          </button>
        </div>

        <div style={{ width: 1, height: 20, background: "#1E293B", margin: "0 8px" }} />

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={!isDirty || isSaving}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 14px",
            borderRadius: 8,
            border: "none",
            cursor: isDirty && !isSaving ? "pointer" : "not-allowed",
            fontSize: 13,
            fontWeight: 600,
            background: justSaved ? "#10B981" : isDirty ? "#6366F1" : "#2D2D3A",
            color: isDirty || justSaved ? "#fff" : "#475569",
            transition: "background 0.2s",
          }}
        >
          {isSaving ? (
            <>
              <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Saving…
            </>
          ) : justSaved ? (
            <>
              <Check size={14} /> Saved
            </>
          ) : (
            <>
              <Save size={14} /> Save
            </>
          )}
        </button>

        <div style={{ width: 1, height: 20, background: "#1E293B", margin: "0 8px" }} />

        {/* Send Test */}
        <button
          onClick={() => {
            setShowSendTest(true);
            setSendTestFeedback(null);
          }}
          disabled={nodes.length === 0}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 14px",
            borderRadius: 8,
            border: "none",
            cursor: nodes.length > 0 ? "pointer" : "not-allowed",
            fontSize: 13,
            fontWeight: 600,
            background: "#2D2D3A",
            color: nodes.length > 0 ? "#94A3B8" : "#475569",
          }}
          title="Send a test email"
        >
          <Send size={14} /> Send Test
        </button>

        <div style={{ width: 1, height: 20, background: "#1E293B", margin: "0 8px" }} />

        {/* Export Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            disabled={nodes.length === 0 || isExporting}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 14px",
              borderRadius: 8,
              border: "none",
              cursor: nodes.length > 0 && !isExporting ? "pointer" : "not-allowed",
              fontSize: 13,
              fontWeight: 600,
              background: showExportMenu ? "#6366F1" : "#2D2D3A",
              color: nodes.length > 0 ? "#fff" : "#475569",
              transition: "background 0.2s",
            }}
            title="Export email as HTML"
          >
            {isExporting ? (
              <>
                <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Exporting…
              </>
            ) : (
              <>
                <Download size={14} /> Export
              </>
            )}
          </button>

          {/* Export menu */}
          {showExportMenu && (
            <div
              style={{
                position: "absolute",
                top: "100%",
                right: 0,
                marginTop: 8,
                background: "#1A1A24",
                border: "1px solid #334155",
                borderRadius: 8,
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                minWidth: 160,
                zIndex: 1000,
              }}
            >
              <button
                onClick={handleDownloadHtml}
                disabled={isExporting}
                style={{
                  width: "100%",
                  textAlign: "left",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 14px",
                  border: "none",
                  background: "none",
                  color: "#F8FAFC",
                  cursor: isExporting ? "not-allowed" : "pointer",
                  fontSize: 13,
                  borderBottom: "1px solid #334155",
                }}
              >
                <Download size={14} /> Download HTML
              </button>
              <button
                onClick={handleCopyHtml}
                disabled={isExporting}
                style={{
                  width: "100%",
                  textAlign: "left",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 14px",
                  border: "none",
                  background: "none",
                  color: copyFeedback ? "#10B981" : "#F8FAFC",
                  cursor: isExporting ? "not-allowed" : "pointer",
                  fontSize: 13,
                }}
              >
                {copyFeedback ? (
                  <>
                    <Check size={14} /> Copied!
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copy HTML
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Send Test Modal */}
      {showSendTest && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2000,
          }}
          onClick={e => {
            if (e.target === e.currentTarget) setShowSendTest(false);
          }}
        >
          <div
            style={{
              background: "#111118",
              border: "1px solid #1E293B",
              borderRadius: 12,
              padding: 24,
              width: 360,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#F8FAFC", margin: 0 }}>Send Test Email</h3>
              <button
                onClick={() => setShowSendTest(false)}
                style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer", padding: 2 }}
              >
                <X size={16} />
              </button>
            </div>

            <label style={{ fontSize: 12, color: "#94A3B8", display: "block", marginBottom: 6 }}>Recipient email</label>
            <input
              type="email"
              value={testEmail}
              onChange={e => setTestEmail(e.target.value)}
              placeholder="you@example.com"
              onKeyDown={e => e.key === "Enter" && void handleSendTest()}
              autoFocus
              style={{
                width: "100%",
                boxSizing: "border-box",
                background: "#1A1A24",
                border: "1px solid #334155",
                borderRadius: 8,
                color: "#F8FAFC",
                fontSize: 13,
                padding: "9px 12px",
                outline: "none",
                marginBottom: 12,
              }}
            />

            {sendTestFeedback && (
              <p
                style={{
                  fontSize: 12,
                  color: sendTestFeedback.ok ? "#10B981" : "#EF4444",
                  margin: "0 0 12px",
                }}
              >
                {sendTestFeedback.msg}
              </p>
            )}

            <button
              onClick={() => void handleSendTest()}
              disabled={isSendingTest || !testEmail.includes("@")}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 0",
                borderRadius: 8,
                border: "none",
                background: isSendingTest || !testEmail.includes("@") ? "#2D2D3A" : "#6366F1",
                color: isSendingTest || !testEmail.includes("@") ? "#475569" : "#fff",
                fontSize: 13,
                fontWeight: 600,
                cursor: isSendingTest || !testEmail.includes("@") ? "not-allowed" : "pointer",
              }}
            >
              {isSendingTest ? (
                <>
                  <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Sending…
                </>
              ) : (
                <>
                  <Send size={14} /> Send Test
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function iconBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    background: "none",
    border: "none",
    borderRadius: 6,
    padding: 6,
    color: disabled ? "#334155" : "#94A3B8",
    cursor: disabled ? "not-allowed" : "pointer",
    display: "flex",
    alignItems: "center",
  };
}

function previewToggleStyle(active: boolean): React.CSSProperties {
  return {
    background: active ? "#6366F1" : "none",
    border: "none",
    borderRadius: 6,
    padding: "4px 8px",
    color: active ? "#fff" : "#94A3B8",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
  };
}

"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useEmailEditorStore, useIsDirty } from "@/store/email-editor/email-editor.store";

const AUTOSAVE_DELAY = 3000; // 3s debounce

interface SaveResult {
  success: boolean;
  data?: { id: string; name: string };
  message?: string;
}

/**
 * Hook: persists the EmailNode tree to the DB via API routes.
 * - Manual save via `save()`
 * - Autosave on dirty after debounce
 * - Create-on-first-save for new (unsaved) templates
 */
export function useTemplateSave() {
  const router = useRouter();
  const isDirty = useIsDirty();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(async (): Promise<SaveResult> => {
    const state = useEmailEditorStore.getState();
    if (state.isSaving) return { success: false, message: "Save in progress" };
    if (!state.isDirty) return { success: true };

    state.setIsSaving(true);

    const design = JSON.stringify(state.nodes);
    const rootProps = state.nodes.find(n => n.id === "root")?.props as Record<string, unknown> | undefined;
    const subject = (rootProps?.subject as string) ?? "";

    try {
      let res: Response;

      if (state.templateId) {
        // Update existing
        res = await fetch(`/api/email-templates/${state.templateId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: state.templateName,
            subject,
            design,
          }),
        });
      } else {
        // Create new
        res = await fetch("/api/email-templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: state.templateName,
            subject,
            design,
          }),
        });
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Save failed" }));
        state.setIsSaving(false);
        return { success: false, message: err.message ?? "Save failed" };
      }

      const json = (await res.json()) as { success: boolean; data: { id: string; name: string } };

      // If new template was created, update store with the real ID and redirect
      if (!state.templateId && json.data?.id) {
        useEmailEditorStore.setState({ templateId: json.data.id });
        router.replace(`/email-templates/${json.data.id}`);
      }

      state.markSaved();
      return { success: true, data: json.data };
    } catch (err) {
      state.setIsSaving(false);
      return { success: false, message: (err as Error).message };
    }
  }, [router]);

  // Autosave: debounce dirty changes
  useEffect(() => {
    if (!isDirty) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void save();
    }, AUTOSAVE_DELAY);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isDirty, save]);

  // Warn on unsaved close
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (useEmailEditorStore.getState().isDirty) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  return { save };
}

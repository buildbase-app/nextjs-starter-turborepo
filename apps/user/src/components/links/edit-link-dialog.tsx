"use client";

import { useState, useCallback, useEffect } from "react";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@cms/ui/dialog";
import { useDomains } from "@/hooks/use-domains";
import { useUpdateLink, useLinkTags, useLinkFolders } from "@/hooks/use-shortlinks";
import type { ILink } from "@/services/shortlink";

interface EditLinkDialogProps {
  link: ILink | null;
  isOpen: boolean;
  onClose: () => void;
}

interface LinkFormState {
  url: string;
  key: string;
  domain: string;
  title: string;
  description: string;
  image: string;
  tagIds: string[];
  folderId: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
  password: string;
  expiresAt: string;
  expiredUrl: string;
}

function toFormState(link: ILink): LinkFormState {
  return {
    url: link.url,
    key: link.key,
    domain: link.domain,
    title: link.title ?? "",
    description: link.description ?? "",
    image: link.image ?? "",
    tagIds: link.tags?.map(t => t.id) ?? [],
    folderId: link.folderId ?? "",
    utmSource: link.utmSource ?? "",
    utmMedium: link.utmMedium ?? "",
    utmCampaign: link.utmCampaign ?? "",
    utmTerm: link.utmTerm ?? "",
    utmContent: link.utmContent ?? "",
    password: link.password ?? "",
    expiresAt: link.expiresAt ? new Date(link.expiresAt).toISOString().slice(0, 16) : "",
    expiredUrl: link.expiredUrl ?? "",
  };
}

function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-gray-100 pt-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="mb-2 flex w-full items-center gap-1 text-sm font-medium text-gray-700"
      >
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        {title}
      </button>
      {open && <div className="space-y-3 pl-5">{children}</div>}
    </div>
  );
}

function FormField({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
      {children}
      {hint && <p className="mt-0.5 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

export function EditLinkDialog({ link, isOpen, onClose }: EditLinkDialogProps) {
  const [form, setForm] = useState<LinkFormState>({
    url: "",
    key: "",
    domain: "",
    title: "",
    description: "",
    image: "",
    tagIds: [],
    folderId: "",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    utmTerm: "",
    utmContent: "",
    password: "",
    expiresAt: "",
    expiredUrl: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof LinkFormState, string>>>({});

  const updateLinkMutation = useUpdateLink();
  const { data: domainsData } = useDomains();
  const { data: tagsData } = useLinkTags();
  const { data: foldersData } = useLinkFolders();

  const domains = domainsData ?? [];
  const tags = tagsData?.docs ?? [];
  const folders = foldersData?.docs ?? [];

  // Populate form when link changes
  useEffect(() => {
    if (link) {
      setForm(toFormState(link));
      setErrors({});
    }
  }, [link]);

  const updateField = useCallback(<K extends keyof LinkFormState>(field: K, value: LinkFormState[K]) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => {
      if (!prev[field]) return prev;
      const { [field]: _, ...rest } = prev;
      return rest;
    });
  }, []);

  const handleTagToggle = useCallback((tagId: string) => {
    setForm(prev => ({
      ...prev,
      tagIds: prev.tagIds.includes(tagId) ? prev.tagIds.filter(id => id !== tagId) : [...prev.tagIds, tagId],
    }));
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: Partial<Record<keyof LinkFormState, string>> = {};
    if (!form.url.trim()) {
      newErrors.url = "Destination URL is required";
    } else {
      try {
        new URL(form.url);
      } catch {
        newErrors.url = "Please enter a valid URL";
      }
    }
    if (form.expiredUrl && form.expiredUrl.trim()) {
      try {
        new URL(form.expiredUrl);
      } catch {
        newErrors.expiredUrl = "Please enter a valid URL";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form.url, form.expiredUrl]);

  const handleSubmit = useCallback(() => {
    if (!link || !validate()) return;

    const payload: Record<string, unknown> = { id: link.id, url: form.url.trim() };
    if (form.key.trim()) payload.key = form.key.trim();
    if (form.domain) payload.domain = form.domain;
    payload.title = form.title.trim() || null;
    payload.description = form.description.trim() || null;
    payload.image = form.image.trim() || null;
    payload.tagIds = form.tagIds;
    payload.folderId = form.folderId || null;
    payload.utmSource = form.utmSource.trim() || null;
    payload.utmMedium = form.utmMedium.trim() || null;
    payload.utmCampaign = form.utmCampaign.trim() || null;
    payload.utmTerm = form.utmTerm.trim() || null;
    payload.utmContent = form.utmContent.trim() || null;
    payload.password = form.password.trim() || null;
    payload.expiresAt = form.expiresAt ? new Date(form.expiresAt).toISOString() : null;
    payload.expiredUrl = form.expiredUrl.trim() || null;

    updateLinkMutation.mutate(payload as Parameters<typeof updateLinkMutation.mutate>[0], {
      onSuccess: () => {
        toast.success("Link updated successfully");
        onClose();
      },
      onError: (err: Error) => {
        toast.error(err.message || "Failed to update link");
      },
    });
  }, [form, link, validate, updateLinkMutation, onClose]);

  const inputClass =
    "h-9 w-full rounded-md border border-gray-200 bg-white px-3 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300";
  const errorClass = "mt-0.5 text-xs text-red-600";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open: boolean) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Link</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Destination */}
          <FormField label="Destination URL">
            <input
              type="url"
              value={form.url}
              onChange={e => updateField("url", e.target.value)}
              className={`${inputClass} ${errors.url ? "border-red-300" : ""}`}
            />
            {errors.url && <p className={errorClass}>{errors.url}</p>}
          </FormField>

          {/* Short Link */}
          <div className="flex gap-2">
            <FormField label="Domain">
              <select
                value={form.domain}
                onChange={e => updateField("domain", e.target.value)}
                className="h-9 w-40 rounded-md border border-gray-200 bg-white px-2 text-sm"
              >
                <option value="">Default</option>
                {(Array.isArray(domains) ? domains : []).map((d: { id: string; slug: string }) => (
                  <option key={d.id} value={d.slug}>
                    {d.slug}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Key">
              <input
                type="text"
                value={form.key}
                onChange={e => updateField("key", e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </FormField>
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <FormField label="Tags">
              <div className="flex flex-wrap gap-1.5">
                {tags.map(tag => {
                  const isActive = form.tagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => handleTagToggle(tag.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                        isActive ? "ring-primary/30 ring-2" : "opacity-60 hover:opacity-100"
                      }`}
                      style={{
                        backgroundColor: tag.color ? `${tag.color}20` : "#e5e7eb",
                        color: tag.color || "#6b7280",
                      }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tag.color || "#6b7280" }} />
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </FormField>
          )}

          {/* UTM */}
          <CollapsibleSection title="UTM Parameters">
            <FormField label="Source">
              <input
                type="text"
                value={form.utmSource}
                onChange={e => updateField("utmSource", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Medium">
              <input
                type="text"
                value={form.utmMedium}
                onChange={e => updateField("utmMedium", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Campaign">
              <input
                type="text"
                value={form.utmCampaign}
                onChange={e => updateField("utmCampaign", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Term">
              <input
                type="text"
                value={form.utmTerm}
                onChange={e => updateField("utmTerm", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Content">
              <input
                type="text"
                value={form.utmContent}
                onChange={e => updateField("utmContent", e.target.value)}
                className={inputClass}
              />
            </FormField>
          </CollapsibleSection>

          {/* Options */}
          <CollapsibleSection title="Options">
            <FormField label="Password">
              <input
                type="text"
                value={form.password}
                onChange={e => updateField("password", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Expiration Date">
              <input
                type="datetime-local"
                value={form.expiresAt}
                onChange={e => updateField("expiresAt", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Expired URL">
              <input
                type="url"
                value={form.expiredUrl}
                onChange={e => updateField("expiredUrl", e.target.value)}
                className={`${inputClass} ${errors.expiredUrl ? "border-red-300" : ""}`}
              />
              {errors.expiredUrl && <p className={errorClass}>{errors.expiredUrl}</p>}
            </FormField>
            {folders.length > 0 && (
              <FormField label="Folder">
                <select
                  value={form.folderId}
                  onChange={e => updateField("folderId", e.target.value)}
                  className="h-9 w-full rounded-md border border-gray-200 bg-white px-2 text-sm"
                >
                  <option value="">No folder</option>
                  {folders.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
          </CollapsibleSection>

          {/* Social Preview */}
          <CollapsibleSection title="Social Preview">
            <FormField label="Title">
              <input
                type="text"
                value={form.title}
                onChange={e => updateField("title", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Description">
              <textarea
                value={form.description}
                onChange={e => updateField("description", e.target.value)}
                rows={2}
                className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              />
            </FormField>
            <FormField label="Image URL">
              <input
                type="url"
                value={form.image}
                onChange={e => updateField("image", e.target.value)}
                className={inputClass}
              />
            </FormField>
          </CollapsibleSection>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={updateLinkMutation.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
          >
            {updateLinkMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

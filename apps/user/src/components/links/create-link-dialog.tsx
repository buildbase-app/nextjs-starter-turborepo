"use client";

import { useState, useCallback } from "react";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@cms/ui/dialog";
import { useDomains } from "@/hooks/use-domains";
import { useCreateLink, useLinkTags, useLinkFolders } from "@/hooks/use-shortlinks";

interface CreateLinkDialogProps {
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

const INITIAL_STATE: LinkFormState = {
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
};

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

export function CreateLinkDialog({ isOpen, onClose }: CreateLinkDialogProps) {
  const [form, setForm] = useState<LinkFormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<Partial<Record<keyof LinkFormState, string>>>({});

  const createLink = useCreateLink();
  const { data: domainsData } = useDomains();
  const { data: tagsData } = useLinkTags();
  const { data: foldersData } = useLinkFolders();

  const domains = domainsData ?? [];
  const tags = tagsData?.docs ?? [];
  const folders = foldersData?.docs ?? [];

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
    if (!validate()) return;

    const payload: Record<string, unknown> = { url: form.url.trim() };
    if (form.key.trim()) payload.key = form.key.trim();
    if (form.domain) payload.domain = form.domain;
    if (form.title.trim()) payload.title = form.title.trim();
    if (form.description.trim()) payload.description = form.description.trim();
    if (form.image.trim()) payload.image = form.image.trim();
    if (form.tagIds.length > 0) payload.tagIds = form.tagIds;
    if (form.folderId) payload.folderId = form.folderId;
    if (form.utmSource.trim()) payload.utmSource = form.utmSource.trim();
    if (form.utmMedium.trim()) payload.utmMedium = form.utmMedium.trim();
    if (form.utmCampaign.trim()) payload.utmCampaign = form.utmCampaign.trim();
    if (form.utmTerm.trim()) payload.utmTerm = form.utmTerm.trim();
    if (form.utmContent.trim()) payload.utmContent = form.utmContent.trim();
    if (form.password.trim()) payload.password = form.password.trim();
    if (form.expiresAt) payload.expiresAt = new Date(form.expiresAt).toISOString();
    if (form.expiredUrl.trim()) payload.expiredUrl = form.expiredUrl.trim();

    createLink.mutate(payload as Parameters<typeof createLink.mutate>[0], {
      onSuccess: () => {
        toast.success("Link created successfully");
        setForm(INITIAL_STATE);
        setErrors({});
        onClose();
      },
      onError: (err: Error) => {
        toast.error(err.message || "Failed to create link");
      },
    });
  }, [form, validate, createLink, onClose]);

  const handleClose = useCallback(() => {
    setForm(INITIAL_STATE);
    setErrors({});
    onClose();
  }, [onClose]);

  const inputClass =
    "h-9 w-full rounded-md border border-gray-200 bg-white px-3 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300";
  const errorClass = "mt-0.5 text-xs text-red-600";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open: boolean) => {
        if (!open) handleClose();
      }}
    >
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Short Link</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Section 1: Destination */}
          <FormField label="Destination URL" hint="The URL your short link will redirect to">
            <input
              type="url"
              placeholder="https://example.com/long-url"
              value={form.url}
              onChange={e => updateField("url", e.target.value)}
              className={`${inputClass} ${errors.url ? "border-red-300" : ""}`}
            />
            {errors.url && <p className={errorClass}>{errors.url}</p>}
          </FormField>

          {/* Section 2: Short Link */}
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
            <FormField label="Key" hint="Leave blank to auto-generate">
              <input
                type="text"
                placeholder="my-link"
                value={form.key}
                onChange={e => updateField("key", e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </FormField>
          </div>

          {/* Section 3: Tags */}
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

          {/* Section 4: UTM Parameters */}
          <CollapsibleSection title="UTM Parameters">
            <FormField label="Source">
              <input
                type="text"
                placeholder="e.g. google, newsletter"
                value={form.utmSource}
                onChange={e => updateField("utmSource", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Medium">
              <input
                type="text"
                placeholder="e.g. cpc, email"
                value={form.utmMedium}
                onChange={e => updateField("utmMedium", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Campaign">
              <input
                type="text"
                placeholder="e.g. summer-sale"
                value={form.utmCampaign}
                onChange={e => updateField("utmCampaign", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Term">
              <input
                type="text"
                placeholder="e.g. running+shoes"
                value={form.utmTerm}
                onChange={e => updateField("utmTerm", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Content">
              <input
                type="text"
                placeholder="e.g. logolink, textlink"
                value={form.utmContent}
                onChange={e => updateField("utmContent", e.target.value)}
                className={inputClass}
              />
            </FormField>
          </CollapsibleSection>

          {/* Section 5: Options */}
          <CollapsibleSection title="Options">
            <FormField label="Password" hint="Users must enter this to access the link">
              <input
                type="text"
                placeholder="Optional password"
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
            <FormField label="Expired URL" hint="Redirect to this URL after expiration">
              <input
                type="url"
                placeholder="https://example.com/expired"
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

          {/* Section 6: Social Preview */}
          <CollapsibleSection title="Social Preview">
            <FormField label="Title" hint="Custom OG title for social sharing">
              <input
                type="text"
                placeholder="Custom title"
                value={form.title}
                onChange={e => updateField("title", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Description" hint="Custom OG description">
              <textarea
                placeholder="Custom description"
                value={form.description}
                onChange={e => updateField("description", e.target.value)}
                rows={2}
                className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              />
            </FormField>
            <FormField label="Image URL" hint="Custom OG image URL">
              <input
                type="url"
                placeholder="https://example.com/image.png"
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
            onClick={handleClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={createLink.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
          >
            {createLink.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Link
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

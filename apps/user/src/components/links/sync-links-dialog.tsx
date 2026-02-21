"use client";

import { useState, useCallback } from "react";
import { Loader2, AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@cms/ui/dialog";
import { useSyncLinks } from "@/hooks/use-shortlinks";

interface SyncLinksDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LinkToSync {
  domain: string;
  key: string;
  shortLink: string;
}

export function SyncLinksDialog({ isOpen, onClose }: SyncLinksDialogProps) {
  const [links, setLinks] = useState<LinkToSync[]>([{ domain: "", key: "", shortLink: "" }]);
  const [errors, setErrors] = useState<Record<number, string>>({});
  const syncLinks = useSyncLinks();

  const addLinkRow = useCallback(() => {
    setLinks(prev => [...prev, { domain: "", key: "", shortLink: "" }]);
  }, []);

  const removeLinkRow = useCallback((index: number) => {
    setLinks(prev => prev.filter((_, i) => i !== index));
    setErrors(prev => {
      const { [index]: _, ...rest } = prev;
      return rest;
    });
  }, []);

  const updateLink = useCallback(
    (index: number, field: keyof LinkToSync, value: string) => {
      setLinks(prev => {
        const updated = [...prev];
        const currentLink = updated[index];
        if (!currentLink) return prev;

        updated[index] = { ...currentLink, [field]: value };

        // Auto-generate shortLink if domain and key are provided
        if (field === "domain" || field === "key") {
          const domain = field === "domain" ? value : currentLink.domain;
          const key = field === "key" ? value : currentLink.key;
          if (domain && key) {
            updated[index].shortLink = `https://${domain}/${key}`;
          } else {
            updated[index].shortLink = "";
          }
        }

        return updated;
      });

      // Clear error for this row
      if (errors[index]) {
        setErrors(prev => {
          const { [index]: _, ...rest } = prev;
          return rest;
        });
      }
    },
    [errors]
  );

  const validateLinks = useCallback((): boolean => {
    const newErrors: Record<number, string> = {};

    links.forEach((link, index) => {
      if (!link.domain.trim()) {
        newErrors[index] = "Domain is required";
      } else if (!link.key.trim()) {
        newErrors[index] = "Key is required";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [links]);

  const handleSync = useCallback(() => {
    if (!validateLinks()) {
      toast.error("Please fix errors before syncing");
      return;
    }

    const linksToSync = links
      .filter(link => link.domain.trim() && link.key.trim())
      .map(link => ({ domain: link.domain.trim(), key: link.key.trim() }));

    if (linksToSync.length === 0) {
      toast.error("Please add at least one link to sync");
      return;
    }

    syncLinks.mutate(linksToSync, {
      onSuccess: syncedLinks => {
        toast.success(`Successfully synced ${syncedLinks.length} link(s)`);
        onClose();
        setLinks([{ domain: "", key: "", shortLink: "" }]);
        setErrors({});
      },
      onError: (error: Error) => {
        toast.error(error.message || "Failed to sync links");
      },
    });
  }, [links, validateLinks, syncLinks, onClose]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sync Public Links</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <div>
                <p className="mb-1 font-medium">Sync publicly created links</p>
                <p className="text-xs">
                  Enter the domain and key of links you created before signing up. These links will be added to your
                  account and made private.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {links.map((link, index) => (
              <div key={index} className="space-y-2 rounded-lg border border-gray-200 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Link {index + 1}</span>
                  {links.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLinkRow(index)}
                      className="text-sm text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Domain</label>
                    <input
                      type="text"
                      value={link.domain}
                      onChange={e => updateLink(index, "domain", e.target.value)}
                      placeholder="mtiny.link"
                      className={`w-full rounded-md border px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                        errors[index]
                          ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                          : "focus:border-primary focus:ring-primary border-gray-300"
                      }`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Key</label>
                    <input
                      type="text"
                      value={link.key}
                      onChange={e => updateLink(index, "key", e.target.value)}
                      placeholder="github"
                      className={`w-full rounded-md border px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                        errors[index]
                          ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                          : "focus:border-primary focus:ring-primary border-gray-300"
                      }`}
                    />
                  </div>
                </div>

                {link.shortLink && (
                  <div className="rounded-md bg-gray-50 p-2">
                    <div className="mb-0.5 text-xs text-gray-500">Short Link</div>
                    <div className="font-mono text-sm text-gray-900">{link.shortLink}</div>
                  </div>
                )}

                {errors[index] && (
                  <div className="flex items-center gap-1 text-xs text-red-600">
                    <XCircle className="h-3 w-3" />
                    {errors[index]}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addLinkRow}
            className="focus:ring-primary w-full rounded-md border border-dashed border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2"
          >
            + Add Another Link
          </button>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={onClose}
            className="focus:ring-primary rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncLinks.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary rounded-md px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {syncLinks.isPending ? (
              <>
                <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                Syncing...
              </>
            ) : (
              "Sync Links"
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

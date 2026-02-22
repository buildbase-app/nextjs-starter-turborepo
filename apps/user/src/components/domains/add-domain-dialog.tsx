"use client";

import { useState, useCallback, type FormEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@cms/ui/dialog";
import { useCreateDomain } from "@/hooks/use-domains";

interface AddDomainDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const DOMAIN_SLUG_PATTERN = /^([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

/**
 * Dialog form for adding a new custom domain.
 * Validates domain format before submission.
 */
export function AddDomainDialog({ isOpen, onClose }: AddDomainDialogProps) {
  const [slug, setSlug] = useState("");
  const [placeholder, setPlaceholder] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const createDomain = useCreateDomain();

  const resetForm = useCallback(() => {
    setSlug("");
    setPlaceholder("");
    setValidationError(null);
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const validateSlug = useCallback((value: string): boolean => {
    if (!value.trim()) {
      setValidationError("Domain name is required");
      return false;
    }

    if (value.length > 253) {
      setValidationError("Domain name must be at most 253 characters");
      return false;
    }

    if (!DOMAIN_SLUG_PATTERN.test(value)) {
      setValidationError("Invalid domain format (e.g. links.example.com or example.com)");
      return false;
    }

    setValidationError(null);
    return true;
  }, []);

  const handleSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();

      const trimmedSlug = slug.trim().toLowerCase();

      if (!validateSlug(trimmedSlug)) {
        return;
      }

      const params: { slug: string; placeholder?: string } = { slug: trimmedSlug };

      if (placeholder.trim()) {
        params.placeholder = placeholder.trim();
      }

      createDomain.mutate(params, {
        onSuccess: () => {
          handleClose();
        },
        onError: error => {
          const message = error instanceof Error ? error.message : "Failed to add domain";
          setValidationError(message);
        },
      });
    },
    [slug, placeholder, validateSlug, createDomain, handleClose]
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open: boolean) => {
        if (!open) handleClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Custom Domain</DialogTitle>
          <DialogDescription>
            Enter the domain you want to use for your short links. You will need to configure DNS records after adding
            it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="domain-slug" className="mb-1 block text-sm font-medium text-gray-700">
              Domain
            </label>
            <input
              id="domain-slug"
              type="text"
              value={slug}
              onChange={e => {
                setSlug(e.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              placeholder="links.example.com"
              className={`border-input bg-background w-full rounded-md border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                validationError ? "border-red-300 focus:ring-red-500" : "focus:ring-primary"
              }`}
              autoFocus
            />
            {validationError && <p className="mt-1 text-xs text-red-600">{validationError}</p>}
          </div>

          <div>
            <label htmlFor="domain-placeholder" className="mb-1 block text-sm font-medium text-gray-700">
              Placeholder URL (optional)
            </label>
            <input
              id="domain-placeholder"
              type="text"
              value={placeholder}
              onChange={e => setPlaceholder(e.target.value)}
              placeholder="https://example.com/my-long-url"
              className="border-input bg-background focus:ring-primary w-full rounded-md border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1"
            />
            <p className="mt-1 text-xs text-gray-500">
              Example URL shown in the link builder when this domain is selected.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <button
              type="button"
              onClick={handleClose}
              className="border-input hover:bg-accent rounded-lg border px-4 py-2 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createDomain.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
            >
              {createDomain.isPending ? "Adding..." : "Add Domain"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

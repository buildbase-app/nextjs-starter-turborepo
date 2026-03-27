"use client";

import { useEffect, useState } from "react";
import { Button } from "@cms/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@cms/ui/components/ui/dialog";
import { Input } from "@cms/ui/components/ui/input";
import { Label } from "@cms/ui/components/ui/label";
import type { AddContactDialogProps } from "./types";

export function AddContactDialog({
  open,
  onOpenChange,
  contactId,
  initialData,
  onSave,
  onSuccess,
}: AddContactDialogProps) {
  const isEditing = Boolean(contactId);
  const [email, setEmail] = useState(initialData?.email ?? "");
  const [name, setName] = useState(initialData?.name ?? "");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (open) {
      setEmail(initialData?.email ?? "");
      setName(initialData?.name ?? "");
      setError(null);
    }
  }, [open, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes("@") || isPending) return;
    setError(null);
    setIsPending(true);
    try {
      await onSave({ email: email.trim(), name: name.trim() });
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save contact");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Contact" : "Add Contact"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Update the contact details below." : "Add a new contact to your workspace audience."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={e => void handleSubmit(e)}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="contact-email">Email address *</Label>
              <Input
                id="contact-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="user@example.com"
                autoFocus
                disabled={isPending || isEditing}
                required
              />
              {isEditing && <p className="text-muted-foreground text-xs">Email cannot be changed after creation.</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact-name">Full name</Label>
              <Input
                id="contact-name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Jane Doe"
                disabled={isPending}
              />
            </div>

            {error && <p className="text-destructive text-sm">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={!email.trim().includes("@") || isPending}>
              {isPending ? (isEditing ? "Saving…" : "Adding…") : isEditing ? "Save changes" : "Add contact"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

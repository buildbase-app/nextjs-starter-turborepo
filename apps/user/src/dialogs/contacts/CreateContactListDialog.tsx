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
import { Textarea } from "@cms/ui/components/ui/textarea";
import type { CreateContactListDialogProps } from "./types";

export function CreateContactListDialog({
  open,
  onOpenChange,
  listId,
  initialData,
  onSave,
  onSuccess,
}: CreateContactListDialogProps) {
  const isEditing = Boolean(listId);
  const [name, setName] = useState(initialData?.name ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(initialData?.name ?? "");
      setDescription(initialData?.description ?? "");
      setError(null);
    }
  }, [open, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isPending) return;
    setError(null);
    setIsPending(true);
    try {
      await onSave({ name: name.trim(), description: description.trim() });
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save list");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit List" : "Create Contact List"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the list name or description."
              : "Create a named list to group contacts and reuse them across campaigns."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={e => void handleSubmit(e)}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="list-name">List name *</Label>
              <Input
                id="list-name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Premium Customers, Trial Users"
                autoFocus
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="list-description">Description</Label>
              <Textarea
                id="list-description"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Optional description of this list"
                rows={3}
                disabled={isPending}
              />
            </div>

            {error && <p className="text-destructive text-sm">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || isPending}>
              {isPending ? (isEditing ? "Saving…" : "Creating…") : isEditing ? "Save changes" : "Create list"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

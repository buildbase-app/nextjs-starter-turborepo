"use client";

import { useState, useCallback, useEffect } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@cms/ui/dialog";
import { useTransferLink } from "@/hooks/use-shortlinks";
import { useUser } from "@/store/hooks";
import { API } from "@/services";
import type { ILink } from "@/services/shortlink";

interface TransferLinkDialogProps {
  link: ILink | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TransferLinkDialog({ link, isOpen, onClose }: TransferLinkDialogProps) {
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string }>>([]);
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState(false);
  const transferLink = useTransferLink();
  const user = useUser();

  // Load workspaces when dialog opens
  // Note: For now, we'll need to implement a workspace list API or use SDK
  // This is a placeholder that shows the structure
  useEffect(() => {
    if (isOpen && user.workspaceId) {
      setIsLoadingWorkspaces(true);
      // TODO: Implement workspace list API endpoint
      // For now, we'll show a message that workspace selection needs to be implemented
      // In a real implementation, you would call an API like:
      // API.workspace.list().then(...)
      setTimeout(() => {
        setIsLoadingWorkspaces(false);
        // Placeholder: In production, replace with actual API call
        setWorkspaces([]);
      }, 100);
    }
  }, [isOpen, user.workspaceId]);

  const handleTransfer = useCallback(() => {
    if (!link || !selectedWorkspaceId) {
      return;
    }

    transferLink.mutate(
      { linkId: link.id, newWorkspaceId: selectedWorkspaceId },
      {
        onSuccess: () => {
          toast.success("Link transferred successfully");
          onClose();
          setSelectedWorkspaceId("");
        },
        onError: (error: Error) => {
          toast.error(error.message || "Failed to transfer link");
        },
      }
    );
  }, [link, selectedWorkspaceId, transferLink, onClose]);

  if (!link) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer Link</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <div>
                <p className="mb-1 font-medium">Warning: This action cannot be undone</p>
                <p className="text-xs">
                  Transferring this link will reset all stats, remove tags, folder, and webhooks. The link will be moved
                  to the selected workspace.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Link to Transfer</label>
            <div className="rounded-md border border-gray-200 bg-gray-50 p-2 text-sm">
              <div className="font-mono text-gray-900">{link.shortLink}</div>
              <div className="truncate text-gray-500">{link.url}</div>
            </div>
          </div>

          <div>
            <label htmlFor="workspace" className="mb-1 block text-sm font-medium text-gray-700">
              Target Workspace
            </label>
            {isLoadingWorkspaces ? (
              <div className="flex items-center gap-2 py-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading workspaces...
              </div>
            ) : workspaces.length === 0 ? (
              <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-500">
                No other workspaces available
              </div>
            ) : (
              <select
                id="workspace"
                value={selectedWorkspaceId}
                onChange={e => setSelectedWorkspaceId(e.target.value)}
                className="focus:border-primary focus:ring-primary w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-1"
              >
                {workspaces.map(ws => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            )}
          </div>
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
            onClick={handleTransfer}
            disabled={!selectedWorkspaceId || transferLink.isPending || isLoadingWorkspaces}
            className="bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary rounded-md px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {transferLink.isPending ? (
              <>
                <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                Transferring...
              </>
            ) : (
              "Transfer Link"
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

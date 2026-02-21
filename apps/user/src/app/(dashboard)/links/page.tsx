"use client";

import { useState, useCallback } from "react";
import { Plus, ArrowRightLeft } from "lucide-react";
import { LinkList } from "@/components/links/link-list";
import { LinkToolbar } from "@/components/links/link-toolbar";
import { CreateLinkDialog } from "@/components/links/create-link-dialog";
import { EditLinkDialog } from "@/components/links/edit-link-dialog";
import { TransferLinkDialog } from "@/components/links/transfer-link-dialog";
import { SyncLinksDialog } from "@/components/links/sync-links-dialog";
import { TagManager } from "@/components/links/tags/tag-manager";
import { FolderSidebar } from "@/components/links/folders/folder-sidebar";
import { BulkActionsBar } from "@/components/links/bulk-actions-bar";
import { ExportButton } from "@/components/links/export-button";
import { QRCodeModal } from "@/components/qr/qr-code-modal";
import type { ILink, ILinkListParams } from "@/services/shortlink";

const DEFAULT_PARAMS: ILinkListParams = {
  $page: 1,
  $limit: 20,
  sortBy: "createdAt",
  sortOrder: "desc",
};

export default function LinksPage() {
  const [params, setParams] = useState<ILinkListParams>(DEFAULT_PARAMS);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [qrLink, setQrLink] = useState<ILink | null>(null);
  const [editLink, setEditLink] = useState<ILink | null>(null);
  const [transferLink, setTransferLink] = useState<ILink | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showTagManager, setShowTagManager] = useState(false);
  const [showSyncDialog, setShowSyncDialog] = useState(false);

  const handleParamsChange = useCallback((newParams: ILinkListParams) => {
    setParams(newParams);
    setSelectedIds(new Set());
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setParams(prev => ({ ...prev, $page: page }));
    setSelectedIds(new Set());
  }, []);

  const handleSelect = useCallback((id: string, selected: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (selected) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const handleEdit = useCallback((link: ILink) => {
    setEditLink(link);
  }, []);

  const handleQrCode = useCallback((link: ILink) => {
    setQrLink(link);
  }, []);

  const handleTransfer = useCallback((link: ILink) => {
    setTransferLink(link);
  }, []);

  const handleFolderChange = useCallback((folderId: string | null | undefined) => {
    setParams(prev => ({
      ...prev,
      folderId: folderId === undefined ? undefined : folderId,
      $page: 1,
    }));
    setSelectedIds(new Set());
  }, []);

  const handleBulkComplete = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Short Links</h1>
          <p className="mt-1 text-sm text-gray-500">Create, manage, and track your short links.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSyncDialog(true)}
            className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Sync Links
          </button>
          <button
            type="button"
            onClick={() => setShowCreateDialog(true)}
            className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Link
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <LinkToolbar params={params} onChange={handleParamsChange} onManageTags={() => setShowTagManager(true)} />
        <ExportButton params={params} />
      </div>

      {/* Main content with folder sidebar */}
      <div className="flex gap-6">
        <FolderSidebar activeFolderId={params.folderId} onFolderChange={handleFolderChange} />

        <div className="min-w-0 flex-1">
          <LinkList
            params={params}
            selectedIds={selectedIds}
            onSelect={handleSelect}
            onEdit={handleEdit}
            onQrCode={handleQrCode}
            onTransfer={handleTransfer}
            onPageChange={handlePageChange}
          />
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <BulkActionsBar selectedIds={selectedIds} onClearSelection={handleBulkComplete} params={params} />
      )}

      {/* Create Link Dialog */}
      <CreateLinkDialog isOpen={showCreateDialog} onClose={() => setShowCreateDialog(false)} />

      {/* Edit Link Dialog */}
      <EditLinkDialog link={editLink} isOpen={!!editLink} onClose={() => setEditLink(null)} />

      {/* QR Code Modal */}
      {qrLink && <QRCodeModal shortLink={qrLink.shortLink} isOpen={!!qrLink} onClose={() => setQrLink(null)} />}

      {/* Tag Manager */}
      <TagManager isOpen={showTagManager} onClose={() => setShowTagManager(false)} />

      {/* Transfer Link Dialog */}
      <TransferLinkDialog link={transferLink} isOpen={!!transferLink} onClose={() => setTransferLink(null)} />

      {/* Sync Links Dialog */}
      <SyncLinksDialog isOpen={showSyncDialog} onClose={() => setShowSyncDialog(false)} />
    </div>
  );
}

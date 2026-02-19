"use client";

import { useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { useLink } from "@/hooks/use-shortlinks";
import { useWorkspaceId } from "@/store/hooks";
import { LinkDetailHeader } from "@/components/links/link-detail-header";
import { LinkComments } from "@/components/links/link-comments";
import { EditLinkDialog } from "@/components/links/edit-link-dialog";
import { QRCodeModal } from "@/components/qr/qr-code-modal";
import { AnalyticsDashboard } from "@/components/analytics";

type Tab = "analytics" | "comments";

export default function LinkDetailPage() {
  const params = useParams();
  const linkId = params.id as string;
  const workspaceId = useWorkspaceId() ?? "";
  const { data: link, isLoading, error } = useLink(linkId);
  const [activeTab, setActiveTab] = useState<Tab>("analytics");
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  const handleEdit = useCallback(() => {
    setShowEditDialog(true);
  }, []);

  const handleQrCode = useCallback(() => {
    setShowQrModal(true);
  }, []);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
        <div className="space-y-2">
          <div className="h-6 w-64 animate-pulse rounded bg-gray-100" />
          <div className="h-4 w-96 animate-pulse rounded bg-gray-100" />
        </div>
        <div className="h-64 animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  if (error || !link) {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error ? "Failed to load link details. Please try again." : "Link not found."}
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "analytics", label: "Analytics" },
    { id: "comments", label: "Comments" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <LinkDetailHeader link={link} onEdit={handleEdit} onQrCode={handleQrCode} />

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 pb-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === "analytics" && <AnalyticsDashboard workspaceId={workspaceId} linkId={linkId} />}

      {activeTab === "comments" && <LinkComments linkId={linkId} />}

      {/* Edit Dialog */}
      <EditLinkDialog
        link={showEditDialog ? link : null}
        isOpen={showEditDialog}
        onClose={() => setShowEditDialog(false)}
      />

      {/* QR Code Modal */}
      {showQrModal && (
        <QRCodeModal shortLink={link.shortLink} isOpen={showQrModal} onClose={() => setShowQrModal(false)} />
      )}
    </div>
  );
}

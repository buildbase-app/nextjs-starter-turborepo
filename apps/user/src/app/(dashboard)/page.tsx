"use client";

import { useState, useMemo } from "react";
import { OverviewStats } from "@/components/dashboard/overview-stats";
import { RecentLinks } from "@/components/dashboard/recent-links";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { ClickChart } from "@/components/analytics";
import { CreateLinkDialog } from "@/components/links/create-link-dialog";

export default function DashboardPage() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const last7DaysParams = useMemo(
    () => ({
      dateFrom: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      dateTo: new Date().toISOString(),
    }),
    []
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">Welcome back. Here's an overview of your link performance.</p>
      </div>

      {/* Quick actions */}
      <QuickActions onCreateLink={() => setShowCreateDialog(true)} />

      {/* Stats overview */}
      <OverviewStats />

      {/* Two-column layout: chart + recent links */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ClickChart queryParams={last7DaysParams} />
        <RecentLinks />
      </div>

      {/* Create Link Dialog */}
      <CreateLinkDialog isOpen={showCreateDialog} onClose={() => setShowCreateDialog(false)} />
    </div>
  );
}

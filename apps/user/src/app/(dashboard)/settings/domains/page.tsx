"use client";

import { useState, useCallback } from "react";
import { DomainList, AddDomainDialog } from "@/components/domains";

/**
 * Domain management page.
 * Lists workspace custom domains and provides an interface to add new ones.
 */
export default function DomainsPage() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const handleOpenAddDialog = useCallback(() => {
    setIsAddDialogOpen(true);
  }, []);

  const handleCloseAddDialog = useCallback(() => {
    setIsAddDialogOpen(false);
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Custom Domains</h1>
          <p className="mt-1 text-sm text-gray-500">
            Add and manage custom domains for your short links. Custom domains let you use your own branded URLs instead
            of the default mtiny.link domain.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAddDialog}
          className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
        >
          Add Domain
        </button>
      </div>

      {/* Domain List */}
      <DomainList />

      {/* Add Domain Dialog */}
      <AddDomainDialog isOpen={isAddDialogOpen} onClose={handleCloseAddDialog} />
    </div>
  );
}

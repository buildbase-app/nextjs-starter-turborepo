"use client";

import { useState, useCallback } from "react";
import { useDomains, useDeleteDomain, useVerifyDomain, useUpdateDomain } from "@/hooks/use-domains";
import { DomainConfiguration } from "./domain-configuration";
import type { IDomain } from "@/services/domain";

/**
 * Renders the list of workspace domains with verification status,
 * verify/delete/set-primary actions, and DNS configuration instructions.
 */
export function DomainList() {
  const { data: domains, isLoading, error } = useDomains();
  const deleteDomain = useDeleteDomain();
  const verifyDomain = useVerifyDomain();
  const updateDomain = useUpdateDomain();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleVerify = useCallback(
    (id: string) => {
      verifyDomain.mutate(id);
    },
    [verifyDomain]
  );

  const handleDelete = useCallback(
    (id: string) => {
      deleteDomain.mutate(id, {
        onSuccess: () => {
          setConfirmDeleteId(null);
        },
      });
    },
    [deleteDomain]
  );

  const handleSetPrimary = useCallback(
    (id: string) => {
      updateDomain.mutate({ id, primary: true });
    },
    [updateDomain]
  );

  const toggleExpanded = useCallback((id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-gray-500">Loading domains...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Failed to load domains. Please try again.
      </div>
    );
  }

  if (!domains || domains.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
        <p className="text-sm text-gray-500">
          No custom domains added yet. Add a domain to start using it with your short links.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {domains.map((domain: IDomain) => (
        <DomainCard
          key={domain.id}
          domain={domain}
          isExpanded={expandedId === domain.id}
          isConfirmingDelete={confirmDeleteId === domain.id}
          isVerifying={verifyDomain.isPending}
          isDeleting={deleteDomain.isPending}
          isUpdating={updateDomain.isPending}
          onToggleExpanded={toggleExpanded}
          onVerify={handleVerify}
          onDelete={handleDelete}
          onConfirmDelete={setConfirmDeleteId}
          onSetPrimary={handleSetPrimary}
        />
      ))}
    </div>
  );
}

// ============================================================================
// DomainCard sub-component
// ============================================================================

interface DomainCardProps {
  domain: IDomain;
  isExpanded: boolean;
  isConfirmingDelete: boolean;
  isVerifying: boolean;
  isDeleting: boolean;
  isUpdating: boolean;
  onToggleExpanded: (id: string) => void;
  onVerify: (id: string) => void;
  onDelete: (id: string) => void;
  onConfirmDelete: (id: string | null) => void;
  onSetPrimary: (id: string) => void;
}

function DomainCard({
  domain,
  isExpanded,
  isConfirmingDelete,
  isVerifying,
  isDeleting,
  isUpdating,
  onToggleExpanded,
  onVerify,
  onDelete,
  onConfirmDelete,
  onSetPrimary,
}: DomainCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Domain info */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onToggleExpanded(domain.id)}
            className="font-mono text-sm font-medium text-gray-900 hover:underline"
          >
            {domain.slug}
          </button>

          {/* Verification badge */}
          {domain.verified ? (
            <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
              Verified
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
              Pending
            </span>
          )}

          {/* Primary badge */}
          {domain.primary && (
            <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              Primary
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {!domain.verified && (
            <button
              type="button"
              onClick={() => onVerify(domain.id)}
              disabled={isVerifying}
              className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
            >
              {isVerifying ? "Verifying..." : "Verify"}
            </button>
          )}

          {!domain.primary && domain.verified && (
            <button
              type="button"
              onClick={() => onSetPrimary(domain.id)}
              disabled={isUpdating}
              className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
            >
              Set Primary
            </button>
          )}

          {isConfirmingDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onDelete(domain.id)}
                disabled={isDeleting}
                className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Confirm"}
              </button>
              <button
                type="button"
                onClick={() => onConfirmDelete(null)}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onConfirmDelete(domain.id)}
              className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Expanded DNS configuration */}
      {isExpanded && !domain.verified && (
        <div className="border-t border-gray-100 px-4 py-3">
          <DomainConfiguration slug={domain.slug} />
        </div>
      )}

      {isExpanded && domain.verified && (
        <div className="border-t border-gray-100 px-4 py-3">
          <p className="text-sm text-green-700">This domain is verified and ready to use with your short links.</p>
        </div>
      )}
    </div>
  );
}

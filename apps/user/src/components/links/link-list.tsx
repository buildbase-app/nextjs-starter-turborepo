"use client";

import { useLinks } from "@/hooks/use-shortlinks";
import { LinkCard } from "./link-card";
import type { ILink, ILinkListParams } from "@/services/shortlink";

interface LinkListProps {
  params: ILinkListParams;
  selectedIds?: Set<string>;
  onSelect?: (id: string, selected: boolean) => void;
  onEdit?: (link: ILink) => void;
  onQrCode?: (link: ILink) => void;
  onTransfer?: (link: ILink) => void;
  onPageChange?: (page: number) => void;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-lg border border-gray-200 bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="h-4 w-48 animate-pulse rounded bg-gray-100" />
              <div className="h-3 w-72 animate-pulse rounded bg-gray-100" />
            </div>
            <div className="h-4 w-16 animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-20 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LinkList({ params, selectedIds, onSelect, onEdit, onQrCode, onTransfer, onPageChange }: LinkListProps) {
  const { data, isLoading, error } = useLinks(params);

  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Failed to load links. Please try again.
      </div>
    );
  }

  const links = data?.docs ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;

  if (links.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
          <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
            />
          </svg>
        </div>
        <p className="text-sm font-medium text-gray-900">No links found</p>
        <p className="mt-1 text-sm text-gray-500">
          {params.search || params.domain || params.tagIds?.length || params.archived
            ? "Try adjusting your filters."
            : "Create your first short link to get started."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {links.map((link, index) => (
          <LinkCard
            key={link.id}
            link={link}
            index={index}
            selected={selectedIds?.has(link.id)}
            onSelect={onSelect}
            onEdit={onEdit}
            onQrCode={onQrCode}
            onTransfer={onTransfer}
          />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-100 pt-4">
          <p className="text-sm text-gray-500">
            Showing {(page - 1) * (params.$limit ?? 20) + 1}–{Math.min(page * (params.$limit ?? 20), total)} of {total}{" "}
            links
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onPageChange?.(page - 1)}
              disabled={page <= 1}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (page <= 3) {
                pageNum = i + 1;
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = page - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => onPageChange?.(pageNum)}
                  className={`rounded-md px-3 py-1.5 text-sm ${
                    pageNum === page
                      ? "bg-primary font-medium text-white"
                      : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onPageChange?.(page + 1)}
              disabled={page >= totalPages}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

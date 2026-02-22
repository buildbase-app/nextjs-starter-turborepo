"use client";

import { useRouter } from "next/navigation";
import { ExternalLink, MousePointerClick } from "lucide-react";
import { useLinks } from "@/hooks/use-shortlinks";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function truncateUrl(url: string, max = 40): string {
  if (url.length <= max) return url;
  return url.slice(0, max) + "...";
}

export function RecentLinks() {
  const router = useRouter();
  const { data, isLoading } = useLinks({
    $page: 1,
    $limit: 5,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const links = data?.docs ?? [];

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-medium text-gray-500">Recent Links</h3>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-gray-50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-500">Recent Links</h3>
        <button type="button" onClick={() => router.push("/links")} className="text-primary text-xs hover:underline">
          View all
        </button>
      </div>

      {links.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">No links created yet.</p>
      ) : (
        <div className="space-y-2">
          {links.map(link => (
            <button
              key={link.id}
              type="button"
              onClick={() => router.push(`/links/${link.id}`)}
              className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-gray-50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-sm font-medium text-gray-900">{link.shortLink}</p>
                <p className="flex items-center gap-1 truncate text-xs text-gray-400">
                  <ExternalLink className="h-3 w-3" />
                  {truncateUrl(link.url)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1 text-xs text-gray-400">
                <MousePointerClick className="h-3 w-3" />
                {link.clicks}
              </div>
              <span className="shrink-0 text-xs text-gray-400">{formatDate(link.createdAt)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

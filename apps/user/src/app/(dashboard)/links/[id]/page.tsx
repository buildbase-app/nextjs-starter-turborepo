"use client";

/**
 * Link Detail Page
 *
 * Placeholder page for viewing/editing a single short link.
 * Full UI will be built in a later phase.
 */

import { useParams } from "next/navigation";

export default function LinkDetailPage() {
  const params = useParams();
  const linkId = params.id as string;

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <h1 className="text-2xl font-semibold">Link Details</h1>
      <p className="text-muted-foreground">
        Viewing link: <code className="bg-muted px-2 py-1 rounded text-sm">{linkId}</code>
      </p>
      <p className="text-muted-foreground">Coming soon. The link detail view is under development.</p>
    </div>
  );
}

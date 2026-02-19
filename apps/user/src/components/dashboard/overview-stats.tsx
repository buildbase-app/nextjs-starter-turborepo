"use client";

import { Link2, MousePointerClick, Globe, TrendingUp } from "lucide-react";
import { useLinks } from "@/hooks/use-shortlinks";
import { useClickCount } from "@/hooks/use-analytics";
import { useDomains } from "@/hooks/use-domains";

function StatCard({
  icon: Icon,
  label,
  value,
  isLoading,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  isLoading: boolean;
}) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="bg-primary/10 flex h-10 w-10 items-center justify-center rounded-lg">
          <Icon className="text-primary h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          {isLoading ? (
            <div className="mt-0.5 h-7 w-16 animate-pulse rounded bg-gray-100" />
          ) : (
            <p className="text-2xl font-bold text-gray-900">{value}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function OverviewStats() {
  const { data: linksData, isLoading: linksLoading } = useLinks({ $page: 1, $limit: 1 });
  const { data: clickCount, isLoading: clicksLoading } = useClickCount({
    dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  const { data: domains, isLoading: domainsLoading } = useDomains();

  const totalLinks = linksData?.total ?? 0;
  const totalClicks = typeof clickCount === "number" ? clickCount : 0;
  const activeDomains = Array.isArray(domains) ? domains.length : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={Link2} label="Total Links" value={totalLinks.toLocaleString()} isLoading={linksLoading} />
      <StatCard
        icon={MousePointerClick}
        label="Clicks (30d)"
        value={totalClicks.toLocaleString()}
        isLoading={clicksLoading}
      />
      <StatCard icon={Globe} label="Active Domains" value={activeDomains} isLoading={domainsLoading} />
      <StatCard
        icon={TrendingUp}
        label="Avg Clicks/Link"
        value={totalLinks > 0 ? Math.round(totalClicks / totalLinks) : 0}
        isLoading={linksLoading || clicksLoading}
      />
    </div>
  );
}

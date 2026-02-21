"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Shield, Globe, Clock, FileText } from "lucide-react";
import { API } from "@/services";

interface FraudEventsPanelProps {
  linkId?: string;
  limit?: number;
}

const FRAUD_TYPE_LABELS: Record<string, string> = {
  bot: "Bot Traffic",
  ip_blocklist: "IP Blocklist",
  referrer_spam: "Referrer Spam",
  rate_limit: "Rate Limit",
  suspicious_pattern: "Suspicious Pattern",
};

const FRAUD_TYPE_COLORS: Record<string, string> = {
  bot: "bg-blue-100 text-blue-800",
  ip_blocklist: "bg-red-100 text-red-800",
  referrer_spam: "bg-orange-100 text-orange-800",
  rate_limit: "bg-yellow-100 text-yellow-800",
  suspicious_pattern: "bg-purple-100 text-purple-800",
};

function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString();
}

export function FraudEventsPanel({ linkId, limit = 50 }: FraudEventsPanelProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["fraud-events", linkId, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (linkId) params.append("linkId", linkId);
      params.append("limit", String(limit));

      const response = await fetch(`/api/fraud-events?${params.toString()}`);
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || "Failed to fetch fraud events");
      }
      return result.data;
    },
  });

  if (isLoading) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <div className="h-4 w-4 animate-pulse rounded bg-gray-200" />
          Loading fraud events...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Failed to load fraud events. Please try again.
      </div>
    );
  }

  const events = data || [];

  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
        <Shield className="mx-auto mb-2 h-8 w-8 text-gray-400" />
        <p className="text-sm font-medium text-gray-900">No fraud events detected</p>
        <p className="mt-1 text-xs text-gray-500">All traffic appears to be legitimate</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          <h3 className="text-sm font-semibold text-gray-900">Fraud Detection Events</h3>
          <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
            {events.length}
          </span>
        </div>
      </div>

      <div className="divide-y divide-gray-100">
        {events.map((event: any) => (
          <div key={event.id} className="px-4 py-3 hover:bg-gray-50">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      FRAUD_TYPE_COLORS[event.type] || "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {FRAUD_TYPE_LABELS[event.type] || event.type}
                  </span>
                </div>

                <p className="text-sm text-gray-700">{event.reason}</p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
                  {event.ip && (
                    <div className="flex items-center gap-1">
                      <Globe className="h-3 w-3" />
                      <span className="font-mono">{event.ip}</span>
                    </div>
                  )}
                  {event.country && (
                    <div className="flex items-center gap-1">
                      <span>🌍</span>
                      <span>{event.country}</span>
                    </div>
                  )}
                  {event.referer && (
                    <div className="flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      <span className="max-w-[200px] truncate" title={event.referer}>
                        {event.referer}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{formatDate(event.timestamp)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

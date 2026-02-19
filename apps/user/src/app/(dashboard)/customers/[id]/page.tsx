"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Mail, Hash } from "lucide-react";
import { useCustomer, useLeadEvents, useSaleEvents } from "@/hooks/use-customers";

type Tab = "leads" | "sales";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params.id as string;
  const [activeTab, setActiveTab] = useState<Tab>("leads");

  const { data: customer, isLoading, error } = useCustomer(customerId);
  const { data: leads, isLoading: leadsLoading } = useLeadEvents(customerId);
  const { data: sales, isLoading: salesLoading } = useSaleEvents(customerId);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-6">
        <div className="h-6 w-32 animate-pulse rounded bg-gray-100" />
        <div className="h-8 w-64 animate-pulse rounded bg-gray-100" />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">Customer not found.</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Back button */}
      <button
        type="button"
        onClick={() => router.push("/customers")}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to customers
      </button>

      {/* Customer info header */}
      <div className="rounded-lg border bg-white p-4">
        <h1 className="text-xl font-semibold text-gray-900">{customer.name || "Unnamed Customer"}</h1>
        <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-500">
          {customer.email && (
            <span className="flex items-center gap-1">
              <Mail className="h-3.5 w-3.5" />
              {customer.email}
            </span>
          )}
          {customer.externalId && (
            <span className="flex items-center gap-1 font-mono text-xs">
              <Hash className="h-3.5 w-3.5" />
              {customer.externalId}
            </span>
          )}
        </div>

        <div className="mt-4 flex gap-6">
          <div>
            <p className="text-xs text-gray-500">Leads</p>
            <p className="text-lg font-semibold">{customer.leadsCount}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Sales Total</p>
            <p className="text-lg font-semibold">{formatCurrency(customer.salesTotal)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Created</p>
            <p className="text-lg font-semibold">{formatDate(customer.createdAt)}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-6">
          <TabButton active={activeTab === "leads"} onClick={() => setActiveTab("leads")}>
            Lead Events
          </TabButton>
          <TabButton active={activeTab === "sales"} onClick={() => setActiveTab("sales")}>
            Sale Events
          </TabButton>
        </div>
      </div>

      {/* Tab content */}
      {activeTab === "leads" && (
        <div>
          {leadsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded bg-gray-50" />
              ))}
            </div>
          ) : !leads?.length ? (
            <p className="py-8 text-center text-sm text-gray-500">No lead events recorded.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Event</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Link ID</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Click ID</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {leads.map(event => (
                    <tr key={event.id}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{event.eventName}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{event.linkId || "—"}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{event.clickId || "—"}</td>
                      <td className="px-4 py-2.5 text-gray-500">{formatDate(event.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "sales" && (
        <div>
          {salesLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded bg-gray-50" />
              ))}
            </div>
          ) : !sales?.length ? (
            <p className="py-8 text-center text-sm text-gray-500">No sale events recorded.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Event</th>
                    <th className="px-4 py-2.5 text-right font-medium text-gray-600">Amount</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Currency</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Link ID</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sales.map(event => (
                    <tr key={event.id}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{event.eventName}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">
                        {formatCurrency(event.amount, event.currency)}
                      </td>
                      <td className="px-4 py-2.5 text-gray-500">{event.currency}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{event.linkId || "—"}</td>
                      <td className="px-4 py-2.5 text-gray-500">{formatDate(event.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
        active ? "border-primary text-primary" : "border-transparent text-gray-500 hover:text-gray-700"
      }`}
    >
      {children}
    </button>
  );
}

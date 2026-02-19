"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCustomers, useDeleteCustomer } from "@/hooks/use-customers";
import type { ICustomerListParams } from "@/services/customer";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  }).format(amount / 100);
}

export function CustomerTable() {
  const router = useRouter();
  const [params, setParams] = useState<ICustomerListParams>({ $page: 1, $limit: 20 });
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, error } = useCustomers(params);
  const deleteCustomer = useDeleteCustomer();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setParams(prev => ({ ...prev, search: searchInput || undefined, $page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleDelete = useCallback(
    (id: string) => {
      if (confirmDeleteId !== id) {
        setConfirmDeleteId(id);
        return;
      }
      deleteCustomer.mutate(id, {
        onSuccess: () => {
          toast.success("Customer deleted");
          setConfirmDeleteId(null);
        },
        onError: () => toast.error("Failed to delete customer"),
      });
    },
    [confirmDeleteId, deleteCustomer]
  );

  const customers = data?.docs ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search customers..."
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm focus:border-gray-300 focus:outline-none"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded bg-gray-50" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Failed to load customers.
        </div>
      ) : customers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-12 text-center">
          <p className="text-sm font-medium text-gray-900">No customers found</p>
          <p className="mt-1 text-sm text-gray-500">
            {params.search ? "Try a different search." : "Add your first customer to start tracking conversions."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium text-gray-600">Name</th>
                <th className="px-4 py-2.5 text-left font-medium text-gray-600">Email</th>
                <th className="px-4 py-2.5 text-left font-medium text-gray-600">External ID</th>
                <th className="px-4 py-2.5 text-right font-medium text-gray-600">Leads</th>
                <th className="px-4 py-2.5 text-right font-medium text-gray-600">Sales</th>
                <th className="px-4 py-2.5 text-left font-medium text-gray-600">Created</th>
                <th className="w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customers.map(customer => (
                <tr
                  key={customer.id}
                  className="cursor-pointer hover:bg-gray-50/50"
                  onClick={() => router.push(`/customers/${customer.id}`)}
                >
                  <td className="px-4 py-2.5 font-medium text-gray-900">{customer.name || "—"}</td>
                  <td className="px-4 py-2.5 text-gray-600">{customer.email || "—"}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{customer.externalId || "—"}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">{customer.leadsCount}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">
                    {formatCurrency(customer.salesTotal)}
                  </td>
                  <td className="px-4 py-2.5 text-gray-500">{formatDate(customer.createdAt)}</td>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        handleDelete(customer.id);
                      }}
                      className={`rounded-md p-1.5 ${
                        confirmDeleteId === customer.id
                          ? "bg-red-50 text-red-600"
                          : "text-gray-400 hover:bg-red-50 hover:text-red-600"
                      }`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-gray-500">
            {total} customer{total !== 1 ? "s" : ""}
          </p>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setParams(prev => ({ ...prev, $page: page - 1 }))}
              disabled={page <= 1}
              className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setParams(prev => ({ ...prev, $page: page + 1 }))}
              disabled={page >= totalPages}
              className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

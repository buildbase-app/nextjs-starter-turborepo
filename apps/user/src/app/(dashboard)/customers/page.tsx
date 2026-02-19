"use client";

import { useState, useCallback } from "react";
import { Plus } from "lucide-react";
import { CustomerTable, CustomerFormDialog } from "@/components/customers";

export default function CustomersPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Customers</h1>
          <p className="mt-1 text-sm text-gray-500">Track customer leads and sales from your short links.</p>
        </div>
        <button
          type="button"
          onClick={() => setIsDialogOpen(true)}
          className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      <CustomerTable />

      <CustomerFormDialog isOpen={isDialogOpen} onClose={() => setIsDialogOpen(false)} />
    </div>
  );
}

"use client";

import { useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@cms/ui/dialog";
import { Loader2 } from "lucide-react";
import { useCreateCustomer } from "@/hooks/use-customers";

const customerSchema = z.object({
  name: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  externalId: z.string().optional(),
});

type CustomerFormData = z.infer<typeof customerSchema>;

interface CustomerFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CustomerFormDialog({ isOpen, onClose }: CustomerFormDialogProps) {
  const createCustomer = useCreateCustomer();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", email: "", externalId: "" },
  });

  useEffect(() => {
    if (isOpen) {
      reset({ name: "", email: "", externalId: "" });
    }
  }, [isOpen, reset]);

  const onSubmit = useCallback(
    (data: CustomerFormData) => {
      createCustomer.mutate(
        {
          name: data.name || undefined,
          email: data.email || undefined,
          externalId: data.externalId || undefined,
        },
        {
          onSuccess: () => {
            toast.success("Customer created");
            onClose();
          },
          onError: () => toast.error("Failed to create customer"),
        }
      );
    },
    [createCustomer, onClose]
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open: boolean) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Customer</DialogTitle>
          <DialogDescription>Create a new customer for conversion tracking.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Name</label>
            <input
              {...register("name")}
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Email</label>
            <input
              {...register("email")}
              type="email"
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              placeholder="john@example.com"
            />
            {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">External ID</label>
            <input
              {...register("externalId")}
              className="h-10 w-full rounded-lg border border-gray-200 px-3 font-mono text-sm focus:border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-300"
              placeholder="cus_abc123"
            />
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createCustomer.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
            >
              {createCustomer.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

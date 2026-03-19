"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@cms/ui/components/ui/button";
import { Mail, Plus, Edit, Trash2, MailIcon, Loader2 } from "lucide-react";
import { useDialogManager, type CommonDialogProps, COMMON_DIALOG_KEYS } from "@cms/dialog-manager";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@cms/ui/components/ui/table";
import { Badge } from "@cms/ui/components/ui/badge";

interface EmailProvider {
  id: string;
  name: string;
  description?: string | null;
  type: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string | null;
  isDefault: boolean;
  isActive: boolean;
  emailsSent: number;
  createdAt: string;
  updatedAt: string;
}

async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json();
}

const EmailProvidersPage = () => {
  const [providers, setProviders] = useState<EmailProvider[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const { openDialog } = useDialogManager();

  const fetchProviders = useCallback(async () => {
    try {
      setIsLoading(true);
      const data: EmailProvider[] = await apiFetch("/api/email-providers");
      setProviders(data);
    } catch (error) {
      console.error("Failed to fetch providers:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProviders();
  }, [fetchProviders, refreshCounter]);

  const handleCreate = () => {
    const props: CommonDialogProps<typeof COMMON_DIALOG_KEYS.EMAIL_PROVIDER> = {
      mode: "create",
      onSaveProvider: async (data: Record<string, unknown>) => {
        return await apiFetch("/api/email-providers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      },
      onSuccess: () => {
        setRefreshCounter(prev => prev + 1);
      },
    };
    openDialog(COMMON_DIALOG_KEYS.EMAIL_PROVIDER, props);
  };

  const handleEdit = (provider: EmailProvider) => {
    const props: CommonDialogProps<typeof COMMON_DIALOG_KEYS.EMAIL_PROVIDER> = {
      mode: "edit",
      providerId: provider.id,
      initialData: {
        name: provider.name,
        description: provider.description ?? undefined,
        type: provider.type,
        fromName: provider.fromName,
        fromEmail: provider.fromEmail,
        isDefault: provider.isDefault,
        isActive: provider.isActive,
      },
      onFetchProvider: async (id: string) => {
        const data = await apiFetch(`/api/email-providers/${id}?includeConfig=true`);
        return {
          name: data.name,
          description: data.description,
          type: data.type,
          fromName: data.fromName,
          fromEmail: data.fromEmail,
          replyTo: data.replyTo,
          isDefault: data.isDefault,
          isActive: data.isActive,
          config: data.config as Record<string, unknown>,
        };
      },
      onSaveProvider: async (data: Record<string, unknown>, mode: "create" | "edit", id?: string) => {
        if (mode === "create") {
          return await apiFetch("/api/email-providers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
        } else if (id) {
          return await apiFetch(`/api/email-providers/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
        }
        throw new Error("Provider ID is required for edit mode");
      },
      onSuccess: () => {
        setRefreshCounter(prev => prev + 1);
      },
    };
    openDialog(COMMON_DIALOG_KEYS.EMAIL_PROVIDER, props);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this provider?")) return;
    try {
      await apiFetch(`/api/email-providers/${id}`, { method: "DELETE" });
      setRefreshCounter(prev => prev + 1);
    } catch (error) {
      console.error("Failed to delete provider:", error);
    }
  };

  const handleTest = (provider: EmailProvider) => {
    const props: CommonDialogProps<typeof COMMON_DIALOG_KEYS.TEST_EMAIL> = {
      providerId: provider.id,
      providerName: provider.name,
      onTestEmail: async (providerId: string, email: string) => {
        return await apiFetch(`/api/email-providers/${providerId}?action=test`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
      },
      onSuccess: (result: { messageId?: string; email?: string }) => {
        alert(
          `✅ Test email sent successfully!\n\nMessage ID: ${result.messageId ?? "N/A"}\n\nPlease check your inbox at ${result.email ?? ""}`
        );
      },
    };
    openDialog(COMMON_DIALOG_KEYS.TEST_EMAIL, props);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Mail className="h-5 w-5" />
              Email Providers
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage email providers for your workspace. These providers are used to send emails to your audience.
            </p>
          </div>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add Provider
          </Button>
        </div>

        {isLoading ? (
          <div className="text-muted-foreground flex items-center justify-center gap-2 py-8">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading providers...
          </div>
        ) : providers.length === 0 ? (
          <div className="text-muted-foreground py-16 text-center">
            <Mail className="mx-auto mb-4 h-10 w-10 opacity-30" />
            <p className="font-medium">No providers configured</p>
            <p className="mt-1 text-sm">Add an email provider to start sending emails from your workspace.</p>
            <Button className="mt-4" onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add Provider
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>From Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Emails Sent</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers.map(provider => (
                  <TableRow key={provider.id}>
                    <TableCell className="font-medium">
                      {provider.name}
                      {provider.isDefault && (
                        <Badge variant="secondary" className="ml-2">
                          Default
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{provider.type}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{provider.fromEmail}</span>
                      {provider.fromName && (
                        <span className="text-muted-foreground ml-1 text-xs">({provider.fromName})</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={provider.isActive ? "default" : "secondary"}>
                        {provider.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>{provider.emailsSent.toLocaleString()}</TableCell>
                    <TableCell>
                      {provider.updatedAt && (
                        <span className="text-sm" title={new Date(provider.updatedAt).toLocaleString()}>
                          {new Date(provider.updatedAt).toLocaleDateString()}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleTest(provider)} title="Send Test Email">
                          <MailIcon className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(provider)} title="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDelete(provider.id)}
                          className="text-destructive hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmailProvidersPage;

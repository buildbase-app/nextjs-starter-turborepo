"use client";

import { ThemeProvider } from "@cms/ui/components/providers/ThemeProvider";
import { ReduxProvider } from "@cms/redux/provider";
import { TanStackQueryProvider } from "@cms/tanstack-query/provider";
import { DialogProvider } from "@cms/dialog-manager/provider";
import { Toaster } from "@cms/ui/components/ui/sonner";
import { userReducer } from "@/store";
import SaaSProvider from "./SaaSProvider";
import { WorkspaceInitializer } from "@/components/WorkspaceInitializer";
import type { ReactNode } from "react";

interface AppProvidersProps {
  children: ReactNode;
}

/**
 * AppProviders - Wraps all application-level providers
 *
 * This component consolidates all provider setup to keep the layout file clean.
 * It includes:
 * - ThemeProvider: Theme management (light/dark mode)
 * - ReduxProvider: Redux state management with persistence
 * - TanStackQueryProvider: React Query for server state management
 * - DialogProvider: Dialog management system
 * - SaaSProvider: Buildbase SDK authentication and workspace management
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <Toaster richColors />
      <ReduxProvider
        additionalReducers={{
          user: userReducer,
        }}
        persistConfig={{
          key: "user-app",
          whitelist: ["user"],
        }}
      >
        <TanStackQueryProvider>
          <DialogProvider>
            <SaaSProvider>
              <WorkspaceInitializer />
              {children}
            </SaaSProvider>
          </DialogProvider>
        </TanStackQueryProvider>
      </ReduxProvider>
    </ThemeProvider>
  );
}

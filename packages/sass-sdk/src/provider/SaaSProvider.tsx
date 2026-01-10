"use client";

import { SaaSOSProvider, ApiVersion } from "@buildbase/sdk";
import React from "react";
import type { SaaSProviderProps } from "../types";
import { env } from "@cms/env";
/**
 * SaaSProvider - A wrapper around SaaSOSProvider that reads config from environment variables
 *
 * This component automatically reads SDK configuration from environment variables and
 * allows apps to pass their own callback functions for handling events and authentication.
 */
export const SaaSProvider: React.FC<SaaSProviderProps> = ({
  children,
  redirectUrl,
  onSignOut,
  handleAuthentication,
  handleEvent,
}) => {
  // Read configuration from environment variables
  // In Next.js, NEXT_PUBLIC_* variables are replaced at build time
  // Note: In packages, NEXT_PUBLIC_* vars are not available via env, so we use process.env directly
  const serverUrl = env.NEXT_PUBLIC_SAAS_SERVER_URL as string;
  const version = ApiVersion.V1;
  const orgId = env.NEXT_PUBLIC_SAAS_ORG_ID as string;
  const clientId = env.NEXT_PUBLIC_SAAS_CLIENT_ID as string;

  // Ensure all required values are strings (not undefined)
  if (!serverUrl || !orgId || !clientId) {
    console.error("[SaaSProvider] Missing required environment variables:", {
      serverUrl: !!serverUrl,
      orgId: !!orgId,
      clientId: !!clientId,
    });
  }

  return (
    <SaaSOSProvider
      serverUrl={serverUrl}
      version={version}
      orgId={orgId}
      auth={{
        clientId: clientId,
        redirectUrl: redirectUrl,
        callbacks: {
          onSignOut,
          handleAuthentication,
          handleEvent,
        } as any,
      }}
    >
      {children}
    </SaaSOSProvider>
  );
};

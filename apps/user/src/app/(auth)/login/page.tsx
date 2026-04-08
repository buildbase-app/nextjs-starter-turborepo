"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LoginLayout } from "@cms/components";
import { useSDKAuth } from "@/hooks/useSDKAuth";
import { Routes } from "@/data/routes";
import { API } from "@/services";

const LoginPage = () => {
  const { isAuthenticated, isLoading, signIn, signOut } = useSDKAuth();
  const router = useRouter();
  const hasRedirected = useRef(false);
  const hasVerified = useRef(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedAuth, setVerifiedAuth] = useState<boolean | null>(null);

  // Verify server-side auth status to prevent redirect loops
  // This handles the case where SDK thinks user is authenticated but server cookie is invalid
  const verifyServerAuth = useCallback(async () => {
    if (hasVerified.current && verifiedAuth !== null) return;

    // Reset verification state if we're re-verifying after a failed attempt
    if (hasVerified.current && verifiedAuth === false) {
      hasVerified.current = false;
    }

    if (hasVerified.current) return;
    hasVerified.current = true;
    setIsVerifying(true);

    try {
      // Check if server session is valid by calling the session endpoint
      // This endpoint validates the HTTP-only cookie on the server
      const session = await API.auth.getSession();

      if (session.authenticated) {
        // Server confirmed we're authenticated
        setVerifiedAuth(true);
      } else {
        // Server says we're not authenticated - clear SDK state
        setVerifiedAuth(false);
        hasRedirected.current = false; // Reset redirect flag to prevent loops
        try {
          await signOut();
        } catch (signOutError) {
          // Ignore signOut errors
        }
      }
    } catch (error: any) {
      // On any error, assume not authenticated to break potential loops
      // This forces a fresh login which will get a proper token
      setVerifiedAuth(false);
      hasRedirected.current = false; // Reset redirect flag to prevent loops

      try {
        await signOut();
      } catch (signOutError) {
        // Ignore signOut errors
      }
    } finally {
      setIsVerifying(false);
    }
  }, [signOut, verifiedAuth]);

  useEffect(() => {
    // When SDK says authenticated but we haven't verified with server yet
    // Also re-verify if SDK says authenticated but server said not authenticated (to handle cookie updates)
    if (!isLoading && isAuthenticated && !isVerifying) {
      if (verifiedAuth === null || verifiedAuth === false) {
        verifyServerAuth();
      }
    }

    // If SDK says not authenticated, reset verification state
    if (!isLoading && !isAuthenticated) {
      if (verifiedAuth !== null) {
        setVerifiedAuth(null);
        hasVerified.current = false;
        hasRedirected.current = false;
      }
    }
  }, [isAuthenticated, isLoading, verifiedAuth, isVerifying, verifyServerAuth]);

  useEffect(() => {
    // Prevent multiple redirects
    if (hasRedirected.current || isLoading || isVerifying) {
      return;
    }

    // Only redirect if both SDK and server verify authentication
    // verifiedAuth === true means server confirmed, verifiedAuth === null means not checked yet
    // Never redirect if verifiedAuth === false (server said not authenticated)
    if (isAuthenticated && verifiedAuth === true) {
      hasRedirected.current = true;
      router.replace(Routes.dashboard);
    }
  }, [isAuthenticated, isLoading, isVerifying, verifiedAuth, router]);

  const handleLoginClick = () => {
    signIn();
  };

  if (isLoading || isVerifying || (isAuthenticated && verifiedAuth === null)) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white dark:bg-slate-950">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.12) 0%, rgba(6,182,212,0.06) 50%, transparent 70%)",
          }}
        />
        <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-500" />
          Loading…
        </div>
      </div>
    );
  }

  if (isAuthenticated && verifiedAuth === true) {
    return null;
  }

  return <LoginLayout onLoginClick={handleLoginClick} variant="user" />;
};

export default LoginPage;

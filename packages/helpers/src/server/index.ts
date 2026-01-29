import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { AUTH_TOKEN_COOKIE_NAME } from "../auth/auth-token";
import { verifyAuthToken, type AuthenticatedUser } from "../auth/auth-middleware";

/**
 * Get the current authenticated user from the server-side request
 * This is a convenience function for API routes
 *
 * @returns The authenticated user or null if not authenticated
 */
export async function getServerUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_TOKEN_COOKIE_NAME)?.value;

    if (!token) {
      return null;
    }

    return verifyAuthToken(token);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError || error instanceof jwt.JsonWebTokenError) {
      return null;
    }
    throw error;
  }
}

/**
 * Require authentication for an API route
 * Throws an error if the user is not authenticated
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getServerUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

export type { AuthenticatedUser };

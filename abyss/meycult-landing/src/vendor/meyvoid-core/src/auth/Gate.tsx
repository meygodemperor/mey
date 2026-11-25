import type { ReactNode } from "react";

export interface GateUser {
  id: string;
  email?: string | null;
}

/** Framework-free auth gate. Host injects user + router-specific fallbacks. */
export function RequireAuth({
  user,
  loading,
  loadingFallback = null,
  loginFallback = null,
  children,
}: {
  user: GateUser | null;
  loading: boolean;
  loadingFallback?: ReactNode;
  loginFallback?: ReactNode;
  children: ReactNode;
}) {
  if (loading) return <>{loadingFallback}</>;
  if (!user) return <>{loginFallback}</>;
  return <>{children}</>;
}

import { useAuth } from "@/hooks/use-auth";
import { Dna } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { panelForRole } from "@/components/RoleGate";
import { useConvexConnectionState } from "convex/react";

/**
 * RequireAuth checks:
 * 1. Loading → show spinner
 * 2. Not authenticated → redirect to /auth?returnTo=...
 * 3. Authenticated but staff member on /dashboard → redirect to their own panel
 * 4. Otherwise → render children
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, user } = useAuth();
  const connectionState = useConvexConnectionState();
  const location = useLocation();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 20000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  // Only treat the loading as a hard connection failure when the client has
  // never managed to open a WebSocket to the backend. A client that has
  // connected before is just reconnecting and should keep waiting instead of
  // showing a misleading "server unreachable" message.
  const showConnectionError =
    slow && !(connectionState?.hasEverConnected ?? false);

  if (isLoading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <span className="relative flex size-16 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-2xl border border-primary/25" />
          <span className="flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
            <Dna className="size-7 animate-pulse text-primary" />
          </span>
        </span>
        <p className="text-sm font-bold text-foreground">صبر کنید…</p>
        <p className="text-xs text-muted-foreground">در حال بررسی دسترسی</p>
        {showConnectionError && (
          <div className="mt-2 space-y-2">
            <p className="text-xs leading-6 text-muted-foreground">
              اتصال به سرور برقرار نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem("__convexAuthJWT");
                  localStorage.removeItem("__convexAuthRefreshToken");
                  localStorage.removeItem("__convexAuthServerStateFetchTime");
                  localStorage.removeItem("__convexAuthOAuthVerifier");
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground"
            >
              تلاش دوباره
            </button>
          </div>
        )}
      </main>
    );
  }

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/auth?returnTo=${encodeURIComponent(returnTo)}`}
        replace
      />
    );
  }

  // Staff members should never land on /dashboard — redirect them to their own panel.
  const role = user?.role;
  if (role && role !== "user" && role !== "member") {
    const theirPanel = panelForRole(role);
    if (location.pathname === "/dashboard") {
      return <Navigate to={theirPanel} replace />;
    }
  }

  return children;
}

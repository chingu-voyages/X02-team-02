import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./useAuth.ts";

export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <main className="mx-auto w-full max-w-5xl p-5" aria-busy="true">
        <p role="status">Checking your session...</p>
      </main>
    );
  }

  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

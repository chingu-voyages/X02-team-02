import type { UserRole } from "@x02/shared";
import { Navigate, Outlet } from "react-router";
import { useAuth } from "./useAuth.ts";

type RequireRoleProps = {
  allowedRoles: UserRole[];
};

export function RequireRole({ allowedRoles }: RequireRoleProps) {
  const { user, status } = useAuth();

  if (status === "loading") {
    return <p role="status">Checking your session...</p>;
  }

  if (status === "anonymous") {
    return <Navigate to="/login" replace />;
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <main className="mx-auto w-full max-w-3xl p-5">
        <h1 className="mb-2 text-xl font-semibold">403 — Forbidden</h1>
        <p role="alert">
          You don't have permission to access this page.
        </p>
      </main>
    );
  }

  return <Outlet />;
}

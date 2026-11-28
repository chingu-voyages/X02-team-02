import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { AuthContext } from "./auth-context.ts";
import type { AuthContextValue } from "./auth-context.ts";
import { RequireAuth } from "./RequireAuth.tsx";

function renderProtected(status: AuthContextValue["status"]) {
  const value: AuthContextValue = {
    user:
      status === "authenticated"
        ? {
            id: "user-1",
            username: "test-user",
            email: "test@example.com",
            role: "LEARNER",
          }
        : null,
    status,
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<h1>Protected dashboard</h1>} />
          </Route>
          <Route path="/login" element={<h1>Login page</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("RequireAuth", () => {
  it("renders the protected route for authenticated users", () => {
    renderProtected("authenticated");
    expect(
      screen.getByRole("heading", { name: "Protected dashboard" }),
    ).toBeInTheDocument();
  });

  it("redirects anonymous users to login", () => {
    renderProtected("anonymous");
    expect(screen.getByRole("heading", { name: "Login page" })).toBeInTheDocument();
  });

  it("does not render a protected route while the session is loading", () => {
    renderProtected("loading");
    expect(screen.getByRole("status")).toHaveTextContent("Checking your session");
    expect(
      screen.queryByRole("heading", { name: "Protected dashboard" }),
    ).not.toBeInTheDocument();
  });
});

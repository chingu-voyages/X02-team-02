import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { AuthProvider } from "./AuthProvider.tsx";
import { useAuth } from "./useAuth.ts";
import { getMe } from "../api/auth.ts";

vi.mock("../api/auth.ts", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}));

function AuthState() {
  const { user, status } = useAuth();
  return (
    <div>
      <p>status:{status}</p>
      <p>user:{user?.username ?? "none"}</p>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("restores the signed-in user from the session on startup", async () => {
    vi.mocked(getMe).mockResolvedValue({
      user: {
        id: "user-1",
        username: "maki",
        email: "maki@example.com",
        role: "LEARNER",
      },
    });

    render(
      <AuthProvider>
        <AuthState />
      </AuthProvider>,
    );

    expect(screen.getByText("status:loading")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("status:authenticated")).toBeInTheDocument();
      expect(screen.getByText("user:maki")).toBeInTheDocument();
    });
  });

  it("treats a missing or invalid session as anonymous", async () => {
    vi.mocked(getMe).mockRejectedValue(new Error("Unauthenticated"));

    render(
      <AuthProvider>
        <AuthState />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("status:anonymous")).toBeInTheDocument();
      expect(screen.getByText("user:none")).toBeInTheDocument();
    });
  });
});

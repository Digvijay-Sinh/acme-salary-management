import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthGuard, useAuth } from "./auth-provider";

const mockReplace = vi.fn();
const mockRouter = { replace: mockReplace };
const mockGetMe = vi.fn();
const mockLogout = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
}));

vi.mock("@/services/auth.service", () => ({
  authService: {
    getMe: () => mockGetMe(),
    logout: () => mockLogout(),
  },
}));

describe("AuthGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders protected children when HR session is valid", async () => {
    mockGetMe.mockResolvedValueOnce({
      id: "hr-1",
      fullName: "Maya Lin",
      email: "maya.lin@acme.com",
      isActive: true,
      lastLoginAt: null,
    });

    render(
      <AuthGuard>
        <div>Protected HR Content</div>
      </AuthGuard>
    );

    expect(await screen.findByText("Protected HR Content")).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("redirects to /sign-in when session check fails", async () => {
    mockGetMe.mockRejectedValueOnce(new Error("Unauthorized"));

    render(
      <AuthGuard>
        <div>Protected HR Content</div>
      </AuthGuard>
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/sign-in");
    });
    expect(screen.queryByText("Protected HR Content")).not.toBeInTheDocument();
  });

  it("logs out and redirects to /sign-in when logout is triggered", async () => {
    mockGetMe.mockResolvedValueOnce({
      id: "hr-1",
      fullName: "Maya Lin",
      email: "maya.lin@acme.com",
      isActive: true,
      lastLoginAt: null,
    });
    mockLogout.mockResolvedValueOnce(undefined);

    function LogoutButton() {
      const { user, logout } = useAuth();
      return (
        <button type="button" onClick={() => void logout()}>
          Sign out {user?.fullName}
        </button>
      );
    }

    const user = userEvent.setup();
    render(
      <AuthGuard>
        <LogoutButton />
      </AuthGuard>
    );

    const btn = await screen.findByRole("button", { name: /sign out maya lin/i });
    await user.click(btn);

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith("/sign-in");
    });
  });

  it("throws when useAuth is used outside AuthGuard", () => {
    function BrokenConsumer() {
      useAuth();
      return null;
    }

    expect(() => render(<BrokenConsumer />)).toThrow(
      "useAuth must be used within AuthGuard"
    );
  });
});

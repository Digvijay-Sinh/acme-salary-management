import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardContent } from "./dashboard-content";

const mockLogout = vi.fn();

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: {
      id: "hr-1",
      fullName: "Maya Lin",
      email: "maya.lin@acme.com",
      isActive: true,
      lastLoginAt: null,
    },
    isLoading: false,
    logout: mockLogout,
  }),
}));

vi.mock("@/components/shared/theme-toggle", () => ({
  ThemeToggle: () => <button type="button">Toggle theme</button>,
}));

describe("DashboardContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays the signed-in HR user details", () => {
    render(<DashboardContent />);

    expect(
      screen.getByRole("heading", { name: "Compensation Dashboard" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Signed in as Maya Lin \(maya\.lin@acme\.com\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText("HR Session Active")).toBeInTheDocument();
  });

  it("calls logout when Sign out button is clicked", async () => {
    const user = userEvent.setup();
    render(<DashboardContent />);

    await user.click(screen.getByRole("button", { name: /sign out/i }));

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardContent } from "./dashboard-content";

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
    logout: vi.fn(),
  }),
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
});

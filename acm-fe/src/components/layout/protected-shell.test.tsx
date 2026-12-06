import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProtectedShell } from "./protected-shell";

const mockPush = vi.fn();
const mockLogout = vi.fn();
let mockPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
  }),
}));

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

describe("ProtectedShell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/dashboard";
  });

  it("renders brand link, primary navigation links, and Add employee CTA", () => {
    render(
      <ProtectedShell>
        <div>Page body</div>
      </ProtectedShell>
    );

    expect(screen.getByRole("link", { name: /acme pay/i })).toHaveAttribute(
      "href",
      "/dashboard"
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard"
    );
    expect(screen.getByRole("link", { name: "Employees" })).toHaveAttribute(
      "href",
      "/employees"
    );
    expect(screen.getByRole("link", { name: "Pay bands" })).toHaveAttribute(
      "href",
      "/pay-bands"
    );
    expect(screen.getByRole("link", { name: "Audit trail" })).toHaveAttribute(
      "href",
      "/audit-trail"
    );
    expect(screen.getByRole("link", { name: /add employee/i })).toHaveAttribute(
      "href",
      "/employees?action=add"
    );
    expect(screen.getByText("Page body")).toBeInTheDocument();
  });

  it("marks the active navigation link with aria-current='page'", () => {
    mockPathname = "/pay-bands";

    render(
      <ProtectedShell>
        <div>Pay bands content</div>
      </ProtectedShell>
    );

    expect(screen.getByRole("link", { name: "Pay bands" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute(
      "aria-current"
    );
    expect(screen.getByRole("link", { name: "Employees" })).not.toHaveAttribute(
      "aria-current"
    );
    expect(
      screen.getByRole("link", { name: "Audit trail" })
    ).not.toHaveAttribute("aria-current");
  });

  it("displays the signed-in HR Manager name, initials, and theme toggle", () => {
    render(
      <ProtectedShell>
        <div>Content</div>
      </ProtectedShell>
    );

    expect(screen.getByText("ML")).toBeInTheDocument();
    expect(screen.getByText("Maya Lin")).toBeInTheDocument();
    expect(screen.getByText("HR Manager")).toBeInTheDocument();
    expect(screen.getByText("Reporting in USD")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Toggle theme" })
    ).toBeInTheDocument();
  });

  it("marks nested routes as active and applies active yellow pill styling", () => {
    mockPathname = "/employees/emp-123";

    render(
      <ProtectedShell>
        <div>Employee detail</div>
      </ProtectedShell>
    );

    const employeesLink = screen.getByRole("link", { name: "Employees" });
    expect(employeesLink).toHaveAttribute("aria-current", "page");
    expect(employeesLink).toHaveClass("bg-yellow", "text-on-yellow");
    expect(
      screen.getByRole("link", { name: "Dashboard" })
    ).not.toHaveAttribute("aria-current");
  });

  it("navigates to /employees?search=... when quick search is submitted", async () => {
    const user = userEvent.setup();
    render(
      <ProtectedShell>
        <div>Content</div>
      </ProtectedShell>
    );

    const searchInput = screen.getByRole("searchbox", {
      name: /search employees/i,
    });
    await user.type(searchInput, "Elena Rostova{enter}");

    expect(mockPush).toHaveBeenCalledWith("/employees?search=Elena%20Rostova");
  });

  it("navigates to /employees when quick search is submitted empty", async () => {
    const user = userEvent.setup();
    render(
      <ProtectedShell>
        <div>Content</div>
      </ProtectedShell>
    );

    const searchInput = screen.getByRole("searchbox", {
      name: /search employees/i,
    });
    await user.type(searchInput, "   {enter}");

    expect(mockPush).toHaveBeenCalledWith("/employees");
  });

  it("calls logout when Sign out button is clicked", async () => {
    const user = userEvent.setup();
    render(
      <ProtectedShell>
        <div>Content</div>
      </ProtectedShell>
    );

    await user.click(screen.getByRole("button", { name: /sign out/i }));

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});

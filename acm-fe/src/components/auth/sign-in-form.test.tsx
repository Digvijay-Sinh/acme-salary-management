import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { SignInForm } from "./sign-in-form";

const mockReplace = vi.fn();
const mockLogin = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

vi.mock("@/services/auth.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/auth.service")>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      login: (...args: unknown[]) => mockLogin(...args),
    },
  };
});

describe("SignInForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows validation error when submitted empty", async () => {
    const user = userEvent.setup();
    render(<SignInForm />);

    await user.click(screen.getByRole("button", { name: /sign in to workspace/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /enter your acme work email and password/i
    );
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();
    render(<SignInForm />);

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");
  });

  it("displays API error message on failed login", async () => {
    mockLogin.mockRejectedValueOnce(new ApiError(401, "Invalid email or password"));
    const user = userEvent.setup();
    render(<SignInForm />);

    await user.type(screen.getByLabelText(/work email/i), "maya.lin@acme.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in to workspace/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password"
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("redirects to /dashboard on successful HR login", async () => {
    mockLogin.mockResolvedValueOnce({
      id: "hr-1",
      fullName: "Maya Lin",
      email: "maya.lin@acme.com",
      isActive: true,
      lastLoginAt: null,
    });
    const user = userEvent.setup();
    render(<SignInForm />);

    await user.type(screen.getByLabelText(/work email/i), "maya.lin@acme.com");
    await user.type(screen.getByLabelText("Password"), "AcmeHr2026!");
    await user.click(screen.getByRole("button", { name: /sign in to workspace/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "maya.lin@acme.com",
        password: "AcmeHr2026!",
      });
      expect(mockReplace).toHaveBeenCalledWith("/dashboard");
    });
  });
});

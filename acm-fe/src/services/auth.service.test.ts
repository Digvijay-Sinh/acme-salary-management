import { beforeEach, describe, expect, it, vi } from "vitest";
import { authService, loginSchema } from "./auth.service";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe("loginSchema", () => {
  it("accepts and trims valid work email and password", () => {
    const parsed = loginSchema.safeParse({
      email: "  maya.lin@acme.com  ",
      password: "AcmeHr2026!",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        email: "maya.lin@acme.com",
        password: "AcmeHr2026!",
      });
    }
  });

  it("rejects invalid email and empty password", () => {
    const badEmail = loginSchema.safeParse({
      email: "not-an-email",
      password: "secret",
    });
    expect(badEmail.success).toBe(false);

    const emptyPassword = loginSchema.safeParse({
      email: "maya.lin@acme.com",
      password: "",
    });
    expect(emptyPassword.success).toBe(false);
  });
});

describe("authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("login posts credentials and unwraps user", async () => {
    const user = {
      id: "hr-1",
      fullName: "Maya Lin",
      email: "maya.lin@acme.com",
      isActive: true,
      lastLoginAt: null,
    };
    mockApiFetch.mockResolvedValueOnce({ user });

    const result = await authService.login({
      email: "maya.lin@acme.com",
      password: "AcmeHr2026!",
    });

    expect(mockApiFetch).toHaveBeenCalledWith("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "maya.lin@acme.com",
        password: "AcmeHr2026!",
      }),
    });
    expect(result).toEqual(user);
  });

  it("getMe fetches /auth/me and unwraps user", async () => {
    const user = {
      id: "hr-1",
      fullName: "Maya Lin",
      email: "maya.lin@acme.com",
      isActive: true,
      lastLoginAt: null,
    };
    mockApiFetch.mockResolvedValueOnce({ user });

    const result = await authService.getMe();

    expect(mockApiFetch).toHaveBeenCalledWith("/auth/me", { method: "GET" });
    expect(result).toEqual(user);
  });

  it("logout posts to /auth/logout", async () => {
    mockApiFetch.mockResolvedValueOnce(null);

    await authService.logout();

    expect(mockApiFetch).toHaveBeenCalledWith("/auth/logout", {
      method: "POST",
    });
  });

  it("warmUp fetches /api/health with no-store and returns true when ok", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    const controller = new AbortController();

    const ok = await authService.warmUp(controller.signal);

    expect(fetchSpy).toHaveBeenCalledWith("/api/health", {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    expect(ok).toBe(true);
    fetchSpy.mockRestore();
  });

  it("warmUp returns false when health endpoint responds non-ok", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 503 }));

    const ok = await authService.warmUp();

    expect(ok).toBe(false);
    fetchSpy.mockRestore();
  });
});

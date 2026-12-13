import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your ACME work email and password to continue.")
    .email("Please enter a valid work email address."),
  password: z
    .string()
    .min(1, "Enter your ACME work email and password to continue."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export interface HrUser {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
}

interface AuthUserResponse {
  user: HrUser;
}

export const authService = {
  async login(values: LoginFormValues): Promise<HrUser> {
    const data = await apiFetch<AuthUserResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(values),
    });
    return data.user;
  },

  async getMe(): Promise<HrUser> {
    const data = await apiFetch<AuthUserResponse>("/auth/me", {
      method: "GET",
    });
    return data.user;
  },

  async logout(): Promise<void> {
    await apiFetch<null>("/auth/logout", {
      method: "POST",
    });
  },

  /** Pings the same-origin health rewrite to wake a cold-started instance. */
  async warmUp(signal?: AbortSignal): Promise<boolean> {
    const response = await fetch("/api/health", {
      method: "GET",
      cache: "no-store",
      signal,
    });
    return response.ok;
  },
};

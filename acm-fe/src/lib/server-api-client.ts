import { cookies } from "next/headers";
import { getApiBaseUrl } from "@/lib/api-client";

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

/**
 * Performs an authenticated server-side GET request forwarding incoming request cookies.
 * Returns null if the request fails or the session is not yet authenticated.
 */
export async function serverApiGet<T>(path: string): Promise<T | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(`${getApiBaseUrl()}${path}`, {
      method: "GET",
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
    if (!payload?.success || payload.data === undefined) {
      return null;
    }

    return payload.data;
  } catch {
    return null;
  }
}

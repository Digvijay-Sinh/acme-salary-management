const DEFAULT_BROWSER_API_BASE_URL = "/api/v1";
const DEFAULT_SERVER_BACKEND_ORIGIN = "http://localhost:4000";

export function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }

  if (typeof window !== "undefined") {
    return DEFAULT_BROWSER_API_BASE_URL;
  }

  const origin = (
    process.env.BACKEND_API_URL ??
    process.env.API_BASE_URL ??
    DEFAULT_SERVER_BACKEND_ORIGIN
  ).replace(/\/+$/, "");

  return `${origin}/api/v1`;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly errors?: unknown;

  constructor(status: number, message: string, code = "API_ERROR", errors?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  code?: string;
  data?: T;
}

let inFlightRefresh: Promise<boolean> | null = null;
let unauthorizedHandler: (() => void) | null = null;

/** Registers a callback invoked when token refresh fails and the session is unauthorized. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function attemptTokenRefresh(): Promise<boolean> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

async function fetchWithAuthRetry(
  path: string,
  options: RequestInit = {},
  hasRetried = false
): Promise<Response> {
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const isAuthBypassPath = path === "/auth/login" || path === "/auth/refresh";

  if (response.status === 401 && !hasRetried && !isAuthBypassPath) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return fetchWithAuthRetry(path, options, true);
    }
    unauthorizedHandler?.();
  }

  if (response.status === 401 && hasRetried && !isAuthBypassPath) {
    unauthorizedHandler?.();
  }

  return response;
}

async function parseAndThrowApiError(
  response: Response,
  fallbackMessage: string
): Promise<never> {
  const payload = (await response.json().catch(() => null)) as
    | (ApiEnvelope<unknown> & { errors?: unknown })
    | null;
  throw new ApiError(
    response.status,
    payload?.message ?? fallbackMessage,
    payload?.code ?? "API_ERROR",
    payload?.errors
  );
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  hasRetried = false
): Promise<T> {
  const response = await fetchWithAuthRetry(path, options, hasRetried);

  const payload = (await response.json().catch(() => null)) as
    | (ApiEnvelope<T> & { errors?: unknown })
    | null;

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      response.status,
      payload?.message ?? "Request failed",
      payload?.code ?? "API_ERROR",
      payload?.errors
    );
  }

  return payload.data as T;
}

function parseFilenameFromContentDisposition(header: string | null): string | null {
  if (!header) return null;
  const match = /filename\*?=(?:UTF-8''|"?)([^";\n]+)"?/i.exec(header);
  return match?.[1] ? decodeURIComponent(match[1].replace(/"/g, "")) : null;
}

export async function apiFetchBlob(
  path: string,
  options: RequestInit = {}
): Promise<{ blob: Blob; filename: string | null }> {
  const response = await fetchWithAuthRetry(path, options);

  if (!response.ok) {
    return parseAndThrowApiError(response, "Download failed");
  }

  const blob = await response.blob();
  const filename = parseFilenameFromContentDisposition(
    response.headers.get("Content-Disposition")
  );
  return { blob, filename };
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiFetch,
  apiFetchBlob,
  setUnauthorizedHandler,
} from "./api-client";

describe("apiFetch", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.unstubAllGlobals();
  });

  it("includes credentials and returns parsed data on success", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: true, data: { id: "1", email: "hr@acme.com" } }),
        { status: 200 }
      )
    );

    const data = await apiFetch<{ id: string; email: string }>("/auth/me");

    expect(data).toEqual({ id: "1", email: "hr@acme.com" });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/api/v1/auth/me",
      expect.objectContaining({ credentials: "include" })
    );
  });

  it("retries once after refreshing token on 401", async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, message: "Expired" }), {
          status: 401,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { user: { id: "1" } } }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { user: { id: "1" } } }), {
          status: 200,
        })
      );

    const data = await apiFetch<{ user: { id: string } }>("/auth/me");

    expect(data).toEqual({ user: { id: "1" } });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "http://localhost:4000/api/v1/auth/refresh",
      expect.objectContaining({ method: "POST", credentials: "include" })
    );
  });

  it("throws ApiError and invokes unauthorized handler when refresh fails on 401", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, message: "Unauthorized" }), {
          status: 401,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, message: "Refresh failed" }), {
          status: 401,
        })
      );

    await expect(apiFetch("/auth/me")).rejects.toThrow(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("deduplicates concurrent 401 refresh calls into a single /auth/refresh request", async () => {
    fetchMock.mockImplementation((input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/auth/refresh")) {
        return Promise.resolve(
          new Response(JSON.stringify({ success: true, data: { user: { id: "1" } } }), {
            status: 200,
          })
        );
      }

      const callCountForUrl = fetchMock.mock.calls.filter(
        ([calledUrl]) => String(calledUrl) === url
      ).length;

      if (callCountForUrl === 1) {
        return Promise.resolve(
          new Response(JSON.stringify({ success: false, message: "Expired" }), {
            status: 401,
          })
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ success: true, data: { path: url } }), {
          status: 200,
        })
      );
    });

    const [resA, resB] = await Promise.all([
      apiFetch<{ path: string }>("/employees"),
      apiFetch<{ path: string }>("/dashboard/summary"),
    ]);

    expect(resA.path).toContain("/employees");
    expect(resB.path).toContain("/dashboard/summary");

    const refreshCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).endsWith("/auth/refresh")
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("apiFetchBlob returns blob and parsed Content-Disposition filename", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(new Blob(["excel-bytes"]), {
        status: 200,
        headers: {
          "Content-Disposition":
            'attachment; filename="acme-employees-export.xlsx"',
        },
      })
    );

    const result = await apiFetchBlob("/employees/export");
    expect(result.filename).toBe("acme-employees-export.xlsx");
    expect(result.blob).toBeInstanceOf(Blob);
  });

  it("apiFetchBlob throws ApiError with errors array on failure", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          message: "Export failed",
          code: "EXPORT_ERROR",
          errors: [{ field: "scope", reason: "invalid" }],
        }),
        { status: 400 }
      )
    );

    await expect(apiFetchBlob("/employees/export")).rejects.toMatchObject({
      status: 400,
      code: "EXPORT_ERROR",
      errors: [{ field: "scope", reason: "invalid" }],
    });
  });
});

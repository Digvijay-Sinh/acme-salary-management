import { beforeEach, describe, expect, it, vi } from "vitest";
import { orgLevelSchema, orgLevelsService } from "./org-levels.service";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe("orgLevelSchema", () => {
  it("trims and uppercases code, trims name, and accepts positive integer rankOrder", () => {
    const parsed = orgLevelSchema.safeParse({
      code: " ic4 ",
      name: " Senior Engineer ",
      rankOrder: 4,
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        code: "IC4",
        name: "Senior Engineer",
        rankOrder: 4,
      });
    }
  });

  it("rejects empty code, empty name, and non-positive or decimal rankOrder", () => {
    expect(
      orgLevelSchema.safeParse({ code: "  ", name: "Senior", rankOrder: 1 }).success
    ).toBe(false);
    expect(
      orgLevelSchema.safeParse({ code: "IC4", name: "", rankOrder: 1 }).success
    ).toBe(false);
    expect(
      orgLevelSchema.safeParse({ code: "IC4", name: "Senior", rankOrder: 0 }).success
    ).toBe(false);
    expect(
      orgLevelSchema.safeParse({ code: "IC4", name: "Senior", rankOrder: 2.5 }).success
    ).toBe(false);
  });
});

describe("orgLevelsService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("list fetches /org-levels with optional encoded search query", async () => {
    const orgLevels = [
      {
        id: "ol-1",
        code: "IC4",
        name: "Senior Engineer",
        rankOrder: 4,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    mockApiFetch.mockResolvedValue({ orgLevels });

    const all = await orgLevelsService.list();
    expect(mockApiFetch).toHaveBeenCalledWith("/org-levels", { method: "GET" });
    expect(all).toEqual(orgLevels);

    await orgLevelsService.list(" IC4 ");
    expect(mockApiFetch).toHaveBeenCalledWith("/org-levels?search=IC4", { method: "GET" });
  });

  it("create, update, and remove call the corresponding endpoints", async () => {
    const orgLevel = {
      id: "ol-1",
      code: "IC4",
      name: "Senior Engineer",
      rankOrder: 4,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    mockApiFetch.mockResolvedValueOnce({ orgLevel });
    const created = await orgLevelsService.create({
      code: "IC4",
      name: "Senior Engineer",
      rankOrder: 4,
    });
    expect(mockApiFetch).toHaveBeenCalledWith("/org-levels", {
      method: "POST",
      body: JSON.stringify({ code: "IC4", name: "Senior Engineer", rankOrder: 4 }),
    });
    expect(created).toEqual(orgLevel);

    mockApiFetch.mockResolvedValueOnce({ orgLevel: { ...orgLevel, name: "Staff" } });
    const updated = await orgLevelsService.update("ol-1", { name: "Staff" });
    expect(mockApiFetch).toHaveBeenCalledWith("/org-levels/ol-1", {
      method: "PATCH",
      body: JSON.stringify({ name: "Staff" }),
    });
    expect(updated.name).toBe("Staff");

    mockApiFetch.mockResolvedValueOnce(null);
    await orgLevelsService.remove("ol-1");
    expect(mockApiFetch).toHaveBeenCalledWith("/org-levels/ol-1", { method: "DELETE" });
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { jobGroupSchema, jobGroupsService } from "./job-groups.service";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe("jobGroupsService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates jobGroupSchema and normalizes code to uppercase", () => {
    const parsed = jobGroupSchema.parse({
      code: " eng ",
      name: " Engineering ",
      description: " Software engineering ",
    });

    expect(parsed).toEqual({
      code: "ENG",
      name: "Engineering",
      description: "Software engineering",
    });
  });

  it("lists job groups with optional encoded search query", async () => {
    mockApiFetch.mockResolvedValue({ jobGroups: [] });

    await jobGroupsService.list(" eng & prod ");

    expect(mockApiFetch).toHaveBeenCalledWith(
      "/job-groups?search=eng%20%26%20prod",
      { method: "GET" }
    );
  });

  it("creates and updates job groups converting empty description to null", async () => {
    mockApiFetch.mockResolvedValue({
      jobGroup: { id: "jg-1", code: "ENG", name: "Engineering", description: null },
    });

    await jobGroupsService.create({ code: "ENG", name: "Engineering", description: "  " });
    expect(mockApiFetch).toHaveBeenCalledWith("/job-groups", {
      method: "POST",
      body: JSON.stringify({ code: "ENG", name: "Engineering", description: null }),
    });

    await jobGroupsService.update("jg-1", { name: "Core Engineering" });
    expect(mockApiFetch).toHaveBeenCalledWith("/job-groups/jg-1", {
      method: "PATCH",
      body: JSON.stringify({ name: "Core Engineering" }),
    });
  });

  it("deletes a job group by id", async () => {
    mockApiFetch.mockResolvedValue(null);

    await jobGroupsService.remove("jg-1");

    expect(mockApiFetch).toHaveBeenCalledWith("/job-groups/jg-1", {
      method: "DELETE",
    });
  });
});

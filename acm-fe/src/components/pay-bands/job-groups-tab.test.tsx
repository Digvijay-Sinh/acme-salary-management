import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { JobGroupsTab } from "./job-groups-tab";

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockRemove = vi.fn();

vi.mock("@/services/job-groups.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/job-groups.service")
  >("@/services/job-groups.service");
  return {
    ...actual,
    jobGroupsService: {
      list: vi.fn(),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
      remove: (...args: unknown[]) => mockRemove(...args),
    },
  };
});

const SAMPLE_JOB_GROUPS = [
  {
    id: "jg-1",
    code: "ENG",
    name: "Engineering",
    description: "Software engineering roles",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("JobGroupsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders job groups table, triggers search, validates Add form, surfaces 409 alert, and creates", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onRefresh = vi.fn();

    render(
      <JobGroupsTab
        jobGroups={SAMPLE_JOB_GROUPS}
        loading={false}
        error={null}
        searchValue=""
        onSearchChange={onSearchChange}
        onRefresh={onRefresh}
      />
    );

    expect(screen.getByText("ENG")).toBeInTheDocument();
    expect(screen.getByText("Engineering")).toBeInTheDocument();
    expect(screen.getByText("Software engineering roles")).toBeInTheDocument();

    await user.type(
      screen.getByRole("searchbox", { name: /search job groups/i }),
      "ENG"
    );
    expect(onSearchChange).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /add job group/i }));
    await user.click(screen.getByRole("button", { name: /create job group/i }));

    expect(
      await screen.findByText(/job group code is required/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/job group name is required/i)
    ).toBeInTheDocument();

    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        'Job group with code "ENG" already exists',
        "JOB_GROUP_CONFLICT"
      )
    );

    await user.type(screen.getByLabelText("Code"), "eng");
    await user.type(screen.getByLabelText("Name"), "Engineering");
    await user.click(screen.getByRole("button", { name: /create job group/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Job group with code "ENG" already exists'
    );

    mockCreate.mockResolvedValueOnce({
      id: "jg-2",
      code: "PROD",
      name: "Product",
      description: "Product management",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    await user.clear(screen.getByLabelText("Code"));
    await user.type(screen.getByLabelText("Code"), "prod");
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Product");
    await user.type(screen.getByLabelText("Description"), "Product management");
    await user.click(screen.getByRole("button", { name: /create job group/i }));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenLastCalledWith({
        code: "PROD",
        name: "Product",
        description: "Product management",
      });
      expect(onRefresh).toHaveBeenCalled();
    });
  });

  it("edits a job group and surfaces 409 in-use block on delete before succeeding", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    mockUpdate.mockResolvedValueOnce({
      ...SAMPLE_JOB_GROUPS[0],
      name: "Core Engineering",
    });

    render(
      <JobGroupsTab
        jobGroups={SAMPLE_JOB_GROUPS}
        loading={false}
        error={null}
        searchValue=""
        onSearchChange={vi.fn()}
        onRefresh={onRefresh}
      />
    );

    await user.click(screen.getByRole("button", { name: "Edit ENG" }));
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Core Engineering");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith("jg-1", {
        code: "ENG",
        name: "Core Engineering",
        description: "Software engineering roles",
      });
    });

    await user.click(screen.getByRole("button", { name: "Delete ENG" }));
    mockRemove.mockRejectedValueOnce(
      new ApiError(
        409,
        'Cannot delete job group "ENG" because it is referenced by 2 pay bands.',
        "JOB_GROUP_IN_USE"
      )
    );
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Cannot delete job group "ENG" because it is referenced by 2 pay bands.'
    );

    mockRemove.mockResolvedValueOnce(undefined);
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith("jg-1");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});

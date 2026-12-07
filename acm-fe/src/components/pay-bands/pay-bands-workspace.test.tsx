import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { PayBandsWorkspace } from "./pay-bands-workspace";

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

const mockList = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockRemove = vi.fn();

const mockJobGroupsList = vi.fn();
const mockLocationsList = vi.fn();
const mockCurrenciesList = vi.fn();
const mockPayBandsList = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
  }),
  useSearchParams: () => mockSearchParams,
}));

vi.mock("@/services/org-levels.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/org-levels.service")
  >("@/services/org-levels.service");
  return {
    ...actual,
    orgLevelsService: {
      list: (...args: unknown[]) => mockList(...args),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
      remove: (...args: unknown[]) => mockRemove(...args),
    },
  };
});

vi.mock("@/services/job-groups.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/job-groups.service")
  >("@/services/job-groups.service");
  return {
    ...actual,
    jobGroupsService: {
      list: (...args: unknown[]) => mockJobGroupsList(...args),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
  };
});

vi.mock("@/services/locations.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/locations.service")
  >("@/services/locations.service");
  return {
    ...actual,
    locationsService: {
      list: (...args: unknown[]) => mockLocationsList(...args),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
  };
});

vi.mock("@/services/currencies.service", () => ({
  currenciesService: {
    list: (...args: unknown[]) => mockCurrenciesList(...args),
  },
}));

vi.mock("@/services/pay-bands.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/pay-bands.service")
  >("@/services/pay-bands.service");
  return {
    ...actual,
    payBandsService: {
      list: (...args: unknown[]) => mockPayBandsList(...args),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
  };
});

const SAMPLE_ORG_LEVELS = [
  {
    id: "ol-1",
    code: "IC4",
    name: "Senior Engineer",
    rankOrder: 4,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "ol-2",
    code: "M4",
    name: "Engineering Manager",
    rankOrder: 4,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("PayBandsWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    mockList.mockResolvedValue(SAMPLE_ORG_LEVELS);
    mockPayBandsList.mockResolvedValue([]);
    mockJobGroupsList.mockResolvedValue([
      {
        id: "jg-1",
        code: "ENG",
        name: "Engineering",
        description: "Software engineering",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ]);
    mockLocationsList.mockResolvedValue([
      {
        id: "loc-1",
        country: "India",
        payMultiplier: 0.45,
        currencyCode: "INR",
        currency: {
          code: "INR",
          name: "Indian Rupee",
          symbol: "₹",
          usdExchangeRate: 83.5,
        },
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ]);
    mockCurrenciesList.mockResolvedValue([
      { code: "INR", name: "Indian Rupee", symbol: "₹", usdExchangeRate: 83.5 },
      { code: "USD", name: "US Dollar", symbol: "$", usdExchangeRate: 1 },
    ]);
  });

  it("renders summary bento cards with live counts and defaults to Org Levels tab", async () => {
    render(<PayBandsWorkspace />);

    expect(
      await screen.findByTestId("org-levels-count")
    ).toHaveTextContent("2");
    expect(await screen.findByTestId("job-groups-count")).toHaveTextContent("1");
    expect(await screen.findByTestId("locations-count")).toHaveTextContent("1");

    expect(screen.getByRole("tab", { name: "Org levels" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByText("IC4")).toBeInTheDocument();
    expect(screen.getByText("Senior Engineer")).toBeInTheDocument();
    expect(screen.getByText("M4")).toBeInTheDocument();
  });

  it("syncs tab changes and multi-word search input to URL query params", async () => {
    const user = userEvent.setup();
    render(<PayBandsWorkspace />);

    await screen.findByText("IC4");

    await user.click(screen.getByRole("tab", { name: "Job groups" }));
    expect(mockReplace).toHaveBeenCalledWith("/pay-bands?tab=job-groups");

    await user.click(screen.getByRole("tab", { name: "Locations" }));
    expect(mockReplace).toHaveBeenCalledWith("/pay-bands?tab=locations");

    const searchInput = screen.getByRole("searchbox", {
      name: /search org levels/i,
    });
    await user.type(searchInput, "Senior ");
    expect(mockReplace).toHaveBeenLastCalledWith(
      "/pay-bands?tab=org-levels&search=Senior+"
    );
  });

  it("selects tab from URL searchParams and fetches count without search on non-org-levels tab", async () => {
    mockSearchParams = new URLSearchParams("tab=job-groups&search=ENG");
    render(<PayBandsWorkspace />);

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledWith();
      expect(mockJobGroupsList).toHaveBeenCalledWith("ENG");
    });

    expect(screen.getByRole("tab", { name: "Job groups" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("button", { name: /add job group/i })).toBeInTheDocument();
  });

  it("validates Add Org Level form, displays 409 server error alert, and creates on valid submit", async () => {
    const user = userEvent.setup();
    render(<PayBandsWorkspace />);

    await screen.findByText("IC4");

    await user.click(screen.getByRole("button", { name: /add org level/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    // Submit empty to trigger Zod field-level validation
    await user.click(screen.getByRole("button", { name: /create org level/i }));
    expect(
      await screen.findByText(/org level code is required/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/org level name is required/i)
    ).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();

    // Fill valid fields and simulate 409 conflict
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        'Org level with code "IC4" already exists',
        "ORG_LEVEL_CONFLICT"
      )
    );

    await user.type(screen.getByLabelText("Code"), "ic4");
    await user.type(screen.getByLabelText("Name"), "Senior Engineer");
    await user.clear(screen.getByLabelText("Rank order"));
    await user.type(screen.getByLabelText("Rank order"), "4");
    await user.click(screen.getByRole("button", { name: /create org level/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Org level with code "IC4" already exists'
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Retry with unique code -> succeeds and closes dialog
    mockCreate.mockResolvedValueOnce({
      id: "ol-3",
      code: "IC5",
      name: "Staff Engineer",
      rankOrder: 5,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    await user.clear(screen.getByLabelText("Code"));
    await user.type(screen.getByLabelText("Code"), "ic5");
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Staff Engineer");
    await user.clear(screen.getByLabelText("Rank order"));
    await user.type(screen.getByLabelText("Rank order"), "5");
    await user.click(screen.getByRole("button", { name: /create org level/i }));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenLastCalledWith({
        code: "IC5",
        name: "Staff Engineer",
        rankOrder: 5,
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("edits an existing org level", async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValueOnce({
      ...SAMPLE_ORG_LEVELS[0],
      name: "Principal Engineer",
    });

    render(<PayBandsWorkspace />);
    await screen.findByText("IC4");

    await user.click(screen.getByRole("button", { name: "Edit IC4" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Code")).toHaveValue("IC4");

    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Principal Engineer");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith("ol-1", {
        code: "IC4",
        name: "Principal Engineer",
        rankOrder: 4,
      });
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("keeps delete dialog open with 409 in-use explanation and closes on successful delete", async () => {
    const user = userEvent.setup();
    render(<PayBandsWorkspace />);
    await screen.findByText("IC4");

    await user.click(screen.getByRole("button", { name: "Delete IC4" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/IC4 — Senior Engineer/)).toBeInTheDocument();

    mockRemove.mockRejectedValueOnce(
      new ApiError(
        409,
        'Cannot delete org level "IC4" because it is referenced by 2 pay bands.',
        "ORG_LEVEL_IN_USE"
      )
    );

    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Cannot delete org level "IC4" because it is referenced by 2 pay bands.'
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    mockRemove.mockResolvedValueOnce(undefined);
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith("ol-1");
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("hydrates from Server Component initialData without firing initial client list fetches", () => {
    mockSearchParams = new URLSearchParams("tab=pay-bands");

    render(
      <PayBandsWorkspace
        initialData={{
          payBands: [
            {
              id: "pb-1",
              orgLevelId: "ol-1",
              jobGroupId: "jg-1",
              minBasePayUsd: 100000,
              midBasePayUsd: 125000,
              maxBasePayUsd: 150000,
              orgLevel: {
                id: "ol-1",
                code: "IC4",
                name: "Senior Engineer",
                rankOrder: 4,
              },
              jobGroup: {
                id: "jg-1",
                code: "ENG",
                name: "Engineering",
              },
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          ],
          orgLevels: SAMPLE_ORG_LEVELS,
          jobGroups: [
            {
              id: "jg-1",
              code: "ENG",
              name: "Engineering",
              description: null,
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          ],
          locations: [],
          currencies: [],
        }}
      />
    );

    expect(screen.getByTestId("pay-bands-count")).toHaveTextContent("1");
    expect(screen.getByTestId("org-levels-count")).toHaveTextContent("2");
    expect(screen.getByText("IC4")).toBeInTheDocument();
    expect(mockPayBandsList).not.toHaveBeenCalled();
    expect(mockList).not.toHaveBeenCalled();
    expect(mockJobGroupsList).not.toHaveBeenCalled();
    expect(mockLocationsList).not.toHaveBeenCalled();
  });
});

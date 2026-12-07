import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { type JobGroup } from "@/services/job-groups.service";
import { type Location } from "@/services/locations.service";
import { type OrgLevel } from "@/services/org-levels.service";
import { type PayBand } from "@/services/pay-bands.service";
import { PayBandsTab } from "./pay-bands-tab";

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockRemove = vi.fn();

vi.mock("@/services/pay-bands.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/services/pay-bands.service")
  >("@/services/pay-bands.service");
  return {
    ...actual,
    payBandsService: {
      list: vi.fn(),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
      remove: (...args: unknown[]) => mockRemove(...args),
    },
  };
});

const ORG_LEVELS: OrgLevel[] = [
  {
    id: "ol-1",
    code: "IC4",
    name: "Senior Engineer",
    rankOrder: 4,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

const JOB_GROUPS: JobGroup[] = [
  {
    id: "jg-1",
    code: "ENG",
    name: "Engineering",
    description: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

const LOCATIONS: Location[] = [
  {
    id: "loc-us",
    country: "United States",
    payMultiplier: 1.0,
    currencyCode: "USD",
    currency: {
      code: "USD",
      name: "US Dollar",
      symbol: "$",
      usdExchangeRate: 1.0,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "loc-in",
    country: "India",
    payMultiplier: 0.88,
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
];

const PAY_BANDS: PayBand[] = [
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
];

describe("PayBandsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders pay bands table, switches Location preview selector, and updates localized Min/Mid/Max", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    render(
      <PayBandsTab
        payBands={PAY_BANDS}
        orgLevels={ORG_LEVELS}
        jobGroups={JOB_GROUPS}
        locations={LOCATIONS}
        loading={false}
        error={null}
        searchValue=""
        onSearchChange={vi.fn()}
        orgLevelFilter=""
        onOrgLevelFilterChange={vi.fn()}
        jobGroupFilter=""
        onJobGroupFilterChange={vi.fn()}
        onRefresh={onRefresh}
      />
    );

    expect(screen.getByText("IC4")).toBeInTheDocument();
    expect(screen.getByText("ENG")).toBeInTheDocument();
    expect(screen.getByText("$100,000 · $125,000 · $150,000")).toBeInTheDocument();

    const previewSelect = screen.getByLabelText("Preview location");
    await user.click(previewSelect);
    await user.click(screen.getByText(/India \(INR/));

    // 100000 * 0.88 * 83.5 = 7,348,000
    // 125000 * 0.88 * 83.5 = 9,185,000
    // 150000 * 0.88 * 83.5 = 11,022,000
    expect(screen.getByText("₹7,348,000")).toBeInTheDocument();
    expect(screen.getByText("₹9,185,000")).toBeInTheDocument();
    expect(screen.getByText("₹11,022,000")).toBeInTheDocument();
  });

  it("opens Add pay scale modal with live Scale & multiplier preview, validates ordering, and submits", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        "A pay band for this org level and job group already exists",
        "PAY_BAND_CONFLICT"
      )
    );
    mockCreate.mockResolvedValueOnce(PAY_BANDS[0]);

    render(
      <PayBandsTab
        payBands={PAY_BANDS}
        orgLevels={ORG_LEVELS}
        jobGroups={JOB_GROUPS}
        locations={LOCATIONS}
        loading={false}
        error={null}
        searchValue=""
        onSearchChange={vi.fn()}
        orgLevelFilter=""
        onOrgLevelFilterChange={vi.fn()}
        jobGroupFilter=""
        onJobGroupFilterChange={vi.fn()}
        onRefresh={onRefresh}
      />
    );

    await user.click(screen.getByRole("button", { name: "Add pay scale" }));
    const dialog = screen.getByRole("dialog");

    const minInput = within(dialog).getByLabelText("Minimum (USD)");
    const midInput = within(dialog).getByLabelText("Midpoint (USD)");
    const maxInput = within(dialog).getByLabelText("Maximum (USD)");

    await user.clear(minInput);
    await user.type(minInput, "150000");
    await user.clear(midInput);
    await user.type(midInput, "120000");
    await user.clear(maxInput);
    await user.type(maxInput, "160000");

    await user.click(within(dialog).getByRole("button", { name: "Save pay scale" }));

    expect(
      await within(dialog).findByText(
        "Midpoint must be greater than or equal to minimum."
      )
    ).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();

    await user.clear(minInput);
    await user.type(minInput, "100000");
    await user.clear(midInput);
    await user.type(midInput, "125000");
    await user.clear(maxInput);
    await user.type(maxInput, "150000");

    expect(within(dialog).getByTestId("preview-spread-badge")).toHaveTextContent(
      "50% spread"
    );
    expect(within(dialog).getByTestId("preview-location-loc-in")).toHaveTextContent(
      "₹9,185,000 mid"
    );

    await user.click(within(dialog).getByRole("button", { name: "Save pay scale" }));

    expect(
      await within(dialog).findByText(
        "A pay band for this org level and job group already exists"
      )
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Save pay scale" }));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledTimes(2);
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it("locks orgLevelId and jobGroupId on edit and handles 409 in-use block on delete", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    mockUpdate.mockResolvedValue(PAY_BANDS[0]);
    mockRemove.mockRejectedValueOnce(
      new ApiError(
        409,
        'Cannot delete pay band "IC4 · ENG" because it is referenced by 2 active employees.',
        "PAY_BAND_IN_USE"
      )
    );
    mockRemove.mockResolvedValueOnce(undefined);

    render(
      <PayBandsTab
        payBands={PAY_BANDS}
        orgLevels={ORG_LEVELS}
        jobGroups={JOB_GROUPS}
        locations={LOCATIONS}
        loading={false}
        error={null}
        searchValue=""
        onSearchChange={vi.fn()}
        orgLevelFilter=""
        onOrgLevelFilterChange={vi.fn()}
        jobGroupFilter=""
        onJobGroupFilterChange={vi.fn()}
        onRefresh={onRefresh}
      />
    );

    await user.click(screen.getByRole("button", { name: "Edit IC4 ENG" }));
    const editDialog = screen.getByRole("dialog");
    expect(within(editDialog).getByLabelText(/Org level/)).toBeDisabled();
    expect(within(editDialog).getByLabelText(/Job group/)).toBeDisabled();

    const midInput = within(editDialog).getByLabelText("Midpoint (USD)");
    await user.clear(midInput);
    await user.type(midInput, "130000");
    await user.click(within(editDialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith("pb-1", {
        minBasePayUsd: 100000,
        midBasePayUsd: 130000,
        maxBasePayUsd: 150000,
      });
    });

    await user.click(screen.getByRole("button", { name: "Delete IC4 ENG" }));
    const deleteDialog = screen.getByRole("dialog");

    await user.click(
      within(deleteDialog).getByRole("button", { name: "Confirm delete" })
    );
    expect(
      await within(deleteDialog).findByText(/referenced by 2 active employees/)
    ).toBeInTheDocument();

    await user.click(
      within(deleteDialog).getByRole("button", { name: "Confirm delete" })
    );
    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith("pb-1");
      expect(onRefresh).toHaveBeenCalled();
    });
  });
});

import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

function hasMaxDecimalPlaces(value: number, maxDecimals: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  const factor = 10 ** maxDecimals;
  return Math.abs(value * factor - Math.round(value * factor)) < 1e-8;
}

const usdPayAmountSchema = (label: string) =>
  z
    .number({ message: `${label} must be a number.` })
    .min(0, `${label} must be 0 or greater.`)
    .max(999999999999.99, `${label} exceeds the maximum allowed amount.`)
    .refine(
      (val) => hasMaxDecimalPlaces(val, 2),
      `${label} can have at most 2 decimal places.`
    );

export const payBandSchema = z
  .object({
    orgLevelId: z.string().trim().min(1, "Org level is required."),
    jobGroupId: z.string().trim().min(1, "Job group is required."),
    minBasePayUsd: usdPayAmountSchema("Minimum base pay"),
    midBasePayUsd: usdPayAmountSchema("Midpoint base pay"),
    maxBasePayUsd: usdPayAmountSchema("Maximum base pay"),
  })
  .superRefine((data, ctx) => {
    if (data.minBasePayUsd > data.midBasePayUsd) {
      ctx.addIssue({
        code: "custom",
        path: ["midBasePayUsd"],
        message: "Midpoint must be greater than or equal to minimum.",
      });
    }
    if (data.midBasePayUsd > data.maxBasePayUsd) {
      ctx.addIssue({
        code: "custom",
        path: ["maxBasePayUsd"],
        message: "Maximum must be greater than or equal to midpoint.",
      });
    }
  });

export type PayBandFormValues = z.infer<typeof payBandSchema>;

export interface PayBandOrgLevelSummary {
  id: string;
  code: string;
  name: string;
  rankOrder: number;
}

export interface PayBandJobGroupSummary {
  id: string;
  code: string;
  name: string;
}

export interface PayBand {
  id: string;
  orgLevelId: string;
  jobGroupId: string;
  minBasePayUsd: number;
  midBasePayUsd: number;
  maxBasePayUsd: number;
  orgLevel: PayBandOrgLevelSummary;
  jobGroup: PayBandJobGroupSummary;
  createdAt: string;
  updatedAt: string;
}

export interface ListPayBandsParams {
  search?: string;
  orgLevelId?: string;
  jobGroupId?: string;
}

export interface UpdatePayBandPayload {
  minBasePayUsd?: number;
  midBasePayUsd?: number;
  maxBasePayUsd?: number;
}

interface PayBandsListResponse {
  payBands: PayBand[];
}

interface PayBandResponse {
  payBand: PayBand;
}

export function formatBandCurrency(amount: number, symbol: string): string {
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}

export const payBandsService = {
  async list(params: ListPayBandsParams = {}): Promise<PayBand[]> {
    const query = new URLSearchParams();
    const trimmedSearch = params.search?.trim();
    if (trimmedSearch) {
      query.set("search", trimmedSearch);
    }
    if (params.orgLevelId) {
      query.set("orgLevelId", params.orgLevelId);
    }
    if (params.jobGroupId) {
      query.set("jobGroupId", params.jobGroupId);
    }
    const qs = query.toString();
    const data = await apiFetch<PayBandsListResponse>(
      `/pay-bands${qs ? `?${qs}` : ""}`,
      { method: "GET" }
    );
    return data.payBands;
  },

  async create(values: PayBandFormValues): Promise<PayBand> {
    const data = await apiFetch<PayBandResponse>("/pay-bands", {
      method: "POST",
      body: JSON.stringify(values),
    });
    return data.payBand;
  },

  async update(id: string, values: UpdatePayBandPayload): Promise<PayBand> {
    const data = await apiFetch<PayBandResponse>(`/pay-bands/${id}`, {
      method: "PATCH",
      body: JSON.stringify(values),
    });
    return data.payBand;
  },

  async remove(id: string): Promise<void> {
    await apiFetch<null>(`/pay-bands/${id}`, {
      method: "DELETE",
    });
  },
};

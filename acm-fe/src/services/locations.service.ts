import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import type { Currency } from "./currencies.service";

function hasMaxDecimalPlaces(value: number, maxDecimals: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  const factor = 10 ** maxDecimals;
  return Math.abs(value * factor - Math.round(value * factor)) < 1e-8;
}

export const locationSchema = z.object({
  country: z
    .string()
    .trim()
    .min(1, "Country is required.")
    .max(100, "Country must be at most 100 characters."),
  payMultiplier: z
    .number({ message: "Pay multiplier must be a positive number." })
    .positive("Pay multiplier must be greater than 0.")
    .max(99.9999, "Pay multiplier must be at most 99.9999.")
    .refine(
      (val) => hasMaxDecimalPlaces(val, 4),
      "Pay multiplier can have at most 4 decimal places."
    ),
  currencyCode: z
    .string()
    .trim()
    .min(1, "Currency is required.")
    .length(3, "Currency code must be a 3-letter ISO code.")
    .transform((val) => val.toUpperCase()),
});

export type LocationFormValues = z.infer<typeof locationSchema>;

export interface Location {
  id: string;
  country: string;
  payMultiplier: number;
  currencyCode: string;
  currency: Pick<Currency, "code" | "name" | "symbol" | "usdExchangeRate">;
  createdAt: string;
  updatedAt: string;
}

interface LocationsListResponse {
  locations: Location[];
}

interface LocationResponse {
  location: Location;
}

export const locationsService = {
  async list(search?: string): Promise<Location[]> {
    const trimmed = search?.trim();
    const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : "";
    const data = await apiFetch<LocationsListResponse>(`/locations${query}`, {
      method: "GET",
    });
    return data.locations;
  },

  async create(values: LocationFormValues): Promise<Location> {
    const data = await apiFetch<LocationResponse>("/locations", {
      method: "POST",
      body: JSON.stringify(values),
    });
    return data.location;
  },

  async update(id: string, values: Partial<LocationFormValues>): Promise<Location> {
    const data = await apiFetch<LocationResponse>(`/locations/${id}`, {
      method: "PATCH",
      body: JSON.stringify(values),
    });
    return data.location;
  },

  async remove(id: string): Promise<void> {
    await apiFetch<null>(`/locations/${id}`, {
      method: "DELETE",
    });
  },
};

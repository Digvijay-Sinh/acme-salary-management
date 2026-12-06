import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

export const orgLevelSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Org level code is required.")
    .max(20, "Org level code must be at most 20 characters.")
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(1, "Org level name is required.")
    .max(100, "Org level name must be at most 100 characters."),
  rankOrder: z
    .number({ message: "Rank order must be a positive whole number." })
    .int("Rank order must be a whole number.")
    .min(1, "Rank order must be at least 1."),
});

export type OrgLevelFormValues = z.infer<typeof orgLevelSchema>;

export interface OrgLevel {
  id: string;
  code: string;
  name: string;
  rankOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface OrgLevelsListResponse {
  orgLevels: OrgLevel[];
}

interface OrgLevelResponse {
  orgLevel: OrgLevel;
}

export const orgLevelsService = {
  async list(search?: string): Promise<OrgLevel[]> {
    const trimmed = search?.trim();
    const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : "";
    const data = await apiFetch<OrgLevelsListResponse>(`/org-levels${query}`, {
      method: "GET",
    });
    return data.orgLevels;
  },

  async create(values: OrgLevelFormValues): Promise<OrgLevel> {
    const data = await apiFetch<OrgLevelResponse>("/org-levels", {
      method: "POST",
      body: JSON.stringify(values),
    });
    return data.orgLevel;
  },

  async update(id: string, values: Partial<OrgLevelFormValues>): Promise<OrgLevel> {
    const data = await apiFetch<OrgLevelResponse>(`/org-levels/${id}`, {
      method: "PATCH",
      body: JSON.stringify(values),
    });
    return data.orgLevel;
  },

  async remove(id: string): Promise<void> {
    await apiFetch<null>(`/org-levels/${id}`, {
      method: "DELETE",
    });
  },
};

import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

export const jobGroupSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Job group code is required.")
    .max(30, "Job group code must be at most 30 characters.")
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(1, "Job group name is required.")
    .max(120, "Job group name must be at most 120 characters."),
  description: z
    .string()
    .trim()
    .max(2000, "Job group description must be at most 2000 characters.")
    .optional(),
});

export type JobGroupFormValues = z.infer<typeof jobGroupSchema>;

export interface JobGroup {
  id: string;
  code: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

interface JobGroupsListResponse {
  jobGroups: JobGroup[];
}

interface JobGroupResponse {
  jobGroup: JobGroup;
}

export const jobGroupsService = {
  async list(search?: string): Promise<JobGroup[]> {
    const trimmed = search?.trim();
    const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : "";
    const data = await apiFetch<JobGroupsListResponse>(`/job-groups${query}`, {
      method: "GET",
    });
    return data.jobGroups;
  },

  async create(values: JobGroupFormValues): Promise<JobGroup> {
    const payload = {
      code: values.code,
      name: values.name,
      description: values.description?.trim() ? values.description.trim() : null,
    };
    const data = await apiFetch<JobGroupResponse>("/job-groups", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return data.jobGroup;
  },

  async update(id: string, values: Partial<JobGroupFormValues>): Promise<JobGroup> {
    const payload = {
      ...(values.code !== undefined ? { code: values.code } : {}),
      ...(values.name !== undefined ? { name: values.name } : {}),
      ...(values.description !== undefined
        ? { description: values.description.trim() ? values.description.trim() : null }
        : {}),
    };
    const data = await apiFetch<JobGroupResponse>(`/job-groups/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return data.jobGroup;
  },

  async remove(id: string): Promise<void> {
    await apiFetch<null>(`/job-groups/${id}`, {
      method: "DELETE",
    });
  },
};

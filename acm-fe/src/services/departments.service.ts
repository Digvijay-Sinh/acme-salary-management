import { apiFetch } from "@/lib/api-client";

export interface Department {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface DepartmentsListResponse {
  departments: Department[];
}

export const departmentsService = {
  async list(): Promise<Department[]> {
    const data = await apiFetch<DepartmentsListResponse>("/departments", {
      method: "GET",
    });
    return data.departments;
  },
};

export interface DepartmentDto {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListDepartmentsQuery {
  search?: string;
  limit?: number;
  offset?: number;
}

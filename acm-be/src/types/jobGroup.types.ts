export interface JobGroupDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobGroupInput {
  code: string;
  name: string;
  description?: string | null;
}

export interface UpdateJobGroupInput {
  code?: string;
  name?: string;
  description?: string | null;
}

export interface ListJobGroupsQuery {
  search?: string;
  limit?: number;
  offset?: number;
}

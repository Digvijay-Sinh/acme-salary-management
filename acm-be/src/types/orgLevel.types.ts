export interface OrgLevelDto {
  id: string;
  code: string;
  name: string;
  rankOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrgLevelInput {
  code: string;
  name: string;
  rankOrder: number;
}

export interface UpdateOrgLevelInput {
  code?: string;
  name?: string;
  rankOrder?: number;
}

export interface ListOrgLevelsQuery {
  search?: string;
  limit?: number;
  offset?: number;
}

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

export interface PayBandDto {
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

export interface CreatePayBandInput {
  orgLevelId: string;
  jobGroupId: string;
  minBasePayUsd: number;
  midBasePayUsd: number;
  maxBasePayUsd: number;
}

export interface UpdatePayBandInput {
  minBasePayUsd?: number;
  midBasePayUsd?: number;
  maxBasePayUsd?: number;
}

export interface ListPayBandsQuery {
  search?: string;
  orgLevelId?: string;
  jobGroupId?: string;
  limit?: number;
  offset?: number;
}

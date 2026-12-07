export interface LocationCurrencyDto {
  code: string;
  name: string;
  symbol: string;
  usdExchangeRate: number;
}

export interface LocationDto {
  id: string;
  country: string;
  payMultiplier: number;
  currencyCode: string;
  currency: LocationCurrencyDto;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLocationInput {
  country: string;
  payMultiplier: number;
  currencyCode: string;
}

export interface UpdateLocationInput {
  country?: string;
  payMultiplier?: number;
  currencyCode?: string;
}

export interface ListLocationsQuery {
  search?: string;
  limit?: number;
  offset?: number;
}

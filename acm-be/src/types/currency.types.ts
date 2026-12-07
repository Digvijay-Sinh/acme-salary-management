export interface CurrencyDto {
  code: string;
  name: string;
  symbol: string;
  usdExchangeRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateCurrencyRateInput {
  usdExchangeRate: number;
}

export interface ListCurrenciesQuery {
  limit?: number;
  offset?: number;
}

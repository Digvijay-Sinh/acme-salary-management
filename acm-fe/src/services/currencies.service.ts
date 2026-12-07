import { apiFetch } from "@/lib/api-client";

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  usdExchangeRate: number;
  createdAt?: string;
  updatedAt?: string;
}

interface CurrenciesListResponse {
  currencies: Currency[];
}

export const currenciesService = {
  async list(): Promise<Currency[]> {
    const data = await apiFetch<CurrenciesListResponse>("/currencies", {
      method: "GET",
    });
    return data.currencies;
  },
};

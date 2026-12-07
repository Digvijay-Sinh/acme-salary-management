import { Request, Response } from 'express';
import { currencyService } from '../services/currency.service';
import { ListCurrenciesQuery, UpdateCurrencyRateInput } from '../types/currency.types';
import { sendSuccess } from '../utils/apiResponse';

export const currencyController = {
  async list(req: Request, res: Response): Promise<Response> {
    const { limit, offset } = req.query as ListCurrenciesQuery;
    const currencies = await currencyService.listCurrencies(limit, offset);
    return sendSuccess(res, { currencies }, 'Currencies retrieved');
  },

  async updateRate(req: Request, res: Response): Promise<Response> {
    const code = req.params.code as string;
    const input = req.body as UpdateCurrencyRateInput;
    const currency = await currencyService.updateCurrencyRate(code, input);
    return sendSuccess(res, { currency }, 'Currency exchange rate updated successfully');
  },
};

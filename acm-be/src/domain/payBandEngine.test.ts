import { describe, expect, it } from 'vitest';
import {
  classifyBasePay,
  computeLocalPayBand,
  roundToCents,
} from './payBandEngine';

describe('payBandEngine', () => {
  describe('roundToCents', () => {
    it('rounds numbers to 2 decimal places', () => {
      expect(roundToCents(100.125)).toBe(100.13);
      expect(roundToCents(100.124)).toBe(100.12);
      expect(roundToCents(1.005)).toBe(1.01);
    });
  });

  describe('computeLocalPayBand', () => {
    it('returns identical rounded values for USD (multiplier 1.0, rate 1.0)', () => {
      const result = computeLocalPayBand(
        {
          minBasePayUsd: 100000,
          midBasePayUsd: 125000,
          maxBasePayUsd: 150000,
        },
        { payMultiplier: 1.0, usdExchangeRate: 1.0 }
      );

      expect(result).toEqual({
        localMin: 100000,
        localMid: 125000,
        localMax: 150000,
      });
    });

    it('computes localized values from decimal strings and rounds to 2 decimal places', () => {
      const result = computeLocalPayBand(
        {
          minBasePayUsd: '100000.00',
          midBasePayUsd: '125000.00',
          maxBasePayUsd: '150000.00',
        },
        { payMultiplier: '0.8800', usdExchangeRate: '83.500000' }
      );

      // 100000 * 0.88 * 83.5 = 7348000
      // 125000 * 0.88 * 83.5 = 9185000
      // 150000 * 0.88 * 83.5 = 11022000
      expect(result).toEqual({
        localMin: 7348000,
        localMid: 9185000,
        localMax: 11022000,
      });
    });

    it('rounds fractional cents properly before returning', () => {
      const result = computeLocalPayBand(
        {
          minBasePayUsd: 100.33,
          midBasePayUsd: 150.55,
          maxBasePayUsd: 200.77,
        },
        { payMultiplier: 0.79, usdExchangeRate: 1.36 }
      );

      // 100.33 * 0.79 * 1.36 = 107.794552 -> 107.79
      // 150.55 * 0.79 * 1.36 = 161.75092 -> 161.75
      // 200.77 * 0.79 * 1.36 = 215.707288 -> 215.71
      expect(result).toEqual({
        localMin: 107.79,
        localMid: 161.75,
        localMax: 215.71,
      });
    });
  });

  describe('classifyBasePay', () => {
    const band = { localMin: 1000, localMax: 1300 };

    it('classifies below localMin as BELOW with null bandThird', () => {
      expect(classifyBasePay(999.99, band)).toEqual({
        status: 'BELOW',
        bandThird: null,
      });
    });

    it('classifies above localMax as ABOVE with null bandThird', () => {
      expect(classifyBasePay(1300.01, band)).toEqual({
        status: 'ABOVE',
        bandThird: null,
      });
    });

    it('classifies exact localMin as WITHIN / BOTTOM', () => {
      expect(classifyBasePay(1000, band)).toEqual({
        status: 'WITHIN',
        bandThird: 'BOTTOM',
      });
    });

    it('classifies exact localMax as WITHIN / TOP', () => {
      expect(classifyBasePay(1300, band)).toEqual({
        status: 'WITHIN',
        bandThird: 'TOP',
      });
    });

    it('classifies band thirds accurately across [localMin, localMax]', () => {
      // span = 300; thirds: [1000, 1100), [1100, 1200], (1200, 1300]
      expect(classifyBasePay(1099.99, band)).toEqual({
        status: 'WITHIN',
        bandThird: 'BOTTOM',
      });
      expect(classifyBasePay(1100, band)).toEqual({
        status: 'WITHIN',
        bandThird: 'MIDDLE',
      });
      expect(classifyBasePay(1200, band)).toEqual({
        status: 'WITHIN',
        bandThird: 'MIDDLE',
      });
      expect(classifyBasePay(1200.01, band)).toEqual({
        status: 'WITHIN',
        bandThird: 'TOP',
      });
    });

    it('handles flat band (localMin === localMax) safely by returning WITHIN / MIDDLE', () => {
      expect(classifyBasePay(1000, { localMin: 1000, localMax: 1000 })).toEqual({
        status: 'WITHIN',
        bandThird: 'MIDDLE',
      });
      expect(classifyBasePay(999.99, { localMin: 1000, localMax: 1000 })).toEqual({
        status: 'BELOW',
        bandThird: null,
      });
      expect(classifyBasePay(1000.01, { localMin: 1000, localMax: 1000 })).toEqual({
        status: 'ABOVE',
        bandThird: null,
      });
    });
  });
});

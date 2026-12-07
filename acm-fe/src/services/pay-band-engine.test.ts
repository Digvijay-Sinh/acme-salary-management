import { describe, expect, it } from "vitest";
import {
  classifyBasePay,
  computeBandSpreadPercent,
  computeLocalPayBand,
  roundToCents,
} from "./pay-band-engine";

describe("pay-band-engine", () => {
  it("rounds to 2 decimal places", () => {
    expect(roundToCents(100.125)).toBe(100.13);
    expect(roundToCents(100.124)).toBe(100.12);
  });

  it("computes local pay band for USD and non-USD markets", () => {
    expect(
      computeLocalPayBand(
        { minBasePayUsd: 100000, midBasePayUsd: 125000, maxBasePayUsd: 150000 },
        { payMultiplier: 1, usdExchangeRate: 1 }
      )
    ).toEqual({
      localMin: 100000,
      localMid: 125000,
      localMax: 150000,
    });

    expect(
      computeLocalPayBand(
        { minBasePayUsd: 100.33, midBasePayUsd: 150.55, maxBasePayUsd: 200.77 },
        { payMultiplier: 0.79, usdExchangeRate: 1.36 }
      )
    ).toEqual({
      localMin: 107.79,
      localMid: 161.75,
      localMax: 215.71,
    });
  });

  it("classifies base pay relative to local band boundaries and thirds", () => {
    const band = { localMin: 1000, localMax: 1300 };

    expect(classifyBasePay(999.99, band)).toEqual({ status: "BELOW", bandThird: null });
    expect(classifyBasePay(1000, band)).toEqual({ status: "WITHIN", bandThird: "BOTTOM" });
    expect(classifyBasePay(1150, band)).toEqual({ status: "WITHIN", bandThird: "MIDDLE" });
    expect(classifyBasePay(1300, band)).toEqual({ status: "WITHIN", bandThird: "TOP" });
    expect(classifyBasePay(1300.01, band)).toEqual({ status: "ABOVE", bandThird: null });
  });

  it("handles degenerate flat bands safely", () => {
    expect(classifyBasePay(1000, { localMin: 1000, localMax: 1000 })).toEqual({
      status: "WITHIN",
      bandThird: "MIDDLE",
    });
    expect(computeBandSpreadPercent(0, 0)).toBe(0);
    expect(computeBandSpreadPercent(1000, 1000)).toBe(0);
    expect(computeBandSpreadPercent(100000, 152000)).toBe(52);
  });
});

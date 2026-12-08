export type NumericInput = number | string;

export interface PayBandUsdInput {
  minBasePayUsd: NumericInput;
  midBasePayUsd: NumericInput;
  maxBasePayUsd: NumericInput;
}

export interface MarketFactorsInput {
  payMultiplier: NumericInput;
  usdExchangeRate: NumericInput;
}

export interface LocalPayBand {
  localMin: number;
  localMid: number;
  localMax: number;
}

export type PayBandStatus = "BELOW" | "WITHIN" | "ABOVE";
export type PayBandThird = "BOTTOM" | "MIDDLE" | "TOP";

export interface PayBandClassification {
  status: PayBandStatus;
  bandThird: PayBandThird | null;
}

function toFiniteNumber(value: NumericInput, label: string): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) {
    throw new Error(`${label} must be a finite number`);
  }
  return num;
}

export function roundToCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeLocalPayBand(
  band: PayBandUsdInput,
  market: MarketFactorsInput
): LocalPayBand {
  const minUsd = toFiniteNumber(band.minBasePayUsd, "minBasePayUsd");
  const midUsd = toFiniteNumber(band.midBasePayUsd, "midBasePayUsd");
  const maxUsd = toFiniteNumber(band.maxBasePayUsd, "maxBasePayUsd");
  const payMultiplier = toFiniteNumber(market.payMultiplier, "payMultiplier");
  const usdExchangeRate = toFiniteNumber(market.usdExchangeRate, "usdExchangeRate");

  const factor = payMultiplier * usdExchangeRate;

  return {
    localMin: roundToCents(minUsd * factor),
    localMid: roundToCents(midUsd * factor),
    localMax: roundToCents(maxUsd * factor),
  };
}

export function classifyBasePay(
  basePayInput: NumericInput,
  localBand: Pick<LocalPayBand, "localMin" | "localMax">
): PayBandClassification {
  const basePay = toFiniteNumber(basePayInput, "basePay");
  const { localMin, localMax } = localBand;

  if (basePay < localMin) {
    return { status: "BELOW", bandThird: null };
  }
  if (basePay > localMax) {
    return { status: "ABOVE", bandThird: null };
  }
  if (localMax === localMin) {
    return { status: "WITHIN", bandThird: "MIDDLE" };
  }

  const span = localMax - localMin;
  if (basePay < localMin + span / 3) {
    return { status: "WITHIN", bandThird: "BOTTOM" };
  }
  if (basePay <= localMin + (2 * span) / 3) {
    return { status: "WITHIN", bandThird: "MIDDLE" };
  }
  return { status: "WITHIN", bandThird: "TOP" };
}

export function computeBandSpreadPercent(
  minBasePayUsd: number,
  maxBasePayUsd: number
): number {
  if (!Number.isFinite(minBasePayUsd) || !Number.isFinite(maxBasePayUsd) || minBasePayUsd <= 0) {
    return 0;
  }
  return Math.max(0, Math.round(((maxBasePayUsd - minBasePayUsd) / minBasePayUsd) * 100));
}

export function mapBandStatusToChip(
  status: PayBandStatus | null
): { status: "below-band" | "within-band" | "above-band" | "neutral"; label?: string } {
  if (status === "BELOW") return { status: "below-band" };
  if (status === "WITHIN") return { status: "within-band" };
  if (status === "ABOVE") return { status: "above-band" };
  return { status: "neutral", label: "No band" };
}

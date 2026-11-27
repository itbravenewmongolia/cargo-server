import Decimal from "decimal.js";

export type WeightBasis = "ACTUAL" | "VOLUMETRIC" | "GREATER_OF";

export interface ExtraFeeInput {
  name: string;
  amount: number;
}

export interface QuoteInput {
  weightKg: number;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  volumetricDivisor: number;
  basis: WeightBasis;
  pricePerKg: number;
  minimumCharge: number;
  extraFees?: ExtraFeeInput[];
}

export interface CargoQuote {
  volumetricWeightKg: number;
  chargeableWeightKg: number;
  freightAmount: number;
  feesTotal: number;
  total: number;
}

const roundMoney = (value: Decimal) => value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
const roundKg = (value: Decimal) => value.toDecimalPlaces(3, Decimal.ROUND_HALF_UP);

export const quoteCargo = (input: QuoteInput): CargoQuote => {
  const actual = new Decimal(input.weightKg || 0);
  const length = new Decimal(input.lengthCm || 0);
  const width = new Decimal(input.widthCm || 0);
  const height = new Decimal(input.heightCm || 0);
  const divisor = new Decimal(input.volumetricDivisor || 0);

  const volumetric =
    divisor.gt(0) && length.gt(0) && width.gt(0) && height.gt(0)
      ? length.mul(width).mul(height).div(divisor)
      : new Decimal(0);

  let chargeable = actual;
  if (input.basis === "VOLUMETRIC") chargeable = volumetric;
  if (input.basis === "GREATER_OF") chargeable = Decimal.max(actual, volumetric);

  const rawFreight = chargeable.mul(input.pricePerKg || 0);
  const freight = Decimal.max(rawFreight, new Decimal(input.minimumCharge || 0));
  const fees = (input.extraFees || []).reduce(
    (sum, fee) => sum.plus(fee.amount || 0),
    new Decimal(0),
  );

  const freightAmount = roundMoney(freight);
  const feesTotal = roundMoney(fees);

  return {
    volumetricWeightKg: roundKg(volumetric).toNumber(),
    chargeableWeightKg: roundKg(chargeable).toNumber(),
    freightAmount: freightAmount.toNumber(),
    feesTotal: feesTotal.toNumber(),
    total: roundMoney(freightAmount.plus(feesTotal)).toNumber(),
  };
};

export const money = (value: Decimal.Value) =>
  roundMoney(new Decimal(value || 0)).toNumber();

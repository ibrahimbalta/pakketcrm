export interface PackagingCostInput {
  packagingType: "OLUKLU_KOLI" | "KARTON_KUTU" | "ESNEK_AMBALAJ";
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  grammageGsm: number; // gr/m2 (e.g. 350 for Bristol, 480 for B+C wave, 120 for flexible)
  paperTonPriceTry: number; // TL / ton
  printColors: number; // 0..8
  surfaceFinish: "NONE" | "MAT_SELEFON" | "PARLAK_LAK" | "ALTIN_VARAK_GOFRE";
  toolingFeeTry: number; // Bıçak / Klişe
  wastePercent: number; // Fire %
  quantity: number;
  targetMarginPercent: number; // Hedef kâr marjı %
}

export interface PackagingCostResult {
  blankWidthMm: number;
  blankLengthMm: number;
  blankAreaM2: number;
  piecesPer70x100Sheet: number;
  unitWeightGrams: number;
  totalMaterialKg: number;
  materialUnitCost: number;
  printAndFinishUnitCost: number;
  laborAndOverheadUnitCost: number;
  toolingAmortizedUnitCost: number;
  totalUnitCost: number;
  suggestedUnitPrice: number;
  totalCostTry: number;
  suggestedTotalTry: number;
  expectedProfitTry: number;
  tiers: Array<{
    quantity: number;
    unitCost: number;
    unitPrice: number;
    totalPrice: number;
  }>;
}

const FINISH_COST_PER_M2: Record<PackagingCostInput["surfaceFinish"], number> = {
  NONE: 0,
  MAT_SELEFON: 4.8,
  PARLAK_LAK: 2.9,
  ALTIN_VARAK_GOFRE: 11.5,
};

export function calculatePackagingCost(input: PackagingCostInput): PackagingCostResult {
  const W = Math.max(10, input.widthMm);
  const L = Math.max(10, input.lengthMm);
  const H = Math.max(0, input.heightMm);
  const qty = Math.max(100, Math.round(input.quantity));

  // Unfolded blank dimensions (die-line estimation)
  let blankWidthMm = 2 * (W + L) + 35; // glue flap + trim
  let blankLengthMm = H + W + 40;
  if (input.packagingType === "ESNEK_AMBALAJ") {
    blankWidthMm = W * 2 + H + 20;
    blankLengthMm = L + 25;
  }

  const blankAreaM2 = +((blankWidthMm * blankLengthMm) / 1_000_000).toFixed(4);

  // 700 x 1000 mm standard offset sheet imposition yield (best of 0° vs 90°)
  const fitNormal =
    Math.floor(700 / Math.max(1, blankWidthMm)) * Math.floor(1000 / Math.max(1, blankLengthMm));
  const fitRotated =
    Math.floor(1000 / Math.max(1, blankWidthMm)) * Math.floor(700 / Math.max(1, blankLengthMm));
  const piecesPer70x100Sheet = Math.max(1, fitNormal, fitRotated);

  const wasteMultiplier = 1 + Math.max(0, input.wastePercent) / 100;
  const unitWeightGrams = +(blankAreaM2 * input.grammageGsm).toFixed(1);
  const totalMaterialKg = +((unitWeightGrams * qty * wasteMultiplier) / 1000).toFixed(1);

  const pricePerKg = input.paperTonPriceTry / 1000;
  const materialUnitCost = (unitWeightGrams / 1000) * pricePerKg * wasteMultiplier;

  const printUnitCost = input.printColors * (0.35 + blankAreaM2 * 1.4);
  const finishUnitCost = blankAreaM2 * FINISH_COST_PER_M2[input.surfaceFinish];
  const printAndFinishUnitCost = printUnitCost + finishUnitCost;

  // Labor & machine setup amortized across volume
  const setupFixedTry = 2800 + input.printColors * 450;
  const laborAndOverheadUnitCost = setupFixedTry / qty + 0.85;
  const toolingAmortizedUnitCost = input.toolingFeeTry / qty;

  const totalUnitCost =
    materialUnitCost + printAndFinishUnitCost + laborAndOverheadUnitCost + toolingAmortizedUnitCost;

  const marginRatio = Math.min(0.85, Math.max(0.05, input.targetMarginPercent / 100));
  const suggestedUnitPrice = totalUnitCost / (1 - marginRatio);

  const totalCostTry = +(totalUnitCost * qty).toFixed(2);
  const suggestedTotalTry = +(suggestedUnitPrice * qty).toFixed(2);
  const expectedProfitTry = +(suggestedTotalTry - totalCostTry).toFixed(2);

  // Calculate realistic 3 volume tiers (1x, 2x, 5x)
  const tiers = [1, 2, 5].map((mult) => {
    const tQty = qty * mult;
    const tLabor = setupFixedTry / tQty + 0.85 * (mult === 1 ? 1 : mult === 2 ? 0.94 : 0.88);
    const tTooling = input.toolingFeeTry / tQty;
    const tUnitCost = materialUnitCost + printAndFinishUnitCost + tLabor + tTooling;
    const tUnitPrice = tUnitCost / (1 - marginRatio);
    return {
      quantity: tQty,
      unitCost: +tUnitCost.toFixed(2),
      unitPrice: +tUnitPrice.toFixed(2),
      totalPrice: +(tUnitPrice * tQty).toFixed(2),
    };
  });

  return {
    blankWidthMm: Math.round(blankWidthMm),
    blankLengthMm: Math.round(blankLengthMm),
    blankAreaM2,
    piecesPer70x100Sheet,
    unitWeightGrams,
    totalMaterialKg,
    materialUnitCost: +materialUnitCost.toFixed(2),
    printAndFinishUnitCost: +printAndFinishUnitCost.toFixed(2),
    laborAndOverheadUnitCost: +laborAndOverheadUnitCost.toFixed(2),
    toolingAmortizedUnitCost: +toolingAmortizedUnitCost.toFixed(2),
    totalUnitCost: +totalUnitCost.toFixed(2),
    suggestedUnitPrice: +suggestedUnitPrice.toFixed(2),
    totalCostTry,
    suggestedTotalTry,
    expectedProfitTry,
    tiers,
  };
}

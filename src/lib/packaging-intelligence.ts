export interface DeckleJob {
  id: string;
  label: string;
  blankWidthCm: number;
}

export interface DeckleCombination {
  rollWidthCm: number;
  usedWidthCm: number;
  trimWasteCm: number;
  trimWastePct: number;
  strips: Array<{ label: string; widthCm: number; color: string }>;
  estimatedMonthlySavingsTry: number;
}

const STRIP_COLORS = ["#17365D", "#2878C8", "#16A36A", "#E99A25"];

/**
 * Corrugator / Roll Deckle (Trim) Optimizer:
 * Finds optimal side-by-side combinations across standard master roll widths
 * to minimize paper trim waste (the #1 cost leak in packaging plants).
 */
export function optimizeDeckle(
  jobs: DeckleJob[],
  masterRollsCm: number[] = [140, 160, 180, 200, 220]
): DeckleCombination[] {
  const validJobs = jobs.filter((j) => j.blankWidthCm >= 15 && j.blankWidthCm <= 215);
  if (validJobs.length === 0) return [];

  const minEdgeTrimCm = 2; // 20mm mandatory machine edge trim
  const results: DeckleCombination[] = [];

  for (const rollWidthCm of masterRollsCm) {
    const usable = rollWidthCm - minEdgeTrimCm;
    let bestCombo: DeckleJob[] = [];
    let bestUsed = 0;

    // Evaluate 1-up, 2-up, and 3-up combinations (including same-job multi-out)
    for (let i = 0; i < validJobs.length; i++) {
      const a = validJobs[i];
      if (a.blankWidthCm <= usable && a.blankWidthCm > bestUsed) {
        bestUsed = a.blankWidthCm;
        bestCombo = [a];
      }
      for (let j = i; j < validJobs.length; j++) {
        const b = validJobs[j];
        const sum2 = a.blankWidthCm + b.blankWidthCm;
        if (sum2 <= usable && sum2 > bestUsed) {
          bestUsed = sum2;
          bestCombo = [a, b];
        }
        for (let k = j; k < validJobs.length; k++) {
          const c = validJobs[k];
          const sum3 = sum2 + c.blankWidthCm;
          if (sum3 <= usable && sum3 > bestUsed) {
            bestUsed = sum3;
            bestCombo = [a, b, c];
          }
        }
      }
    }

    if (bestCombo.length > 0) {
      const trimWasteCm = +(rollWidthCm - bestUsed).toFixed(1);
      const trimWastePct = +((trimWasteCm / rollWidthCm) * 100).toFixed(1);
      // Compare against industry average 11% manual trim waste on ~450k TL monthly paper spend
      const savedPct = Math.max(0, 11 - trimWastePct);
      const estimatedMonthlySavingsTry = Math.round((savedPct / 100) * 450_000);

      results.push({
        rollWidthCm,
        usedWidthCm: +bestUsed.toFixed(1),
        trimWasteCm,
        trimWastePct,
        strips: bestCombo.map((item, idx) => ({
          label: item.label,
          widthCm: item.blankWidthCm,
          color: STRIP_COLORS[idx % STRIP_COLORS.length],
        })),
        estimatedMonthlySavingsTry,
      });
    }
  }

  return results.sort((a, b) => a.trimWastePct - b.trimWastePct);
}

export interface PalletInput {
  boxWidthMm: number;
  boxLengthMm: number;
  boxHeightMm: number;
  foldedThicknessMm: number; // e.g. 6mm for corrugated flat bundle, 2mm for carton
  quantity: number;
  palletType: "EURO_800x1200" | "ISO_1000x1200";
  maxStackHeightMm: number; // e.g. 1800mm
}

export interface PalletResult {
  palletWidthMm: number;
  palletLengthMm: number;
  flatWidthMm: number;
  flatLengthMm: number;
  boxesPerLayer: number;
  layersPerPallet: number;
  boxesPerPallet: number;
  totalPallets: number;
  truckFillPercent: number; // 33 Euro pallets per standard 13.6m TIR
  estimatedTrucksNeeded: number;
  estimatedShippingTry: number;
}

export function calculatePalletLoading(input: PalletInput): PalletResult {
  const palletWidthMm = input.palletType === "EURO_800x1200" ? 800 : 1000;
  const palletLengthMm = 1200;
  const palletBaseMm = 150;

  // Folded flat dimensions of a standard box
  const flatWidthMm = Math.max(80, input.boxWidthMm + input.boxLengthMm);
  const flatLengthMm = Math.max(80, input.boxHeightMm + Math.round(input.boxWidthMm * 0.5));

  const fitA =
    Math.floor(palletWidthMm / flatWidthMm) * Math.floor(palletLengthMm / flatLengthMm);
  const fitB =
    Math.floor(palletWidthMm / flatLengthMm) * Math.floor(palletLengthMm / flatWidthMm);
  const boxesPerLayer = Math.max(1, fitA, fitB);

  const usableHeight = Math.max(200, input.maxStackHeightMm - palletBaseMm);
  const layersPerPallet = Math.max(
    1,
    Math.floor(usableHeight / Math.max(1, input.foldedThicknessMm))
  );
  const boxesPerPallet = boxesPerLayer * layersPerPallet;
  const totalPallets = Math.max(1, Math.ceil(Math.max(1, input.quantity) / boxesPerPallet));

  const palletsPerTir = input.palletType === "EURO_800x1200" ? 33 : 26;
  const truckFillPercent = Math.min(100, Math.round((totalPallets / palletsPerTir) * 100));
  const estimatedTrucksNeeded = Math.max(1, Math.ceil(totalPallets / palletsPerTir));
  const estimatedShippingTry = totalPallets * 950; // avg pallet freight in TR

  return {
    palletWidthMm,
    palletLengthMm,
    flatWidthMm,
    flatLengthMm,
    boxesPerLayer,
    layersPerPallet,
    boxesPerPallet,
    totalPallets,
    truckFillPercent,
    estimatedTrucksNeeded,
    estimatedShippingTry,
  };
}

export interface QuoteMarginRisk {
  id: string;
  quoteNumber: string;
  title: string;
  customerName: string;
  currentTotal: number;
  originalMarginPct: number;
  adjustedMarginPct: number;
  isAtRisk: boolean;
  recommendedTotal: number;
  marginLossTry: number;
}

export function evaluateQuoteMarginImpact(
  quotes: Array<{
    id: string;
    quoteNumber: string;
    title: string;
    customerName: string;
    totalAmount: number;
  }>,
  costIncreasePercent: number,
  minHealthyMarginPct = 18
): QuoteMarginRisk[] {
  const baseMargin = 0.28; // industry baseline 28% gross margin
  const delta = Math.max(0, costIncreasePercent) / 100;

  return quotes.map((q) => {
    const baseCost = q.totalAmount * (1 - baseMargin);
    const newCost = baseCost * (1 + delta);
    const adjustedMarginPct = Math.round(((q.totalAmount - newCost) / Math.max(1, q.totalAmount)) * 100);
    const isAtRisk = adjustedMarginPct < minHealthyMarginPct;
    const recommendedTotal = Math.round(newCost / (1 - baseMargin));
    const marginLossTry = Math.round(newCost - baseCost);

    return {
      id: q.id,
      quoteNumber: q.quoteNumber,
      title: q.title,
      customerName: q.customerName,
      currentTotal: q.totalAmount,
      originalMarginPct: Math.round(baseMargin * 100),
      adjustedMarginPct,
      isAtRisk,
      recommendedTotal,
      marginLossTry,
    };
  });
}

export interface MachineCapacitySummary {
  id: string;
  name: string;
  stages: string[];
  dailyCapacityUnits: number;
  oeePercent: number;
  setupMinutesPerJob: number;
  queuedJobs: number;
  queuedUnits: number;
  totalHoursBooked: number;
  utilizationPercent: number;
  earliestAvailableDays: number;
}

export function calculateMachineSchedule(
  activeOrders: Array<{ productionStage: string; quantity: number }>
): MachineCapacitySummary[] {
  const machines = [
    {
      id: "corrugator",
      name: "B+C Oluklu & Levha Hattı",
      stages: ["GRAFIK_ONAY", "BICAK_KLISE"],
      dailyCapacityUnits: 18000,
      oeePercent: 72,
      setupMinutesPerJob: 45,
    },
    {
      id: "flexo-offset",
      name: "4 Renk Flekso & Ofset Baskı",
      stages: ["BASKI"],
      dailyCapacityUnits: 14000,
      oeePercent: 68,
      setupMinutesPerJob: 60,
    },
    {
      id: "finishing",
      name: "Selefon, Lak & Varak Hattı",
      stages: ["SELEFON_LAK"],
      dailyCapacityUnits: 12000,
      oeePercent: 74,
      setupMinutesPerJob: 40,
    },
    {
      id: "diecut-glue",
      name: "Otomatik Kesim & Yapıştırma",
      stages: ["KESIM_YAPISTIRMA", "KALITE_KONTROL"],
      dailyCapacityUnits: 16000,
      oeePercent: 76,
      setupMinutesPerJob: 50,
    },
  ];

  const effectiveShiftHoursPerDay = 8;
  const planningHorizonDays = 5;

  return machines.map((m) => {
    const matched = activeOrders.filter((o) => m.stages.includes(o.productionStage));
    const queuedUnits = matched.reduce((sum, o) => sum + o.quantity, 0);
    const effectiveDailyCap = m.dailyCapacityUnits * (m.oeePercent / 100);
    const runHours = (queuedUnits / Math.max(1, effectiveDailyCap)) * effectiveShiftHoursPerDay;
    const setupHours = (matched.length * m.setupMinutesPerJob) / 60;
    const totalHoursBooked = +(runHours + setupHours).toFixed(1);
    const weeklyCapacityHours = effectiveShiftHoursPerDay * planningHorizonDays;
    const utilizationPercent = Math.min(
      100,
      Math.round((totalHoursBooked / weeklyCapacityHours) * 100)
    );
    const earliestAvailableDays = Math.max(1, Math.ceil(totalHoursBooked / effectiveShiftHoursPerDay) + 1);

    return {
      ...m,
      queuedJobs: matched.length,
      queuedUnits,
      totalHoursBooked,
      utilizationPercent,
      earliestAvailableDays,
    };
  });
}

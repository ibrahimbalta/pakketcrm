"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarClock,
  Cpu,
  Gauge,
  Package,
  Plus,
  RefreshCw,
  Scissors,
  ShieldAlert,
  TrendingUp,
  Truck,
} from "lucide-react";
import {
  calculatePalletLoading,
  evaluateQuoteMarginImpact,
  optimizeDeckle,
  type DeckleJob,
  type MachineCapacitySummary,
  type PalletInput,
} from "@/lib/packaging-intelligence";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Breadcrumb, ErrorState, TableSkeleton } from "@/components/ui/state-views";

interface OptimizationApiResponse {
  openQuotes: Array<{
    id: string;
    quoteNumber: string;
    title: string;
    customerName: string;
    totalAmount: number;
    status: string;
  }>;
  machineSchedule: MachineCapacitySummary[];
  deckleJobs: DeckleJob[];
}

export function OptimizationView() {
  const queryClient = useQueryClient();

  // Deckle state
  const [customJobs, setCustomJobs] = useState<DeckleJob[]>([]);
  const [newJobLabel, setNewJobLabel] = useState("");
  const [newJobWidth, setNewJobWidth] = useState("64");

  // Margin shield state
  const [fxIncreasePct, setFxIncreasePct] = useState(8);

  // Smart due date estimator state
  const [simQty, setSimQty] = useState(10000);

  // Pallet & Truck state
  const [palletInput, setPalletInput] = useState<PalletInput>({
    boxWidthMm: 400,
    boxLengthMm: 300,
    boxHeightMm: 250,
    foldedThicknessMm: 7,
    quantity: 5000,
    palletType: "EURO_800x1200",
    maxStackHeightMm: 1800,
  });

  const { data, isLoading, isError, refetch } = useQuery<OptimizationApiResponse>({
    queryKey: ["optimization"],
    queryFn: async () => {
      const res = await fetch("/api/optimization");
      if (!res.ok) throw new Error("Fabrika zekâsı verileri alınamadı");
      return res.json();
    },
  });

  const allDeckleJobs = useMemo(
    () => [...(data?.deckleJobs || []), ...customJobs],
    [data?.deckleJobs, customJobs]
  );

  const deckleResults = useMemo(() => optimizeDeckle(allDeckleJobs), [allDeckleJobs]);

  const marginRisks = useMemo(
    () => evaluateQuoteMarginImpact(data?.openQuotes || [], fxIncreasePct, 18),
    [data?.openQuotes, fxIncreasePct]
  );

  const atRiskQuotes = marginRisks.filter((q) => q.isAtRisk);

  const palletResult = useMemo(() => calculatePalletLoading(palletInput), [palletInput]);

  const repriceMutation = useMutation({
    mutationFn: async (quoteIds: string[]) => {
      const res = await fetch("/api/optimization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteIds, increasePercent: fxIncreasePct }),
      });
      if (!res.ok) throw new Error("Teklifler güncellenemedi");
      return res.json();
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["optimization"] });
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast.success(`${res.updatedCount} açık teklif +%${fxIncreasePct} güncel kurla revize edildi!`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const maxMachineDays = useMemo(() => {
    const schedule = data?.machineSchedule || [];
    const baseMax = schedule.reduce((m, s) => Math.max(m, s.earliestAvailableDays), 3);
    const extraDays = Math.ceil(simQty / 10000);
    return baseMax + extraDays;
  }, [data?.machineSchedule, simQty]);

  if (isLoading) return <TableSkeleton rows={5} />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb
          items={[{ label: "PAKKETCRM", href: "/dashboard" }, { label: "Fabrika Zekâsı" }]}
        />
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Cpu className="h-6 w-6 text-secondary" />
          Fabrika Zekâsı & Üretim Optimizasyonu
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Bobin trim firesini düşürün, kur artışında açık tekliflerin kârını koruyun, gerçekçi
          makine termini ve Euro Palet / Tır hesabı yapın.
        </p>
      </div>

      <Tabs defaultValue="deckle">
        <TabsList>
          <TabsTrigger value="deckle">1. Bobin & Trim Optimizasyonu</TabsTrigger>
          <TabsTrigger value="margin">2. Kur & Kâr Koruma</TabsTrigger>
          <TabsTrigger value="capacity">3. Makine OEE & Termin</TabsTrigger>
          <TabsTrigger value="pallet">4. Euro Palet & Tır</TabsTrigger>
        </TabsList>

        {/* TAB 1: DECKLE / TRIM OPTIMIZER */}
        <TabsContent value="deckle" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Scissors className="h-4 w-4 text-secondary" />
                Otomatik Bobin Kombine & Kenar Fire (Trim) Optimizatörü
              </CardTitle>
              <CardDescription>
                Aktif bıçak arşivinizden alınan açık enler standart bobin enlerine (140–220 cm) en
                düşük fireyle otomatik yerleştirilir.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Add custom job width */}
              <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex-1 min-w-[160px] space-y-1">
                  <Label className="text-xs">Sipariş / Kalıp Adı</Label>
                  <Input
                    value={newJobLabel}
                    onChange={(e) => setNewJobLabel(e.target.value)}
                    placeholder="Örn: E-Ticaret Koli 54cm"
                  />
                </div>
                <div className="w-32 space-y-1">
                  <Label className="text-xs">Açık En (cm)</Label>
                  <Input
                    type="number"
                    value={newJobWidth}
                    onChange={(e) => setNewJobWidth(e.target.value)}
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const w = Number(newJobWidth);
                    if (!w || w < 15 || w > 215) {
                      toast.error("Açık en 15 ile 215 cm arasında olmalıdır");
                      return;
                    }
                    setCustomJobs((prev) => [
                      ...prev,
                      {
                        id: `custom-${Date.now()}`,
                        label: newJobLabel.trim() || `Özel İş (${w}cm)`,
                        blankWidthCm: w,
                      },
                    ]);
                    setNewJobLabel("");
                    toast.success("Kombine havuzuna eklendi");
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Havuza Ekle
                </Button>
              </div>

              {/* Visual Roll Cutting Plans */}
              <div className="space-y-3">
                {deckleResults.map((plan, idx) => {
                  const isBest = idx === 0;
                  return (
                    <div
                      key={plan.rollWidthCm}
                      className={`rounded-xl border p-4 space-y-3 ${
                        isBest
                          ? "border-brand-success bg-brand-success/[0.04]"
                          : "border-border bg-card"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-foreground tabular-nums">
                            {plan.rollWidthCm} cm Ana Bobin
                          </span>
                          {isBest && <Badge variant="success">En Düşük Fire (Önerilen)</Badge>}
                        </div>
                        <div className="flex items-center gap-3 text-xs tabular-nums">
                          <span>
                            Kullanılan: <strong>{plan.usedWidthCm} cm</strong>
                          </span>
                          <Badge variant={plan.trimWastePct <= 5 ? "success" : "warning"}>
                            Trim Firesi: {plan.trimWasteCm} cm (%{plan.trimWastePct})
                          </Badge>
                          {plan.estimatedMonthlySavingsTry > 0 && (
                            <span className="hidden sm:inline font-semibold text-brand-success">
                              +{formatCurrency(plan.estimatedMonthlySavingsTry)} / ay tasarruf
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Visual Strip Bar */}
                      <div className="flex h-11 w-full overflow-hidden rounded-lg border border-border bg-muted/60">
                        {plan.strips.map((strip, sIdx) => {
                          const pct = (strip.widthCm / plan.rollWidthCm) * 100;
                          return (
                            <div
                              key={sIdx}
                              style={{ width: `${pct}%`, backgroundColor: strip.color }}
                              className="flex flex-col items-center justify-center border-r border-white/30 px-1.5 text-[11px] font-semibold text-white truncate"
                              title={`${strip.label} — ${strip.widthCm} cm`}
                            >
                              <span className="truncate max-w-full">{strip.label}</span>
                              <span className="text-[10px] opacity-85 tabular-nums">
                                {strip.widthCm} cm
                              </span>
                            </div>
                          );
                        })}
                        <div
                          className="flex flex-1 items-center justify-center bg-brand-danger/15 text-[10px] font-semibold text-brand-danger px-1 truncate"
                          title={`Kenar Firesi: ${plan.trimWasteCm} cm`}
                        >
                          Fire {plan.trimWasteCm}cm
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: FX / PAPER COST MARGIN SHIELD */}
        <TabsContent value="margin" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldAlert className="h-4 w-4 text-brand-warning" />
                Kur & Kâğıt Ton Fiyatı Kâr Koruma Motoru
              </CardTitle>
              <CardDescription>
                Döviz veya hammadde maliyetindeki artışı simüle edin; marjı eriyen açık teklifleri
                tek tıkla güncel kurla PostgreSQL&apos;de revize edin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-border bg-muted/30 p-4">
                <div className="space-y-1 flex-1 max-w-md">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>USD / Kraft Kâğıt Maliyet Artışı</span>
                    <span className="text-brand-danger tabular-nums">+%{fxIncreasePct}</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Maliyet artış yüzdesi"
                    min={1}
                    max={25}
                    value={fxIncreasePct}
                    onChange={(e) => setFxIncreasePct(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <Button
                  variant="default"
                  disabled={atRiskQuotes.length === 0 || repriceMutation.isPending}
                  onClick={() => repriceMutation.mutate(atRiskQuotes.map((q) => q.id))}
                >
                  <RefreshCw className="h-4 w-4" />
                  Riskli {atRiskQuotes.length} Teklifi +%{fxIncreasePct} Revize Et
                </Button>
              </div>

              {marginRisks.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  Şu an açık (Taslak veya Gönderildi) teklif bulunmuyor.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {marginRisks.map((q) => (
                    <div
                      key={q.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-sm ${
                        q.isAtRisk
                          ? "border-brand-danger/40 bg-brand-danger/5"
                          : "border-border bg-background"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-primary tabular-nums">
                            {q.quoteNumber}
                          </span>
                          {q.isAtRisk ? (
                            <Badge variant="danger" className="gap-1">
                              <AlertTriangle className="h-3 w-3" /> Marj Riski (%{q.adjustedMarginPct})
                            </Badge>
                          ) : (
                            <Badge variant="success">Güvenli (%{q.adjustedMarginPct})</Badge>
                          )}
                        </div>
                        <div className="font-medium text-foreground mt-0.5 truncate">{q.title}</div>
                        <div className="text-xs text-muted-foreground">{q.customerName}</div>
                      </div>

                      <div className="text-right tabular-nums">
                        <div className="text-xs text-muted-foreground">
                          Mevcut: {formatCurrency(q.currentTotal)}
                        </div>
                        <div className="text-sm font-bold text-secondary">
                          Önerilen: {formatCurrency(q.recommendedTotal)}
                        </div>
                        <div className="text-[11px] text-brand-danger">
                          Kâr kaybı: -{formatCurrency(q.marginLossTry)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: MACHINE CAPACITY, OEE & SMART DUE DATE */}
        <TabsContent value="capacity" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Gauge className="h-4 w-4 text-secondary" />
                  Makine Doluluk, Setup Süresi & OEE Durumu
                </CardTitle>
                <CardDescription>
                  Aktif iş emirleriniz ve makine başına kalıp/renk ayar süreleri baz alınarak
                  hesaplanmıştır.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {data.machineSchedule.map((m) => (
                  <div key={m.id} className="rounded-lg border border-border bg-background p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-foreground">{m.name}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          {m.queuedJobs} iş • {formatNumber(m.queuedUnits)} adet • Setup:{" "}
                          {m.setupMinutesPerJob} dk/iş • OEE: %{m.oeePercent}
                        </div>
                      </div>
                      <Badge
                        variant={
                          m.utilizationPercent >= 85
                            ? "danger"
                            : m.utilizationPercent >= 60
                              ? "warning"
                              : "success"
                        }
                      >
                        %{m.utilizationPercent} Dolu ({m.totalHoursBooked} saat)
                      </Badge>
                    </div>
                    <Progress value={m.utilizationPercent} />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-primary/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  Akıllı Termin Önerisi
                </CardTitle>
                <CardDescription>
                  Satışçı yeni sipariş adedini girsin, sistem gerçekçi teslim tarihini versin.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Yeni Sipariş Adedi</Label>
                  <Input
                    type="number"
                    step="1000"
                    value={simQty}
                    onChange={(e) => setSimQty(Math.max(500, Number(e.target.value) || 1000))}
                  />
                </div>
                <div className="rounded-xl bg-primary text-primary-foreground p-4 text-center space-y-1">
                  <div className="text-xs text-primary-foreground/80">
                    Önerilen En Erken Güvenli Termin
                  </div>
                  <div className="text-2xl font-bold tabular-nums">
                    {format(addDays(new Date(), maxMachineDays), "dd MMMM yyyy", { locale: tr })}
                  </div>
                  <div className="text-xs text-primary-foreground/80">
                    ({maxMachineDays} iş günü — setup & OEE dahil)
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 4: EURO PALLET & TRUCK LOADING */}
        <TabsContent value="pallet" className="space-y-4">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Package className="h-4 w-4 text-secondary" />
                  Koli & Palet Parametreleri
                </CardTitle>
                <CardDescription>
                  Katlanmış düz koli istifine göre Euro Palet (80×120 cm) ve 13.6m Tır yükleme
                  hesabı.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-xs">En (mm)</Label>
                    <Input
                      type="number"
                      value={palletInput.boxWidthMm}
                      onChange={(e) =>
                        setPalletInput((p) => ({ ...p, boxWidthMm: Number(e.target.value) || 0 }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Boy (mm)</Label>
                    <Input
                      type="number"
                      value={palletInput.boxLengthMm}
                      onChange={(e) =>
                        setPalletInput((p) => ({ ...p, boxLengthMm: Number(e.target.value) || 0 }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Yükseklik (mm)</Label>
                    <Input
                      type="number"
                      value={palletInput.boxHeightMm}
                      onChange={(e) =>
                        setPalletInput((p) => ({ ...p, boxHeightMm: Number(e.target.value) || 0 }))
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-xs">Katlı Kalınlık (mm)</Label>
                    <Input
                      type="number"
                      value={palletInput.foldedThicknessMm}
                      onChange={(e) =>
                        setPalletInput((p) => ({
                          ...p,
                          foldedThicknessMm: Number(e.target.value) || 1,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Sipariş Adedi</Label>
                    <Input
                      type="number"
                      step="500"
                      value={palletInput.quantity}
                      onChange={(e) =>
                        setPalletInput((p) => ({ ...p, quantity: Number(e.target.value) || 100 }))
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-xs">Palet Standardı</Label>
                    <select
                      value={palletInput.palletType}
                      onChange={(e) =>
                        setPalletInput((p) => ({
                          ...p,
                          palletType: e.target.value as PalletInput["palletType"],
                        }))
                      }
                      className="flex h-11 sm:h-10 w-full rounded-lg border border-input bg-card px-3 text-base sm:text-sm"
                    >
                      <option value="EURO_800x1200">Euro Palet (80×120 cm)</option>
                      <option value="ISO_1000x1200">ISO Palet (100×120 cm)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Maks. İstif Yüksekliği (mm)</Label>
                    <Input
                      type="number"
                      step="100"
                      value={palletInput.maxStackHeightMm}
                      onChange={(e) =>
                        setPalletInput((p) => ({
                          ...p,
                          maxStackHeightMm: Number(e.target.value) || 1600,
                        }))
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-6 border-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Truck className="h-4 w-4 text-primary" />
                  Sevkiyat & Tır Yükleme Özeti
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted/50 p-3.5">
                    <div className="text-xs text-muted-foreground">1 Palete Sığan Adet</div>
                    <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                      {formatNumber(palletResult.boxesPerPallet)} ad
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {palletResult.boxesPerLayer} katman içi × {palletResult.layersPerPallet} sıra
                    </div>
                  </div>
                  <div className="rounded-lg bg-primary text-primary-foreground p-3.5">
                    <div className="text-xs text-primary-foreground/80">Toplam Palet İhtiyacı</div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                      {formatNumber(palletResult.totalPallets)} Palet
                    </div>
                    <div className="text-[11px] text-primary-foreground/80">
                      {palletResult.estimatedTrucksNeeded} adet 13.6m Tır
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Standart 13.6m Tır Doluluk Oranı</span>
                    <span className="font-bold tabular-nums text-secondary">
                      %{palletResult.truckFillPercent}
                    </span>
                  </div>
                  <Progress value={palletResult.truckFillPercent} />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border bg-background p-3.5 text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <TrendingUp className="h-4 w-4 text-brand-success" />
                    Tahmini Paletli Nakliye Maliyeti
                  </span>
                  <span className="font-bold tabular-nums text-foreground">
                    {formatCurrency(palletResult.estimatedShippingTry)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

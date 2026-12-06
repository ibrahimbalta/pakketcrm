"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Calculator, FilePlus2, Layers, Scale } from "lucide-react";
import {
  calculatePackagingCost,
  type PackagingCostInput,
} from "@/lib/packaging-cost";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/state-views";
import { Box3DDieLinePreview } from "@/components/calculator/box-3d-dieline-preview";

export function CostCalculatorView() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [customerId, setCustomerId] = useState("");
  const [productName, setProductName] = useState("Özel Baskılı Karton Kutu");
  const [input, setInput] = useState<PackagingCostInput>({
    packagingType: "KARTON_KUTU",
    widthMm: 220,
    lengthMm: 160,
    heightMm: 80,
    grammageGsm: 350,
    paperTonPriceTry: 58000,
    printColors: 4,
    surfaceFinish: "MAT_SELEFON",
    toolingFeeTry: 5500,
    wastePercent: 5,
    quantity: 3000,
    targetMarginPercent: 32,
  });

  const { data: customersData } = useQuery<{
    customers: Array<{ id: string; companyName: string }>;
  }>({
    queryKey: ["customers-select"],
    queryFn: async () => {
      const res = await fetch("/api/customers");
      if (!res.ok) throw new Error("Müşteriler alınamadı");
      return res.json();
    },
  });

  const result = useMemo(() => calculatePackagingCost(input), [input]);

  const createQuoteMutation = useMutation({
    mutationFn: async () => {
      const targetCust = customerId || customersData?.customers?.[0]?.id;
      if (!targetCust) throw new Error("Lütfen önce bir müşteri seçiniz");

      const validUntil = new Date();
      validUntil.setDate(validUntil.getDate() + 21);

      const categoryMap = {
        OLUKLU_KOLI: "Oluklu Koli",
        KARTON_KUTU: "Karton Kutu",
        ESNEK_AMBALAJ: "Esnek Ambalaj",
      };

      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: targetCust,
          title: `${productName} (${input.widthMm}×${input.lengthMm}×${input.heightMm} mm)`,
          status: "DRAFT",
          toolingFee: input.toolingFeeTry,
          isRepeatOrder: false,
          includeTieredPricing: true,
          taxRate: 20,
          validUntil: validUntil.toISOString().slice(0, 10),
          deliveryTerms: "10-14 iş günü, fabrika teslim",
          paymentTerms: "%50 sipariş onayında, %50 teslimatta",
          notes: `Maliyet Hesaplayıcı: ${input.grammageGsm}gr/m², %${input.wastePercent} fire, tahmini ${result.totalMaterialKg} kg hammadde.`,
          items: [
            {
              productName,
              category: categoryMap[input.packagingType],
              widthMm: input.widthMm,
              lengthMm: input.lengthMm,
              heightMm: input.heightMm,
              dimensionUnit: "mm",
              material: `${input.grammageGsm}gr/m² — ${input.surfaceFinish}`,
              printColors: `${input.printColors} Renk Baskı`,
              quantity: input.quantity,
              unitPrice: result.suggestedUnitPrice,
            },
          ],
        }),
      });
      if (!res.ok) throw new Error("Teklif oluşturulamadı");
      return res.json();
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast.success(`Teklif oluşturuldu: ${res.quote.quoteNumber}`);
      router.push("/quotes");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateField = <K extends keyof PackagingCostInput>(
    key: K,
    val: PackagingCostInput[K]
  ) => setInput((prev) => ({ ...prev, [key]: val }));

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb
          items={[{ label: "PAKKETCRM", href: "/dashboard" }, { label: "Maliyet Hesaplayıcı" }]}
        />
        <h1 className="text-2xl font-bold tracking-tight">
          Otomatik Ambalaj Maliyet & Tabaka Yerleşim Hesaplayıcısı
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Ölçü, gramaj, kağıt ton fiyatı, baskı ve hedef kâr marjından anında birim maliyet ve 3
          kademeli satış fiyatı çıkarın.
        </p>
      </div>

      {/* Live 3D Box & 2D FEFCO Die-Line Preview */}
      <Box3DDieLinePreview
        widthMm={input.widthMm}
        lengthMm={input.lengthMm}
        heightMm={input.heightMm}
        packagingType={input.packagingType}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Inputs */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-secondary" />
              Teknik Parametreler
            </CardTitle>
            <CardDescription>Tüm ölçüler milimetre (mm) cinsinden hesaplanır.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Ambalaj Türü</Label>
                <select
                  value={input.packagingType}
                  onChange={(e) =>
                    updateField(
                      "packagingType",
                      e.target.value as PackagingCostInput["packagingType"]
                    )
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  <option value="KARTON_KUTU">Karton Kutu (Bristol / Kuşe)</option>
                  <option value="OLUKLU_KOLI">Oluklu Koli (E / B / BC Dalga)</option>
                  <option value="ESNEK_AMBALAJ">Esnek Ambalaj (Doypack / Bobin)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Ürün / İş Adı</Label>
                <Input value={productName} onChange={(e) => setProductName(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">En (mm)</Label>
                <Input
                  type="number"
                  value={input.widthMm}
                  onChange={(e) => updateField("widthMm", Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Boy (mm)</Label>
                <Input
                  type="number"
                  value={input.lengthMm}
                  onChange={(e) => updateField("lengthMm", Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Yükseklik (mm)</Label>
                <Input
                  type="number"
                  value={input.heightMm}
                  onChange={(e) => updateField("heightMm", Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-xs">Kağıt Gramajı (gr/m²)</Label>
                <Input
                  type="number"
                  value={input.grammageGsm}
                  onChange={(e) => updateField("grammageGsm", Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Kağıt Ton Fiyatı (TL)</Label>
                <Input
                  type="number"
                  step="500"
                  value={input.paperTonPriceTry}
                  onChange={(e) => updateField("paperTonPriceTry", Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Baskı Renk Sayısı</Label>
                <Input
                  type="number"
                  min={0}
                  max={8}
                  value={input.printColors}
                  onChange={(e) => updateField("printColors", Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Yüzey İşlem / Selefon / Varak</Label>
                <select
                  value={input.surfaceFinish}
                  onChange={(e) =>
                    updateField(
                      "surfaceFinish",
                      e.target.value as PackagingCostInput["surfaceFinish"]
                    )
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  <option value="NONE">Yüzey İşlem Yok</option>
                  <option value="MAT_SELEFON">Mat / Soft-Touch Selefon</option>
                  <option value="PARLAK_LAK">Parlak Dispersiyon Lak</option>
                  <option value="ALTIN_VARAK_GOFRE">Altın Varak + Gofre</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Bıçak / Klişe Bedeli (TL)</Label>
                <Input
                  type="number"
                  step="100"
                  value={input.toolingFeeTry}
                  onChange={(e) => updateField("toolingFeeTry", Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-border pt-4">
              <div className="space-y-1">
                <Label className="text-xs">Tiraj (Adet)</Label>
                <Input
                  type="number"
                  step="500"
                  value={input.quantity}
                  onChange={(e) => updateField("quantity", Number(e.target.value) || 100)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Tahmini Fire (%)</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={input.wastePercent}
                  onChange={(e) => updateField("wastePercent", Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Hedef Kâr Marjı (%)</Label>
                <Input
                  type="number"
                  value={input.targetMarginPercent}
                  onChange={(e) => updateField("targetMarginPercent", Number(e.target.value) || 10)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Live Output */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="border-primary/40">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Maliyet & Fiyat Özeti</CardTitle>
                <Badge variant="success">%{input.targetMarginPercent} Marj</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-muted/50 p-3">
                  <div className="text-xs text-muted-foreground">Birim Maliyet</div>
                  <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
                    {formatCurrency(result.totalUnitCost)}
                  </div>
                </div>
                <div className="rounded-lg bg-primary text-primary-foreground p-3">
                  <div className="text-xs text-primary-foreground/80">Önerilen Satış Fiyatı</div>
                  <div className="mt-1 text-xl font-bold tabular-nums">
                    {formatCurrency(result.suggestedUnitPrice)}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-secondary" />
                    Açık Tabaka / Bıçak Alanı
                  </span>
                  <span className="font-medium tabular-nums">
                    {result.blankWidthMm}×{result.blankLengthMm} mm ({result.blankAreaM2} m²)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">70×100 cm Tabaka Yerleşimi</span>
                  <span className="font-medium tabular-nums">
                    {result.piecesPer70x100Sheet} adet / tabaka
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5 text-primary" />
                    Toplam Hammadde İhtiyacı
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatNumber(result.totalMaterialKg)} kg ({result.unitWeightGrams} gr/ad)
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span className="text-muted-foreground">Toplam Tahmini Net Kâr</span>
                  <span className="font-bold tabular-nums text-brand-success">
                    {formatCurrency(result.expectedProfitTry)}
                  </span>
                </div>
              </div>

              {/* 3-Tier Pricing */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  3 Kademeli Tiraj Önizlemesi
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {result.tiers.map((t) => (
                    <div
                      key={t.quantity}
                      className="rounded-md border border-border bg-background p-2.5 text-center"
                    >
                      <div className="text-[11px] font-semibold text-primary tabular-nums">
                        {formatNumber(t.quantity)} ad
                      </div>
                      <div className="mt-0.5 text-sm font-bold tabular-nums text-secondary">
                        {formatCurrency(t.unitPrice)}
                      </div>
                      <div className="text-[10px] text-muted-foreground tabular-nums">
                        Mal: {formatCurrency(t.unitCost)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Convert to Quote */}
              <div className="border-t border-border pt-3 space-y-2.5">
                <Label className="text-xs">Teklif Oluşturulacak Müşteri</Label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-card px-2.5 text-xs"
                >
                  <option value="">Varsayılan ilk müşteri</option>
                  {(customersData?.customers || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
                <Button
                  className="w-full"
                  disabled={createQuoteMutation.isPending}
                  onClick={() => createQuoteMutation.mutate()}
                >
                  <FilePlus2 className="h-4 w-4" />
                  Bu Hesapla Kademeli Teklif Oluştur
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

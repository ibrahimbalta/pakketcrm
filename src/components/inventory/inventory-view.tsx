"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, Boxes, Minus, Phone, Plus } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Breadcrumb,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from "@/components/ui/state-views";

interface RawMaterialRecord {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStock: number;
  unitCost: number;
  supplierName: string;
  supplierPhone: string | null;
}

const CAT_LABELS: Record<string, string> = {
  KAGIT_TABAKA: "Kağıt Tabaka",
  OLUKLU_LEVHA: "Oluklu Levha",
  BOBIN_FILM: "Bobin / Film",
  MUREKKEP_LAK: "Mürekkep & Lak",
  YAPISTIRICI: "Tutkal / Yapıştırıcı",
};

export function InventoryView() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("KAGIT_TABAKA");
  const [unit, setUnit] = useState("kg");
  const [currentStock, setCurrentStock] = useState("1000");
  const [minStock, setMinStock] = useState("500");
  const [unitCost, setUnitCost] = useState("55");
  const [supplierName, setSupplierName] = useState("");
  const supplierPhone = "";

  const { data, isLoading, isError, refetch } = useQuery<{ materials: RawMaterialRecord[] }>({
    queryKey: ["inventory"],
    queryFn: async () => {
      const res = await fetch("/api/inventory");
      if (!res.ok) throw new Error("Stok alınamadı");
      return res.json();
    },
  });

  const adjustMutation = useMutation({
    mutationFn: async ({ id, delta }: { id: string; delta: number }) => {
      const res = await fetch(`/api/inventory/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta }),
      });
      if (!res.ok) throw new Error("Stok güncellenemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success("Stok hareketi işlendi");
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name,
          category,
          unit,
          currentStock: Number(currentStock),
          minStock: Number(minStock),
          unitCost: Number(unitCost),
          supplierName,
          supplierPhone,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Hammadde eklenemedi");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success("Yeni hammadde kartı eklendi");
      setDialogOpen(false);
      setCode("");
      setName("");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const materials = data?.materials || [];
  const criticalCount = materials.filter((m) => m.currentStock <= m.minStock).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb
            items={[{ label: "PAKKETCRM", href: "/dashboard" }, { label: "Hammadde & Stok" }]}
          />
          <h1 className="text-2xl font-bold tracking-tight">Hammadde & Tedarikçi Stok Takibi</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Kağıt tabaka, oluklu levha, bobin ve mürekkep stoklarını kritik eşik uyarılarıyla izleyin.
          </p>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Yeni Hammadde
        </Button>
      </div>

      {criticalCount > 0 && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-lg border border-brand-danger/30 bg-brand-danger/5 px-4 py-3 text-sm text-brand-danger"
        >
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>
            <strong>{criticalCount} hammadde</strong> kritik stok seviyesinin altında! Üretim
            aksaması yaşamamak için tedarikçi siparişi açmanız önerilir.
          </span>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : materials.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="Henüz hammadde kaydı yok"
          description="Kağıt, bobin ve mürekkep stoklarınızı ekleyerek kritik seviye takibini başlatın."
          actionLabel="İlk Hammaddeyi Ekle"
          onAction={() => setDialogOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {materials.map((m) => {
            const isLow = m.currentStock <= m.minStock;
            const step = m.unit === "rulo" ? 5 : 100;
            return (
              <Card
                key={m.id}
                className={isLow ? "border-brand-danger/50 bg-brand-danger/[0.02]" : ""}
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-primary tabular-nums">{m.code}</div>
                      <h3 className="font-semibold text-foreground mt-0.5">{m.name}</h3>
                    </div>
                    <Badge variant={isLow ? "danger" : "success"}>
                      {isLow ? "Kritik Stok" : "Yeterli"}
                    </Badge>
                  </div>

                  <div className="flex items-baseline justify-between rounded-md bg-muted/50 px-3 py-2">
                    <div>
                      <div className="text-[11px] text-muted-foreground">Mevcut Stok</div>
                      <div className="text-lg font-bold tabular-nums text-foreground">
                        {formatNumber(m.currentStock)} {m.unit}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-muted-foreground">Kritik Eşik</div>
                      <div className="text-xs font-medium tabular-nums">
                        {formatNumber(m.minStock)} {m.unit}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground space-y-1">
                    <div>
                      Kategori: <strong className="text-foreground">{CAT_LABELS[m.category] || m.category}</strong> • Birim:{" "}
                      {formatCurrency(m.unitCost)}/{m.unit}
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Tedarikçi: {m.supplierName}</span>
                      {m.supplierPhone && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Phone className="h-3 w-3" /> {m.supplierPhone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-border pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8 text-xs"
                      disabled={adjustMutation.isPending}
                      onClick={() => adjustMutation.mutate({ id: m.id, delta: -step })}
                    >
                      <Minus className="h-3.5 w-3.5" /> -{step} {m.unit}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1 h-8 text-xs"
                      disabled={adjustMutation.isPending}
                      onClick={() => adjustMutation.mutate({ id: m.id, delta: step })}
                    >
                      <Plus className="h-3.5 w-3.5" /> +{step} {m.unit}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Yeni Hammadde Kartı</DialogTitle>
            <DialogDescription>Tedarikçi ve kritik stok eşiği bilgilerini girin.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Stok Kodu *</Label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="HM-KRF-150" />
              </div>
              <div className="space-y-1">
                <Label>Kategori</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  {Object.entries(CAT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Hammadde Adı *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: 350gr Amerikan Bristol"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Mevcut Stok</Label>
                <Input type="number" value={currentStock} onChange={(e) => setCurrentStock(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Kritik Eşik</Label>
                <Input type="number" value={minStock} onChange={(e) => setMinStock(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Birim</Label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-2 text-sm"
                >
                  <option value="kg">kg</option>
                  <option value="m2">m²</option>
                  <option value="rulo">rulo</option>
                  <option value="adet">adet</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Tedarikçi Firma *</Label>
                <Input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Birim Maliyet (TL)</Label>
                <Input type="number" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Vazgeç
            </Button>
            <Button
              disabled={!code || !name || !supplierName || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

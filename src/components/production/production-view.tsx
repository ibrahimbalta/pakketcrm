"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Factory,
  PackageCheck,
  QrCode,
  RefreshCw,
  Scissors,
  Truck,
} from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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

const STATIONS = [
  { id: "GRAFIK_ONAY", label: "Grafik Onay", short: "1. Grafik" },
  { id: "BICAK_KLISE", label: "Bıçak / Klişe", short: "2. Kalıp" },
  { id: "BASKI", label: "Baskı", short: "3. Baskı" },
  { id: "SELEFON_LAK", label: "Selefon / Lak", short: "4. Yüzey" },
  { id: "KESIM_YAPISTIRMA", label: "Kesim & Yapıştırma", short: "5. Kesim" },
  { id: "KALITE_KONTROL", label: "Kalite Kontrol", short: "6. Kalite" },
  { id: "SEVKIYAT", label: "Sevkiyat", short: "7. Sevkiyat" },
] as const;

interface ProductionOrder {
  id: string;
  orderNumber: string;
  title: string;
  status: string;
  productionStage: string;
  quantity: number;
  shippedQuantity: number;
  wasteRate: number;
  category: string;
  dueDate: string;
  customer: {
    id: string;
    companyName: string;
    contactName: string;
    overdueBalance: number;
  };
  dieTooling: {
    id: string;
    code: string;
    shelfLocation: string;
    type: string;
  } | null;
}

export function ProductionView() {
  const queryClient = useQueryClient();
  const [selectedOrder, setSelectedOrder] = useState<ProductionOrder | null>(null);
  const [shipQtyInput, setShipQtyInput] = useState("");
  const [wasteInput, setWasteInput] = useState("");
  const [showDelivered, setShowDelivered] = useState(false);
  const [mobileStation, setMobileStation] = useState<string>("ALL");

  const { data, isLoading, isError, refetch } = useQuery<{ orders: ProductionOrder[] }>({
    queryKey: ["production"],
    queryFn: async () => {
      const res = await fetch("/api/production");
      if (!res.ok) throw new Error("Üretim panosu yüklenemedi");
      return res.json();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: {
      orderId: string;
      productionStage?: string;
      shippedQuantity?: number;
      wasteRate?: number;
    }) => {
      const res = await fetch("/api/production", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Üretim güncellenemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["production"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Üretim ve sevkiyat bilgisi güncellendi");
      setSelectedOrder(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const repeatMutation = useMutation({
    mutationFn: async (sourceOrderId: string) => {
      const res = await fetch("/api/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceOrderId }),
      });
      if (!res.ok) throw new Error("Tekrar sipariş oluşturulamadı");
      return res.json();
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["production"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`Tekrar sipariş açıldı: ${res.order.orderNumber}`, {
        description: "Mevcut bıçak/klişe ile 0 TL kalıp maliyetiyle üretime alındı.",
      });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openShipmentModal = (order: ProductionOrder) => {
    setSelectedOrder(order);
    setShipQtyInput(String(order.shippedQuantity));
    setWasteInput(String(order.wasteRate));
  };

  const allOrders = data?.orders || [];
  const visibleOrders = showDelivered
    ? allOrders
    : allOrders.filter((o) => o.status !== "DELIVERED");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM", href: "/" }, { label: "Üretim Panosu" }]} />
          <h1 className="text-2xl font-bold tracking-tight">Üretim İstasyonları & Kısmi Sevkiyat</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Grafik onayından sevkiyata kadar her iş emrinin anlık istasyonunu, fire oranını ve kısmi
            teslimatlarını yönetin.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDelivered((v) => !v)}
        >
          <PackageCheck className="h-4 w-4" />
          {showDelivered ? "Sadece Aktif İşler" : "Teslim Edilenleri de Göster"}
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : visibleOrders.length === 0 ? (
        <EmptyState
          icon={Factory}
          title="Aktif üretim iş emri bulunmuyor"
          description="Siparişler modülünden yeni iş emri açtığınızda istasyonlara otomatik düşecektir."
        />
      ) : (
        <>
          {/* Mobile Horizontal Station Filter Pills */}
          <div className="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            <button
              type="button"
              onClick={() => setMobileStation("ALL")}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                mobileStation === "ALL"
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "border border-border bg-card text-muted-foreground"
              }`}
            >
              Tümü ({visibleOrders.length})
            </button>
            {STATIONS.map((st) => {
              const count = visibleOrders.filter((o) => o.productionStage === st.id).length;
              const active = mobileStation === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setMobileStation(st.id)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "border border-border bg-card text-muted-foreground"
                  }`}
                >
                  {st.short} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {STATIONS.map((station, stationIndex) => {
              const stationOrders = visibleOrders.filter(
                (o) => o.productionStage === station.id
              );
              const nextStation = STATIONS[stationIndex + 1];
              const hiddenOnMobile =
                mobileStation !== "ALL" && mobileStation !== station.id;

              return (
                <div
                  key={station.id}
                  className={`${
                    hiddenOnMobile ? "hidden md:flex" : "flex"
                  } flex-col rounded-lg border border-border bg-muted/30 p-3 space-y-3`}
                >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    {station.short}
                  </h2>
                  <Badge variant="outline" className="tabular-nums text-[11px]">
                    {stationOrders.length}
                  </Badge>
                </div>

                {stationOrders.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border bg-card/50 p-4 text-center text-xs text-muted-foreground">
                    Bu istasyonda iş yok
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {stationOrders.map((order) => {
                      const shipPct =
                        order.quantity > 0
                          ? Math.min(100, Math.round((order.shippedQuantity / order.quantity) * 100))
                          : 0;
                      const isPartial =
                        order.shippedQuantity > 0 && order.shippedQuantity < order.quantity;

                      return (
                        <Card key={order.id} className="shadow-subtle">
                          <CardContent className="p-3.5 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-secondary tabular-nums">
                                {order.orderNumber}
                              </span>
                              <span className="text-[11px] text-muted-foreground tabular-nums">
                                Termin: {format(new Date(order.dueDate), "dd MMM", { locale: tr })}
                              </span>
                            </div>

                            <div>
                              <div className="text-sm font-semibold text-foreground leading-snug">
                                {order.title}
                              </div>
                              <div className="text-xs text-muted-foreground mt-0.5">
                                {order.customer.companyName}
                              </div>
                            </div>

                            {/* Risk warning if customer has overdue balance */}
                            {order.customer.overdueBalance > 0 && (
                              <div className="flex items-center gap-1.5 rounded bg-brand-danger/10 px-2 py-1 text-[11px] font-medium text-brand-danger">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                <span>Vadesi geçmiş bakiye mevcut</span>
                              </div>
                            )}

                            {/* Tooling / Die Shelf Tag */}
                            {order.dieTooling && (
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground bg-muted/60 rounded px-2 py-1">
                                <Scissors className="h-3 w-3 text-primary shrink-0" />
                                <span className="truncate">
                                  {order.dieTooling.code} • {order.dieTooling.shelfLocation}
                                </span>
                              </div>
                            )}

                            {/* Partial Shipment Progress */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-muted-foreground">
                                  Sevkiyat {isPartial ? "(Kısmi)" : ""}
                                </span>
                                <span className="font-medium tabular-nums">
                                  {formatNumber(order.shippedQuantity)} /{" "}
                                  {formatNumber(order.quantity)}
                                </span>
                              </div>
                              <Progress value={shipPct} />
                              {order.wasteRate > 0 && (
                                <div className="text-[10px] text-muted-foreground tabular-nums">
                                  Fire Oranı: %{order.wasteRate}
                                </div>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border">
                              <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 shrink-0"
                                title="QR Kodlu İş Emri Fişi (PDF)"
                              >
                                <a
                                  href={`/api/orders/${order.id}/work-order-pdf`}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label="QR İş Emri PDF"
                                >
                                  <QrCode className="h-3.5 w-3.5 text-primary" />
                                </a>
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px] flex-1"
                                onClick={() => openShipmentModal(order)}
                              >
                                <Truck className="h-3 w-3" />
                                Sevkiyat / Fire
                              </Button>

                              {nextStation ? (
                                <Button
                                  size="sm"
                                  className="h-7 text-[11px] flex-1"
                                  disabled={updateMutation.isPending}
                                  onClick={() =>
                                    updateMutation.mutate({
                                      orderId: order.id,
                                      productionStage: nextStation.id,
                                    })
                                  }
                                >
                                  İlerlet
                                  <ArrowRight className="h-3 w-3" />
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="h-7 text-[11px] flex-1"
                                  disabled={repeatMutation.isPending}
                                  onClick={() => repeatMutation.mutate(order.id)}
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  Tekrar Sipariş
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </>
      )}

      {/* Partial Shipment & Waste Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(o) => !o && setSelectedOrder(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Kısmi Sevkiyat & Fire Kaydı</DialogTitle>
            <DialogDescription>
              {selectedOrder?.orderNumber} — Toplam sipariş:{" "}
              {selectedOrder ? formatNumber(selectedOrder.quantity) : 0} adet (±%10 tolerans
              desteklenir)
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="shipQty">Sevk Edilen Toplam Adet</Label>
              <Input
                id="shipQty"
                type="number"
                inputMode="numeric"
                value={shipQtyInput}
                onChange={(e) => setShipQtyInput(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wasteRate">Üretim Fire Oranı (%)</Label>
              <Input
                id="wasteRate"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={wasteInput}
                onChange={(e) => setWasteInput(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedOrder(null)}>
              Vazgeç
            </Button>
            <Button
              disabled={updateMutation.isPending}
              onClick={() =>
                selectedOrder &&
                updateMutation.mutate({
                  orderId: selectedOrder.id,
                  shippedQuantity: Number(shipQtyInput) || 0,
                  wasteRate: Number(wasteInput) || 0,
                })
              }
            >
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

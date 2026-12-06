"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Factory, Printer, Scissors } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState, TableSkeleton } from "@/components/ui/state-views";

const STATIONS = [
  { id: "GRAFIK_ONAY", label: "1. Grafik Onay" },
  { id: "BICAK_KLISE", label: "2. Bıçak / Klişe" },
  { id: "BASKI", label: "3. Baskı" },
  { id: "SELEFON_LAK", label: "4. Selefon / Lak" },
  { id: "KESIM_YAPISTIRMA", label: "5. Kesim & Yapıştırma" },
  { id: "KALITE_KONTROL", label: "6. Kalite Kontrol" },
  { id: "SEVKIYAT", label: "7. Sevkiyat" },
];

interface WorkOrderDetail {
  id: string;
  orderNumber: string;
  title: string;
  category: string;
  productionStage: string;
  quantity: number;
  shippedQuantity: number;
  wasteRate: number;
  dueDate: string;
  notes: string | null;
  customer: { companyName: string };
  dieTooling: { code: string; shelfLocation: string } | null;
}

export default function MobileWorkOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [shippedQty, setShippedQty] = useState("");
  const [wasteRate, setWasteRate] = useState("");

  const { data, isLoading, isError } = useQuery<{ order: WorkOrderDetail }>({
    queryKey: ["work-order", id],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${id}`);
      if (!res.ok) throw new Error("İş emri bulunamadı");
      return res.json();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: {
      productionStage?: string;
      shippedQuantity?: number;
      wasteRate?: number;
    }) => {
      const res = await fetch("/api/production", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: id, ...payload }),
      });
      if (!res.ok) throw new Error("Güncellenemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work-order", id] });
      queryClient.invalidateQueries({ queryKey: ["production"] });
      toast.success("Atölye istasyonu güncellendi");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <TableSkeleton rows={4} />;
  if (isError || !data) return <ErrorState title="İş emri bulunamadı" />;

  const { order } = data;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <Button asChild variant="outline" size="sm">
          <Link href="/production">
            <ArrowLeft className="h-4 w-4" />
            Üretim Panosu
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <a href={`/api/orders/${order.id}/work-order-pdf`} target="_blank" rel="noreferrer">
            <Printer className="h-4 w-4" />
            QR İş Emri PDF
          </a>
        </Button>
      </div>

      <Card>
        <CardHeader className="border-b border-border bg-muted/30">
          <div className="flex items-center justify-between">
            <Badge variant="secondary" className="tabular-nums">
              {order.orderNumber}
            </Badge>
            <span className="text-xs text-muted-foreground tabular-nums">
              Termin: {format(new Date(order.dueDate), "dd MMM yyyy", { locale: tr })}
            </span>
          </div>
          <CardTitle className="text-lg pt-1 flex items-center gap-2">
            <Factory className="h-5 w-5 text-primary" />
            {order.title}
          </CardTitle>
          <CardDescription>
            {order.customer.companyName} • {formatNumber(order.quantity)} adet ({order.category})
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          {order.dieTooling && (
            <div className="flex items-center gap-2 rounded-md border border-border bg-background p-3 text-sm">
              <Scissors className="h-4 w-4 text-secondary shrink-0" />
              <span>
                Bıçak/Klişe: <strong>{order.dieTooling.code}</strong> • Raf:{" "}
                <strong>{order.dieTooling.shelfLocation}</strong>
              </span>
            </div>
          )}

          {/* Big Touch Buttons for Factory Floor */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Aktif İstasyonu Seç (Tek Dokunuşla Güncelle)
            </Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {STATIONS.map((st) => {
                const active = order.productionStage === st.id;
                return (
                  <Button
                    key={st.id}
                    variant={active ? "default" : "outline"}
                    className="h-12 justify-between text-sm"
                    disabled={updateMutation.isPending}
                    onClick={() => updateMutation.mutate({ productionStage: st.id })}
                  >
                    <span>{st.label}</span>
                    {active && <CheckCircle2 className="h-4 w-4" />}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Partial Shipment & Waste */}
          <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
            <div className="space-y-1">
              <Label className="text-xs">Sevk Edilen Adet (Şu an: {order.shippedQuantity})</Label>
              <Input
                type="number"
                inputMode="numeric"
                placeholder={String(order.shippedQuantity)}
                value={shippedQty}
                onChange={(e) => setShippedQty(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Fire Oranı % (Şu an: %{order.wasteRate})</Label>
              <Input
                type="number"
                step="0.1"
                inputMode="decimal"
                placeholder={String(order.wasteRate)}
                value={wasteRate}
                onChange={(e) => setWasteRate(e.target.value)}
              />
            </div>
          </div>

          <Button
            className="w-full h-11"
            disabled={updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({
                shippedQuantity: shippedQty !== "" ? Number(shippedQty) : order.shippedQuantity,
                wasteRate: wasteRate !== "" ? Number(wasteRate) : order.wasteRate,
              })
            }
          >
            Sevkiyat & Fire Bilgisini Kaydet
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

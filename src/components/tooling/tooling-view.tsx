"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Download, MapPin, Plus, Scissors, Wrench } from "lucide-react";
import { formatCurrency, formatDimensions } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { DataTable } from "@/components/data-table/data-table";

interface ToolingRecord {
  id: string;
  code: string;
  type: "BICAK" | "KLISE";
  name: string;
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  unit: string;
  shelfLocation: string;
  usageCount: number;
  costAmount: number;
  status: "ACTIVE" | "MAINTENANCE" | "ARCHIVED";
  notes: string | null;
  customer: { id: string; companyName: string };
}

export function ToolingView() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);

  const [customerId, setCustomerId] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<"BICAK" | "KLISE">("BICAK");
  const [name, setName] = useState("");
  const [widthMm, setWidthMm] = useState("400");
  const [lengthMm, setLengthMm] = useState("300");
  const [heightMm, setHeightMm] = useState("250");
  const [shelfLocation, setShelfLocation] = useState("Raf A-05");
  const [costAmount, setCostAmount] = useState("6000");

  const { data, isLoading, isError, refetch } = useQuery<{ toolings: ToolingRecord[] }>({
    queryKey: ["tooling"],
    queryFn: async () => {
      const res = await fetch("/api/tooling");
      if (!res.ok) throw new Error("Bıçak arşivi alınamadı");
      return res.json();
    },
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

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/tooling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          code,
          type,
          name,
          widthMm: Number(widthMm),
          lengthMm: Number(lengthMm),
          heightMm: Number(heightMm),
          unit: "mm",
          shelfLocation,
          costAmount: Number(costAmount),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Kayıt oluşturulamadı");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tooling"] });
      toast.success("Bıçak / klişe arşive eklendi");
      setDialogOpen(false);
      setCode("");
      setName("");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const patchMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "ACTIVE" | "MAINTENANCE" | "ARCHIVED";
    }) => {
      const res = await fetch(`/api/tooling/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Durum güncellenemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tooling"] });
      toast.success("Kalıp durumu güncellendi");
    },
  });

  const columns = useMemo<ColumnDef<ToolingRecord>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Kod & Tür",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-primary tabular-nums">{row.original.code}</div>
            <Badge variant="outline" className="mt-0.5 text-[10px]">
              {row.original.type === "BICAK" ? "Kesim Bıçağı" : "Baskı Klişesi"}
            </Badge>
          </div>
        ),
      },
      {
        accessorKey: "name",
        header: "Kalıp & Müşteri",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">
              {row.original.customer.companyName}
            </div>
          </div>
        ),
      },
      {
        id: "dims",
        header: "Ölçü",
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">
            {formatDimensions(
              row.original.widthMm,
              row.original.lengthMm,
              row.original.heightMm,
              row.original.unit
            )}
          </span>
        ),
      },
      {
        accessorKey: "shelfLocation",
        header: "Raf Konumu",
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-xs font-medium">
            <MapPin className="h-3 w-3 text-secondary" />
            {row.original.shelfLocation}
          </span>
        ),
      },
      {
        accessorKey: "usageCount",
        header: "Kullanım",
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">{row.original.usageCount} baskı/kesim</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Durum",
        cell: ({ row }) => (
          <select
            aria-label="Kalıp durumu"
            value={row.original.status}
            onChange={(e) =>
              patchMutation.mutate({
                id: row.original.id,
                status: e.target.value as "ACTIVE" | "MAINTENANCE" | "ARCHIVED",
              })
            }
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="ACTIVE">Hazır (Aktif)</option>
            <option value="MAINTENANCE">Bakımda</option>
            <option value="ARCHIVED">Arşivlendi</option>
          </select>
        ),
      },
    ],
    [patchMutation]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM", href: "/" }, { label: "Bıçak & Klişe Arşivi" }]} />
          <h1 className="text-2xl font-bold tracking-tight">Bıçak & Klişe Arşivi</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Müşterilere ait kesim bıçakları ve klişelerin raf konumu, kullanım sayısı ve bakım
            durumu.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/api/tooling/export" download="pakketcrm-bicak-klise.csv">
              <Download className="h-4 w-4" />
              Excel İndir
            </a>
          </Button>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Yeni Bıçak / Klişe
          </Button>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={data?.toolings || []}
          searchPlaceholder="Kod, müşteri, raf konumu veya ölçü ara..."
          emptyState={
            <EmptyState
              icon={Scissors}
              title="Bıçak & klişe kaydı bulunmuyor"
              description="Tekrar siparişlerde bıçak aramakla vakit kaybetmemek için ilk kalıbı arşive ekleyin."
              actionLabel="İlk Kalıbı Ekle"
              onAction={() => setDialogOpen(true)}
            />
          }
          renderMobileCard={(t) => (
            <Card className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-primary tabular-nums">{t.code}</div>
                  <div className="font-semibold text-foreground">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.customer.companyName}</div>
                </div>
                <Badge variant={t.status === "ACTIVE" ? "success" : "warning"}>
                  {t.status === "ACTIVE" ? "Hazır" : "Bakımda"}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-secondary" />
                  {t.shelfLocation}
                </span>
                <span className="tabular-nums">
                  {t.usageCount} kullanım • {formatCurrency(t.costAmount)}
                </span>
              </div>
            </Card>
          )}
        />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-secondary" />
              Yeni Bıçak / Klişe Kaydı
            </DialogTitle>
            <DialogDescription>
              Raf konumunu ve ölçüleri girerek atölye ekibinin anında bulmasını sağlayın.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Müşteri *</Label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="">Seçiniz...</option>
                {(customersData?.customers || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Kalıp Kodu *</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Örn: BCK-2026-030"
                />
              </div>
              <div className="space-y-1">
                <Label>Tür</Label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as "BICAK" | "KLISE")}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  <option value="BICAK">Kesim Bıçağı</option>
                  <option value="KLISE">Baskı Klişesi</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Kalıp Tanımı *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: 400×300×250 Dopel Koli Bıçağı"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">En (mm)</Label>
                <Input type="number" value={widthMm} onChange={(e) => setWidthMm(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Boy (mm)</Label>
                <Input
                  type="number"
                  value={lengthMm}
                  onChange={(e) => setLengthMm(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Yükseklik (mm)</Label>
                <Input
                  type="number"
                  value={heightMm}
                  onChange={(e) => setHeightMm(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Raf Konumu *</Label>
                <Input
                  value={shelfLocation}
                  onChange={(e) => setShelfLocation(e.target.value)}
                  placeholder="Raf A-05"
                />
              </div>
              <div className="space-y-1">
                <Label>Maliyet (TL)</Label>
                <Input
                  type="number"
                  value={costAmount}
                  onChange={(e) => setCostAmount(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Vazgeç
            </Button>
            <Button
              disabled={!customerId || !code || !name || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Arşive Ekle
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import {
  Loader2,
  MoreHorizontal,
  Package,
  Plus,
  Trash2,
  Truck,
} from "lucide-react";
import {
  orderSchema,
  type OrderFormInput,
  type OrderFormValues,
} from "@/lib/validations";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Breadcrumb,
  EmptyState,
  ErrorState,
  OrderStatusBadge,
  TableSkeleton,
} from "@/components/ui/state-views";
import { DataTable } from "@/components/data-table/data-table";

interface OrderRecord {
  id: string;
  orderNumber: string;
  title: string;
  status: string;
  totalAmount: number;
  quantity: number;
  category: string;
  dueDate: string;
  trackingCode: string | null;
  createdAt: string;
  customer: { id: string; companyName: string; contactName: string };
  quote: { id: string; quoteNumber: string } | null;
}

const ORDER_STATUSES = [
  { value: "PENDING", label: "Beklemede" },
  { value: "IN_PRODUCTION", label: "Üretimde" },
  { value: "QUALITY_CHECK", label: "Kalite Kontrol" },
  { value: "SHIPPED", label: "Kargoda" },
  { value: "DELIVERED", label: "Teslim Edildi" },
  { value: "CANCELLED", label: "İptal" },
];

const CATEGORIES = [
  "Oluklu Koli",
  "Karton Kutu",
  "Esnek Ambalaj",
  "Etiket & Baskı",
  "E-Ticaret Paketi",
];

function defaultDueDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().slice(0, 10);
}

export function OrdersView() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(searchParams.get("new") === "1");
  const [deleteTarget, setDeleteTarget] = useState<OrderRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderRecord | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ orders: OrderRecord[] }>({
    queryKey: ["orders", statusFilter],
    queryFn: async () => {
      const qs = statusFilter !== "ALL" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/orders${qs}`);
      if (!res.ok) throw new Error("Siparişler alınamadı");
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

  const form = useForm<OrderFormInput, unknown, OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerId: "",
      title: "",
      status: "PENDING",
      totalAmount: 45000,
      quantity: 2500,
      category: "Oluklu Koli",
      dueDate: defaultDueDate(),
      trackingCode: "",
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: OrderFormValues) => {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Sipariş oluşturulamadı");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Sipariş oluşturuldu");
      setDialogOpen(false);
      form.reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Durum güncellenemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Sipariş durumu güncellendi");
      setCancelTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Sipariş silinemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Sipariş silindi");
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns = useMemo<ColumnDef<OrderRecord>[]>(
    () => [
      {
        accessorKey: "orderNumber",
        header: "Sipariş No",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-secondary tabular-nums">
              {row.original.orderNumber}
            </div>
            {row.original.quote && (
              <div className="text-[11px] text-muted-foreground">
                Teklif: {row.original.quote.quoteNumber}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "title",
        header: "Sipariş & Müşteri",
        cell: ({ row }) => (
          <div className="max-w-xs">
            <div className="font-medium text-foreground truncate">{row.original.title}</div>
            <div className="text-xs text-muted-foreground truncate">
              {row.original.customer.companyName}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "category",
        header: "Kategori / Adet",
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="text-foreground">{row.original.category}</div>
            <div className="text-muted-foreground tabular-nums">
              {formatNumber(row.original.quantity)} adet
            </div>
          </div>
        ),
      },
      {
        accessorKey: "dueDate",
        header: "Termin",
        cell: ({ row }) => (
          <div className="text-xs tabular-nums">
            <div>{format(new Date(row.original.dueDate), "dd MMM yyyy", { locale: tr })}</div>
            {row.original.trackingCode && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <Truck className="h-3 w-3" /> {row.original.trackingCode}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "totalAmount",
        header: "Tutar",
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {formatCurrency(row.original.totalAmount)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Durum",
        cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => {
          const order = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Sipariş işlemleri">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Durumu Güncelle</DropdownMenuLabel>
                {ORDER_STATUSES.filter((s) => s.value !== "CANCELLED").map((st) => (
                  <DropdownMenuItem
                    key={st.value}
                    disabled={order.status === st.value}
                    onClick={() => statusMutation.mutate({ id: order.id, status: st.value })}
                  >
                    {st.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                {order.status !== "CANCELLED" && (
                  <DropdownMenuItem
                    onClick={() => setCancelTarget(order)}
                    className="text-brand-warning focus:text-brand-warning"
                  >
                    Siparişi İptal Et
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => setDeleteTarget(order)}
                  className="text-brand-danger focus:text-brand-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Sil
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [statusMutation]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM", href: "/" }, { label: "Siparişler" }]} />
          <h1 className="text-2xl font-bold tracking-tight">Sipariş & Üretim Takibi</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Üretim, kalite kontrol ve sevkiyat aşamalarını canlı olarak güncelleyin.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} size="sm">
          <Plus className="h-4 w-4" />
          Yeni Sipariş
        </Button>
      </div>

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="ALL">Tümü</TabsTrigger>
          <TabsTrigger value="PENDING">Beklemede</TabsTrigger>
          <TabsTrigger value="IN_PRODUCTION">Üretimde</TabsTrigger>
          <TabsTrigger value="QUALITY_CHECK">Kalite Kontrol</TabsTrigger>
          <TabsTrigger value="SHIPPED">Kargoda</TabsTrigger>
          <TabsTrigger value="DELIVERED">Teslim Edildi</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={data?.orders || []}
          searchPlaceholder="Sipariş no, müşteri veya kategori ara..."
          emptyState={
            <EmptyState
              icon={Package}
              title="Bu filtrede sipariş bulunmuyor"
              description="Yeni bir ambalaj siparişi oluşturabilir veya onaylı tekliflerinizi tek tıkla siparişe dönüştürebilirsiniz."
              actionLabel="Yeni Sipariş Oluştur"
              onAction={() => setDialogOpen(true)}
            />
          }
          renderMobileCard={(order) => (
            <Card className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-secondary tabular-nums">
                    {order.orderNumber}
                  </div>
                  <div className="font-semibold text-foreground">{order.title}</div>
                  <div className="text-xs text-muted-foreground">{order.customer.companyName}</div>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {order.category} • {formatNumber(order.quantity)} adet
                </span>
                <span className="tabular-nums">
                  Termin: {format(new Date(order.dueDate), "dd MMM", { locale: tr })}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2.5 gap-2">
                <div className="font-bold tabular-nums">{formatCurrency(order.totalAmount)}</div>
                <select
                  aria-label="Sipariş durumunu değiştir"
                  value={order.status}
                  onChange={(e) => {
                    if (e.target.value === "CANCELLED") {
                      setCancelTarget(order);
                    } else {
                      statusMutation.mutate({ id: order.id, status: e.target.value });
                    }
                  }}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </Card>
          )}
        />
      )}

      {/* New Order Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Yeni Sipariş Oluştur</DialogTitle>
            <DialogDescription>
              Üretim planlaması için müşteri, adet ve termin bilgilerini girin.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="orderCustomer">Müşteri *</Label>
              <select
                id="orderCustomer"
                {...form.register("customerId")}
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="">Müşteri seçiniz...</option>
                {(customersData?.customers || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
              {form.formState.errors.customerId && (
                <p className="text-xs text-brand-danger">
                  {form.formState.errors.customerId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="orderTitle">Sipariş Başlığı *</Label>
              <Input
                id="orderTitle"
                placeholder="Örn: E-Ticaret Kargo Kutusu (5.000 Adet)"
                {...form.register("title")}
              />
              {form.formState.errors.title && (
                <p className="text-xs text-brand-danger">{form.formState.errors.title.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="orderCategory">Kategori</Label>
                <select
                  id="orderCategory"
                  {...form.register("category")}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="orderDueDate">Termin Tarihi *</Label>
                <Input id="orderDueDate" type="date" {...form.register("dueDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="orderQty">Üretim Adedi *</Label>
                <Input
                  id="orderQty"
                  type="number"
                  inputMode="numeric"
                  {...form.register("quantity")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="orderTotal">Toplam Tutar (TL) *</Label>
                <Input
                  id="orderTotal"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  {...form.register("totalAmount")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="orderNotes">Üretim Notları</Label>
              <Textarea id="orderNotes" rows={2} {...form.register("notes")} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Siparişi Kaydet
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Order Confirmation */}
      <AlertDialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Siparişi iptal etmek istiyor musunuz?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{cancelTarget?.orderNumber}</strong> numaralı sipariş iptal edildi olarak
              işaretlenecektir.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Vazgeç</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                cancelTarget &&
                statusMutation.mutate({ id: cancelTarget.id, status: "CANCELLED" })
              }
            >
              Siparişi İptal Et
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Order Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sipariş kaydını silmek istiyor musunuz?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.orderNumber}</strong> kaydı kalıcı olarak kaldırılacaktır.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>İptal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              Evet, Sil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

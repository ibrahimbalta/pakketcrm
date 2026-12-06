"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import {
  ArrowRightCircle,
  Download,
  Eye,
  FileText,
  Loader2,
  MoreHorizontal,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import {
  quoteSchema,
  type QuoteFormInput,
  type QuoteFormValues,
} from "@/lib/validations";
import { formatCurrency, formatDimensions } from "@/lib/utils";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Breadcrumb,
  EmptyState,
  ErrorState,
  QuoteStatusBadge,
  TableSkeleton,
} from "@/components/ui/state-views";
import { DataTable } from "@/components/data-table/data-table";
import { PdfPreviewModal } from "@/components/files/pdf-preview-modal";

interface QuoteRecord {
  id: string;
  quoteNumber: string;
  title: string;
  status: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  validUntil: string;
  createdAt: string;
  customer: { id: string; companyName: string; contactName: string; email: string };
  items: Array<{
    id: string;
    productName: string;
    category: string;
    widthMm: number;
    lengthMm: number;
    heightMm: number;
    dimensionUnit: string;
    material: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

const CATEGORIES = [
  "Oluklu Koli",
  "Karton Kutu",
  "Esnek Ambalaj",
  "Etiket & Baskı",
  "E-Ticaret Paketi",
];

function defaultValidDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 21);
  return d.toISOString().slice(0, 10);
}

export function QuotesView() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(searchParams.get("new") === "1");
  const [deleteTarget, setDeleteTarget] = useState<QuoteRecord | null>(null);
  const [pdfPreview, setPdfPreview] = useState<{ url: string; title: string } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ quotes: QuoteRecord[] }>({
    queryKey: ["quotes", statusFilter],
    queryFn: async () => {
      const qs = statusFilter !== "ALL" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/quotes${qs}`);
      if (!res.ok) throw new Error("Teklifler alınamadı");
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

  const form = useForm<QuoteFormInput, unknown, QuoteFormValues>({
    resolver: zodResolver(quoteSchema),
    defaultValues: {
      customerId: "",
      title: "",
      status: "DRAFT",
      toolingFee: 5500,
      isRepeatOrder: false,
      includeTieredPricing: true,
      taxRate: 20,
      validUntil: defaultValidDate(),
      deliveryTerms: "10-14 iş günü, fabrika teslim",
      paymentTerms: "%50 sipariş onayında, %50 teslimatta",
      notes: "",
      items: [
        {
          productName: "Dopel Oluklu Sevkiyat Kolisi",
          category: "Oluklu Koli",
          widthMm: 400,
          lengthMm: 300,
          heightMm: 250,
          dimensionUnit: "mm",
          material: "B+C Dalga Kraft 135gr",
          printColors: "2 Renk Flekso",
          quantity: 1000,
          unitPrice: 18.5,
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch("items");
  const watchedTax = Number(form.watch("taxRate") || 20);
  const watchedRepeat = Boolean(form.watch("isRepeatOrder"));
  const watchedTooling = watchedRepeat ? 0 : Number(form.watch("toolingFee") || 0);
  const itemsSubtotal = (watchedItems || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0
  );
  const liveSubtotal = itemsSubtotal + watchedTooling;
  const liveTax = liveSubtotal * (watchedTax / 100);
  const liveTotal = liveSubtotal + liveTax;

  const createMutation = useMutation({
    mutationFn: async (values: QuoteFormValues) => {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Teklif oluşturulamadı");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Teklif başarıyla oluşturuldu");
      setDialogOpen(false);
      form.reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const patchMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { status?: string; convertToOrder?: boolean };
    }) => {
      const res = await fetch(`/api/quotes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Teklif güncellenemedi");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(
        vars.payload.convertToOrder
          ? "Teklif onaylandı ve siparişe dönüştürüldü"
          : "Teklif durumu güncellendi"
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/quotes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Teklif silinemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Teklif silindi");
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns = useMemo<ColumnDef<QuoteRecord>[]>(
    () => [
      {
        accessorKey: "quoteNumber",
        header: "Teklif No",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold text-primary tabular-nums">
              {row.original.quoteNumber}
            </div>
            <div className="text-xs text-muted-foreground">
              {format(new Date(row.original.createdAt), "dd MMM yyyy", { locale: tr })}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "title",
        header: "Teklif & Müşteri",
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
        id: "specs",
        header: "Ambalaj Ölçüsü",
        enableSorting: false,
        cell: ({ row }) => {
          const first = row.original.items[0];
          if (!first) return <span className="text-xs text-muted-foreground">-</span>;
          return (
            <div className="text-xs">
              <div className="tabular-nums font-medium text-foreground">
                {formatDimensions(
                  first.widthMm,
                  first.lengthMm,
                  first.heightMm,
                  first.dimensionUnit
                )}
              </div>
              <div className="text-muted-foreground">
                {row.original.items.length} kalem • {first.category}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "totalAmount",
        header: "Toplam (KDV Dahil)",
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-foreground">
            {formatCurrency(row.original.totalAmount)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Durum",
        cell: ({ row }) => <QuoteStatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => {
          const q = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() =>
                  setPdfPreview({
                    url: `/api/quotes/${q.id}/pdf`,
                    title: `${q.quoteNumber} — ${q.customer.companyName}`,
                  })
                }
              >
                <Eye className="h-3.5 w-3.5" />
                PDF
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Teklif işlemleri">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <a href={`/api/quotes/${q.id}/pdf`} download={`${q.quoteNumber}.pdf`}>
                      <Download className="h-3.5 w-3.5" />
                      PDF İndir
                    </a>
                  </DropdownMenuItem>
                  {q.status === "DRAFT" && (
                    <DropdownMenuItem
                      onClick={() => patchMutation.mutate({ id: q.id, payload: { status: "SENT" } })}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Gönderildi İşaretle
                    </DropdownMenuItem>
                  )}
                  {q.status !== "ACCEPTED" && (
                    <DropdownMenuItem
                      onClick={() =>
                        patchMutation.mutate({ id: q.id, payload: { convertToOrder: true } })
                      }
                    >
                      <ArrowRightCircle className="h-3.5 w-3.5 text-brand-success" />
                      Siparişe Dönüştür
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setDeleteTarget(q)}
                    className="text-brand-danger focus:text-brand-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Sil
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [patchMutation]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM", href: "/" }, { label: "Teklifler" }]} />
          <h1 className="text-2xl font-bold tracking-tight">Teklifler & PDF Çıktıları</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Ambalaj ölçüleri (mm/cm), malzeme detayları ve kurumsal PDF çıktıları ile teklif yönetin.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} size="sm">
          <Plus className="h-4 w-4" />
          Yeni Teklif
        </Button>
      </div>

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="ALL">Tümü</TabsTrigger>
          <TabsTrigger value="DRAFT">Taslak</TabsTrigger>
          <TabsTrigger value="SENT">Gönderildi</TabsTrigger>
          <TabsTrigger value="ACCEPTED">Onaylandı</TabsTrigger>
          <TabsTrigger value="REJECTED">Reddedildi</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={data?.quotes || []}
          searchPlaceholder="Teklif no, başlık veya müşteri ara..."
          emptyState={
            <EmptyState
              icon={FileText}
              title="Henüz teklif bulunmuyor"
              description="Yeni bir ambalaj teklifi oluşturarak müşterinize profesyonel PDF çıktısı gönderebilirsiniz."
              actionLabel="İlk Teklifi Oluştur"
              onAction={() => setDialogOpen(true)}
            />
          }
          renderMobileCard={(q) => (
            <Card className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-primary tabular-nums">
                    {q.quoteNumber}
                  </div>
                  <div className="font-semibold text-foreground">{q.title}</div>
                  <div className="text-xs text-muted-foreground">{q.customer.companyName}</div>
                </div>
                <QuoteStatusBadge status={q.status} />
              </div>
              {q.items[0] && (
                <div className="text-xs text-muted-foreground tabular-nums">
                  Ölçü:{" "}
                  {formatDimensions(
                    q.items[0].widthMm,
                    q.items[0].lengthMm,
                    q.items[0].heightMm,
                    q.items[0].dimensionUnit
                  )}{" "}
                  • {q.items.length} kalem
                </div>
              )}
              <div className="flex items-center justify-between border-t border-border pt-2.5">
                <div className="font-bold tabular-nums text-foreground">
                  {formatCurrency(q.totalAmount)}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPdfPreview({
                        url: `/api/quotes/${q.id}/pdf`,
                        title: `${q.quoteNumber} — ${q.customer.companyName}`,
                      })
                    }
                  >
                    <Eye className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                  {q.status !== "ACCEPTED" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        patchMutation.mutate({ id: q.id, payload: { convertToOrder: true } })
                      }
                    >
                      Siparişe Çevir
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}
        />
      )}

      {/* Create Quote Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Yeni Ambalaj Teklifi Oluştur</DialogTitle>
            <DialogDescription>
              Ölçüleri mm veya cm cinsinden girin; KDV ve toplam otomatik hesaplanır.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
            className="space-y-5"
          >
            {/* Section 1 */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="quoteCustomer">Müşteri *</Label>
                <select
                  id="quoteCustomer"
                  {...form.register("customerId")}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground"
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
                <Label htmlFor="quoteValidUntil">Geçerlilik Tarihi *</Label>
                <Input id="quoteValidUntil" type="date" {...form.register("validUntil")} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="quoteTitle">Teklif Başlığı *</Label>
                <Input
                  id="quoteTitle"
                  placeholder="Örn: E-Ticaret Kargo Kolisi & Doypack Üretimi"
                  {...form.register("title")}
                />
                {form.formState.errors.title && (
                  <p className="text-xs text-brand-danger">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>
            </div>

            {/* Section 2: Packaging Items */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Ambalaj Kalemleri & Teknik Ölçüler
                </h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      productName: "",
                      category: "Karton Kutu",
                      widthMm: 200,
                      lengthMm: 150,
                      heightMm: 80,
                      dimensionUnit: "mm",
                      material: "350gr Amerikan Bristol",
                      printColors: "CMYK + Mat Selefon",
                      quantity: 1000,
                      unitPrice: 12.5,
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Kalem Ekle
                </Button>
              </div>

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="rounded-lg border border-border bg-muted/25 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary">
                      Kalem #{index + 1}
                    </span>
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs text-brand-danger"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Kaldır
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs">Ürün Adı *</Label>
                      <Input {...form.register(`items.${index}.productName`)} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Kategori</Label>
                      <select
                        {...form.register(`items.${index}.category`)}
                        className="flex h-10 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Dimensions with explicit unit */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="space-y-1">
                      <Label className="text-xs">
                        En ({form.watch(`items.${index}.dimensionUnit`)})
                      </Label>
                      <Input
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        {...form.register(`items.${index}.widthMm`)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">
                        Boy ({form.watch(`items.${index}.dimensionUnit`)})
                      </Label>
                      <Input
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        {...form.register(`items.${index}.lengthMm`)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">
                        Yükseklik ({form.watch(`items.${index}.dimensionUnit`)})
                      </Label>
                      <Input
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        {...form.register(`items.${index}.heightMm`)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Ölçü Birimi</Label>
                      <select
                        {...form.register(`items.${index}.dimensionUnit`)}
                        className="flex h-10 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                      >
                        <option value="mm">mm (Milimetre)</option>
                        <option value="cm">cm (Santimetre)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs">Malzeme & Baskı</Label>
                      <Input {...form.register(`items.${index}.material`)} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Adet</Label>
                      <Input
                        type="number"
                        inputMode="numeric"
                        {...form.register(`items.${index}.quantity`)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Birim Fiyat (TL)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        {...form.register(`items.${index}.unitPrice`)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Packaging Tooling & Tiered Options */}
            <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3 items-end">
              <div className="space-y-1">
                <Label htmlFor="toolingFee" className="text-xs">
                  Bıçak / Klişe Bedeli (TL)
                </Label>
                <Input
                  id="toolingFee"
                  type="number"
                  step="50"
                  disabled={watchedRepeat}
                  {...form.register("toolingFee")}
                />
              </div>
              <label className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-input"
                  {...form.register("isRepeatOrder")}
                />
                <span>Tekrar Sipariş (Bıçak Muaf)</span>
              </label>
              <label className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-input"
                  {...form.register("includeTieredPricing")}
                />
                <span>PDF&apos;e 3 Kademeli Tiraj Ekle</span>
              </label>
            </div>

            {/* Terms + Live Totals */}
            <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <Label className="text-xs">Teslimat Koşulları</Label>
                  <Input {...form.register("deliveryTerms")} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Ödeme Koşulları</Label>
                  <Input {...form.register("paymentTerms")} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Notlar</Label>
                  <Textarea rows={2} {...form.register("notes")} />
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-2 self-end">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Ara Toplam</span>
                  <span className="tabular-nums font-medium text-foreground">
                    {formatCurrency(liveSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>KDV (%{watchedTax})</span>
                  <span className="tabular-nums font-medium text-foreground">
                    {formatCurrency(liveTax)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-primary">
                  <span>Genel Toplam</span>
                  <span className="tabular-nums">{formatCurrency(liveTotal)}</span>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Teklifi Oluştur
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* PDF.js In-App Preview Modal */}
      {pdfPreview && (
        <PdfPreviewModal
          open={!!pdfPreview}
          onClose={() => setPdfPreview(null)}
          url={pdfPreview.url}
          title={pdfPreview.title}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Teklifi silmek istediğinize emin misiniz?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.quoteNumber}</strong> numaralı teklif kalıcı olarak silinecektir.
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

"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  Building2,
  Download,
  Loader2,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  customerSchema,
  type CustomerFormInput,
  type CustomerFormValues,
} from "@/lib/validations";
import { formatPhoneMask, formatTaxNumberMask } from "@/lib/utils";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Breadcrumb,
  CustomerStatusBadge,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from "@/components/ui/state-views";
import { DataTable } from "@/components/data-table/data-table";

interface CustomerRecord {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  taxNumber: string | null;
  taxOffice: string | null;
  city: string | null;
  address: string | null;
  sector: string;
  status: "ACTIVE" | "LEAD" | "INACTIVE";
  notes: string | null;
  createdAt: string;
  _count: { quotes: number; orders: number; attachments: number };
}

const SECTORS = [
  "Gıda & İçecek",
  "E-Ticaret & Perakende",
  "Kozmetik & Kişisel Bakım",
  "Sağlık & Medikal",
  "Elektronik",
  "Tekstil & Moda",
  "Ev & Yaşam",
  "Evcil Hayvan Ürünleri",
  "Otomotiv",
];

export function CustomersView() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [dialogOpen, setDialogOpen] = useState(searchParams.get("new") === "1");
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRecord | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ customers: CustomerRecord[] }>({
    queryKey: ["customers", statusFilter],
    queryFn: async () => {
      const qs = statusFilter !== "ALL" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/customers${qs}`);
      if (!res.ok) throw new Error("Müşteriler alınamadı");
      return res.json();
    },
  });

  const form = useForm<CustomerFormInput, unknown, CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      taxNumber: "",
      taxOffice: "",
      city: "İstanbul",
      address: "",
      sector: "Gıda & İçecek",
      status: "ACTIVE",
      notes: "",
    },
  });

  const openCreate = () => {
    setEditingCustomer(null);
    form.reset({
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      taxNumber: "",
      taxOffice: "",
      city: "İstanbul",
      address: "",
      sector: "Gıda & İçecek",
      status: "ACTIVE",
      notes: "",
    });
    setDialogOpen(true);
  };

  const openEdit = useCallback(
    (c: CustomerRecord) => {
      setEditingCustomer(c);
      form.reset({
        companyName: c.companyName,
        contactName: c.contactName,
        email: c.email,
        phone: c.phone,
        taxNumber: c.taxNumber || "",
        taxOffice: c.taxOffice || "",
        city: c.city || "",
        address: c.address || "",
        sector: c.sector,
        status: c.status,
        notes: c.notes || "",
      });
      setDialogOpen(true);
    },
    [form]
  );

  const saveMutation = useMutation({
    mutationFn: async (values: CustomerFormValues) => {
      const url = editingCustomer
        ? `/api/customers/${editingCustomer.id}`
        : "/api/customers";
      const method = editingCustomer ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Kayıt işlemi başarısız");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(editingCustomer ? "Müşteri güncellendi" : "Yeni müşteri eklendi");
      setDialogOpen(false);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/customers/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Müşteri silinemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Müşteri kaydı silindi");
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns = useMemo<ColumnDef<CustomerRecord>[]>(
    () => [
      {
        accessorKey: "companyName",
        header: "Firma & Yetkili",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.companyName}</div>
            <div className="text-xs text-muted-foreground">{row.original.contactName}</div>
          </div>
        ),
      },
      {
        accessorKey: "sector",
        header: "Sektör",
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.sector}</span>,
      },
      {
        accessorKey: "phone",
        header: "İletişim",
        cell: ({ row }) => (
          <div className="text-xs space-y-0.5">
            <div className="tabular-nums text-foreground">{row.original.phone}</div>
            <div className="text-muted-foreground">{row.original.email}</div>
          </div>
        ),
      },
      {
        accessorKey: "city",
        header: "Şehir",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.city || "-"}</span>
        ),
      },
      {
        id: "activity",
        header: "Teklif / Sipariş",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-xs tabular-nums text-muted-foreground">
            {row.original._count.quotes} teklif • {row.original._count.orders} sipariş
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Durum",
        cell: ({ row }) => <CustomerStatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Satır işlemleri">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => openEdit(row.original)}>
                <Pencil className="h-3.5 w-3.5" />
                Düzenle
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setDeleteTarget(row.original)}
                className="text-brand-danger focus:text-brand-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Sil
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [openEdit]
  );

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/customers/import", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "İçe aktarma başarısız");
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`${json.imported} müşteri aktarıldı (${json.skipped} atlandı)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "CSV yüklenemedi");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM", href: "/dashboard" }, { label: "Müşteriler" }]} />
          <h1 className="text-2xl font-bold tracking-tight">Müşteri Yönetimi</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Ambalaj müşterilerinizi, vergi bilgilerini ve satış fırsatlarını tek yerden yönetin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/api/customers/export" download="pakketcrm-musteriler.csv">
              <Download className="h-4 w-4" />
              Excel İndir
            </a>
          </Button>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium shadow-subtle hover:bg-accent">
            <Upload className="h-3.5 w-3.5" />
            <span>Excel/CSV Yükle</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvImport}
            />
          </label>
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Yeni Müşteri
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="ALL">Tümü</TabsTrigger>
          <TabsTrigger value="ACTIVE">Aktif</TabsTrigger>
          <TabsTrigger value="LEAD">Aday</TabsTrigger>
          <TabsTrigger value="INACTIVE">Pasif</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={data?.customers || []}
          searchPlaceholder="Firma, yetkili, şehir veya sektör ara..."
          emptyState={
            <EmptyState
              icon={Users}
              title="Henüz müşteri kaydı bulunmuyor"
              description="İlk ambalaj müşterinizi ekleyerek teklif ve sipariş süreçlerinizi başlatabilirsiniz."
              actionLabel="Yeni Müşteri Ekle"
              onAction={openCreate}
            />
          }
          renderMobileCard={(c) => (
            <Card className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-foreground">{c.companyName}</div>
                  <div className="text-xs text-muted-foreground">{c.contactName} • {c.sector}</div>
                </div>
                <CustomerStatusBadge status={c.status} />
              </div>
              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5 tabular-nums">
                  <Phone className="h-3.5 w-3.5" /> {c.phone}
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> {c.email}
                </div>
                {c.city && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {c.city}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2.5">
                <span className="text-xs text-muted-foreground tabular-nums">
                  {c._count.quotes} teklif • {c._count.orders} sipariş
                </span>
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => openEdit(c)}>
                    Düzenle
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-brand-danger"
                    aria-label="Müşteriyi sil"
                    onClick={() => setDeleteTarget(c)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          )}
        />
      )}

      {/* Create / Edit Customer Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-secondary" />
              {editingCustomer ? "Müşteri Bilgilerini Güncelle" : "Yeni Müşteri Kartı"}
            </DialogTitle>
            <DialogDescription>
              Telefon ve vergi numarası alanları otomatik formatlanır.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit((vals) => saveMutation.mutate(vals))}
            className="space-y-5"
          >
            {/* Section 1: Firma ve İletişim */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Firma & İletişim Bilgileri
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="companyName">Firma Adı *</Label>
                  <Input
                    id="companyName"
                    placeholder="Örn: Bozkurt Organik Gıda A.Ş."
                    {...form.register("companyName")}
                  />
                  {form.formState.errors.companyName && (
                    <p className="text-xs text-brand-danger">
                      {form.formState.errors.companyName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contactName">Yetkili Adı *</Label>
                  <Input
                    id="contactName"
                    placeholder="Örn: Mehmet Bozkurt"
                    {...form.register("contactName")}
                  />
                  {form.formState.errors.contactName && (
                    <p className="text-xs text-brand-danger">
                      {form.formState.errors.contactName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">E-Posta *</Label>
                  <Input
                    id="email"
                    type="email"
                    inputMode="email"
                    placeholder="ornek@firma.com.tr"
                    {...form.register("email")}
                  />
                  {form.formState.errors.email && (
                    <p className="text-xs text-brand-danger">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Telefon *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="+90 (532) 000 00 00"
                    value={form.watch("phone")}
                    onChange={(e) =>
                      form.setValue("phone", formatPhoneMask(e.target.value), {
                        shouldValidate: true,
                      })
                    }
                  />
                  {form.formState.errors.phone && (
                    <p className="text-xs text-brand-danger">
                      {form.formState.errors.phone.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 2: Ticari & Vergi */}
            <div className="space-y-3 border-t border-border pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                2. Ticari & Vergi Bilgileri
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="taxNumber">Vergi Numarası</Label>
                  <Input
                    id="taxNumber"
                    inputMode="numeric"
                    placeholder="10 haneli VN"
                    value={form.watch("taxNumber") || ""}
                    onChange={(e) =>
                      form.setValue("taxNumber", formatTaxNumberMask(e.target.value), {
                        shouldValidate: true,
                      })
                    }
                  />
                  {form.formState.errors.taxNumber && (
                    <p className="text-xs text-brand-danger">
                      {form.formState.errors.taxNumber.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="taxOffice">Vergi Dairesi</Label>
                  <Input id="taxOffice" placeholder="Örn: İkitelli" {...form.register("taxOffice")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="city">Şehir</Label>
                  <Input id="city" placeholder="İstanbul" {...form.register("city")} />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sector">Sektör *</Label>
                  <select
                    id="sector"
                    {...form.register("sector")}
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {SECTORS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="status">Durum</Label>
                  <select
                    id="status"
                    {...form.register("status")}
                    className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="LEAD">Aday</option>
                    <option value="INACTIVE">Pasif</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address">Sevkiyat / Fatura Adresi</Label>
                <Input id="address" placeholder="Açık adres" {...form.register("address")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes">Özel Ambalaj Notları</Label>
                <Textarea
                  id="notes"
                  placeholder="Tercih edilen oluk tipi, baskı hassasiyeti vb."
                  {...form.register("notes")}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingCustomer ? "Değişiklikleri Kaydet" : "Müşteriyi Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Müşteri kaydını silmek istiyor musunuz?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.companyName}</strong> kaydı ve ilişkili veriler kalıcı olarak
              kaldırılacaktır. Bu işlem geri alınamaz.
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

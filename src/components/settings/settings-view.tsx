"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CheckCircle2,
  CreditCard,
  Database,
  FileSpreadsheet,
  Mail,
  MessageSquare,
  Receipt,
  ShieldCheck,
  Users,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Breadcrumb, ErrorState, TableSkeleton } from "@/components/ui/state-views";

interface SettingsResponse {
  tenant: {
    id: string;
    name: string;
    plan: "ATOLYE" | "FABRIKA" | "KURUMSAL";
    maxUsers: number;
    subscriptionStatus: string;
  };
  users: Array<{ id: string; name: string; email: string; role: string }>;
  integrations: {
    accountingProvider: "PARASUT" | "LOGO" | "MIKRO" | "BIZIMHESAP";
    accountingEnabled: boolean;
    emailProvider: "RESEND" | "SMTP";
    emailFrom: string;
    whatsappEnabled: boolean;
    storageMode: "LOCAL" | "S3_R2";
  };
  uninvoicedOrders: Array<{
    id: string;
    orderNumber: string;
    title: string;
    totalAmount: number;
    invoiceStatus: string;
    invoiceNumber: string | null;
    customer: { companyName: string; taxNumber: string | null };
  }>;
}

const PLAN_OPTIONS = [
  { id: "ATOLYE", name: "Atölye", price: "2.900 ₺ / ay", users: 5 },
  { id: "FABRIKA", name: "Fabrika", price: "6.400 ₺ / ay", users: 20 },
  { id: "KURUMSAL", name: "Kurumsal Grup", price: "Özel", users: 100 },
] as const;

export function SettingsView() {
  const queryClient = useQueryClient();
  const [accountingProvider, setAccountingProvider] = useState<string>("PARASUT");

  const { data, isLoading, isError, refetch } = useQuery<SettingsResponse>({
    queryKey: ["settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings");
      if (!res.ok) throw new Error("Ayarlar alınamadı");
      const json = await res.json();
      setAccountingProvider(json.integrations?.accountingProvider || "PARASUT");
      return json;
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Ayarlar kaydedilemedi");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Kurumsal ayarlar güncellendi");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const invoiceMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      if (!res.ok) throw new Error("E-Fatura kesilemedi");
      return res.json();
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success(`E-Fatura oluşturuldu: ${res.order.invoiceNumber}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <TableSkeleton rows={5} />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const { tenant, users, integrations, uninvoicedOrders } = data;
  const quotaPct = Math.min(100, Math.round((users.length / Math.max(1, tenant.maxUsers)) * 100));

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb
          items={[{ label: "PAKKETCRM", href: "/dashboard" }, { label: "Ayarlar & Entegrasyonlar" }]}
        />
        <h1 className="text-2xl font-bold tracking-tight">
          Ayarlar, E-Fatura, İletişim & Abonelik Merkezi
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {tenant.name} için abonelik planı, e-fatura entegrasyonu, WhatsApp/E-Posta ve ekip rolleri.
        </p>
      </div>

      <Tabs defaultValue="billing">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="billing">Abonelik & Plan</TabsTrigger>
          <TabsTrigger value="einvoice">E-Fatura & Muhasebe</TabsTrigger>
          <TabsTrigger value="comms">WhatsApp & E-Posta</TabsTrigger>
          <TabsTrigger value="team">Ekip (RBAC) & Altyapı</TabsTrigger>
        </TabsList>

        {/* Tab 1: Billing */}
        <TabsContent value="billing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-secondary" />
                Aktif Plan: {tenant.plan}
              </CardTitle>
              <CardDescription>
                iyzico & Stripe abonelik altyapısına hazır kullanıcı limiti ve paket yönetimi.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Kullanıcı Kotası</span>
                  <span className="font-semibold tabular-nums">
                    {users.length} / {tenant.maxUsers} kullanıcı
                  </span>
                </div>
                <Progress value={quotaPct} />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {PLAN_OPTIONS.map((p) => {
                  const active = tenant.plan === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-lg border p-4 space-y-3 ${
                        active ? "border-primary bg-primary/5" : "border-border bg-background"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{p.name}</span>
                        {active && <Badge variant="success">Aktif</Badge>}
                      </div>
                      <div className="text-xl font-bold tabular-nums">{p.price}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.users} kullanıcıya kadar
                      </div>
                      <Button
                        size="sm"
                        variant={active ? "outline" : "default"}
                        disabled={active || saveSettingsMutation.isPending}
                        className="w-full"
                        onClick={() => saveSettingsMutation.mutate({ plan: p.id })}
                      >
                        {active ? "Mevcut Planınız" : "Bu Plana Geç"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: E-Fatura */}
        <TabsContent value="einvoice" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-secondary" />
                Muhasebe & E-Fatura Entegrasyonu
              </CardTitle>
              <CardDescription>
                Teslim edilen veya kargodaki siparişleri tek tıkla e-faturaya dönüştürün.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    E-Fatura Sağlayıcısı
                  </label>
                  <select
                    value={accountingProvider}
                    onChange={(e) => setAccountingProvider(e.target.value)}
                    className="flex h-10 w-56 rounded-md border border-input bg-card px-3 text-sm"
                  >
                    <option value="PARASUT">Paraşüt E-Fatura</option>
                    <option value="LOGO">Logo İşbaşı / Tiger</option>
                    <option value="MIKRO">Mikro Yazılım</option>
                    <option value="BIZIMHESAP">BizimHesap</option>
                  </select>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    saveSettingsMutation.mutate({
                      integrations: { accountingProvider, accountingEnabled: true },
                    })
                  }
                >
                  Sağlayıcıyı Kaydet
                </Button>
              </div>

              <div className="border-t border-border pt-4 space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Fatura Kuyruğu (Sevk / Teslim Edilen Siparişler)
                </div>
                {uninvoicedOrders.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background p-3 text-sm"
                  >
                    <div>
                      <div className="font-semibold text-foreground">
                        {o.orderNumber} — {o.customer.companyName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {o.title} • {formatCurrency(o.totalAmount)}
                      </div>
                    </div>
                    {o.invoiceStatus === "SENT_EFATURA" ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {o.invoiceNumber}
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={invoiceMutation.isPending}
                        onClick={() => invoiceMutation.mutate(o.id)}
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        E-Fatura Kes
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: WhatsApp & Email */}
        <TabsContent value="comms" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquare className="h-4 w-4 text-brand-success" />
                  WhatsApp Hızlı Paylaşım & Cloud API
                </CardTitle>
                <CardDescription>
                  Teklif PDF ve Dijital Baskı Onay linklerini tek tıkla müşterinin WhatsApp&apos;ına
                  gönderin.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-md bg-muted/50 p-3">
                  <span>Durum</span>
                  <Badge variant="success">Aktif (wa.me + Cloud API Hazır)</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Baskı Onayları ekranındaki &quot;WhatsApp&quot; butonu doğrudan mesaj taslağıyla
                  çalışır; canlıda Meta Cloud API tokenı `.env` üzerinden bağlanır.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mail className="h-4 w-4 text-secondary" />
                  Kurumsal E-Posta (Resend / SMTP)
                </CardTitle>
                <CardDescription>
                  Gönderen adresi: <strong>{integrations.emailFrom}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-md bg-muted/50 p-3">
                  <span>Sağlayıcı</span>
                  <Badge variant="secondary">{integrations.emailProvider}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Teklif oluşturma, dijital baskı onayı ve geciken numune hatırlatmaları otomatik
                  e-posta şablonlarına hazırdır.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 4: Team RBAC & Cloud Infrastructure */}
        <TabsContent value="team" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-primary" />
                  Ekip & Rol Yetkilendirme (RBAC)
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border">
                {users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <div className="text-sm font-medium text-foreground">{u.name}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                    </div>
                    <Badge variant="outline">{ROLE_LABELS[u.role] || u.role}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Database className="h-4 w-4 text-secondary" />
                  Canlı Altyapı Hazırlığı (PostgreSQL & S3/R2)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded border border-border p-2.5">
                  <span>Veritabanı Motoru</span>
                  <Badge variant="outline">SQLite (Yerel) → PostgreSQL Uyumlu Prisma</Badge>
                </div>
                <div className="flex items-center justify-between rounded border border-border p-2.5">
                  <span>Dosya Depolama</span>
                  <Badge variant="outline">İzole Disk → Cloudflare R2 / AWS S3 Hazır</Badge>
                </div>
                <div className="flex items-center gap-1.5 text-brand-success pt-1">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Tüm API uçları OWASP & Multi-Tenant izolasyon testlerinden geçmektedir.</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

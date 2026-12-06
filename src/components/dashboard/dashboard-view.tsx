"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  FileCheck2,
  Package,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Breadcrumb,
  ErrorState,
  OrderStatusBadge,
  QuoteStatusBadge,
} from "@/components/ui/state-views";
import { formatCurrency, formatNumber } from "@/lib/utils";

const CHART_COLORS = ["#17365D", "#2878C8", "#16A36A", "#E99A25", "#68758A", "#D94B4B"];

interface DashboardData {
  kpis: {
    totalRevenue: number;
    activeOrdersCount: number;
    totalOrdersCount: number;
    conversionRate: number;
    acceptedQuotesCount: number;
    totalQuotesCount: number;
    activeCustomersCount: number;
    totalCustomersCount: number;
    netMarginPct?: number;
    avgWasteRate?: number;
    pendingProofsCount?: number;
    overdueSamplesCount?: number;
  };
  reorderAlerts?: Array<{
    id: string;
    companyName: string;
    contactName: string;
    daysSince: number;
    reorderCycleDays: number;
    daysUntilDue: number;
  }>;
  riskAccounts?: Array<{
    id: string;
    companyName: string;
    overdueBalance: number;
    creditLimit: number;
  }>;
  monthlySales: Array<{ month: string; satis: number; siparis: number }>;
  quoteConversion: Array<{ month: string; gonderilen: number; onaylanan: number; oran: number }>;
  orderStatuses: Array<{ status: string; label: string; count: number; amount: number }>;
  customerAcquisition: Array<{ month: string; yeni: number; toplam: number }>;
  categoryDistribution: Array<{ category: string; revenue: number; orders: number }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    title: string;
    status: string;
    totalAmount: number;
    dueDate: string;
    customer: { companyName: string };
  }>;
  recentQuotes: Array<{
    id: string;
    quoteNumber: string;
    title: string;
    status: string;
    totalAmount: number;
    validUntil: string;
    customer: { companyName: string };
  }>;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-3 h-8 w-36" />
            <Skeleton className="mt-2 h-3 w-24" />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-64 w-full" />
        </Card>
        <Card className="p-5">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-4 h-64 w-full" />
        </Card>
      </div>
    </div>
  );
}

export function DashboardView() {
  const { data, isLoading, isError, refetch } = useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Dashboard verileri alınamadı");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM" }, { label: "Dashboard" }]} />
          <h1 className="text-2xl font-bold tracking-tight">Genel Bakış</h1>
        </div>
        <DashboardSkeleton />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Genel Bakış</h1>
        <ErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  const kpiCards = [
    {
      label: "Toplam Satış Hacmi",
      value: formatCurrency(data.kpis.totalRevenue),
      sub: `${formatNumber(data.kpis.totalOrdersCount)} geçerli sipariş`,
      icon: TrendingUp,
      accent: "text-primary bg-primary/10",
    },
    {
      label: "Aktif Siparişler",
      value: formatNumber(data.kpis.activeOrdersCount),
      sub: "Üretim & sevkiyat sürecinde",
      icon: Package,
      accent: "text-secondary bg-secondary/10",
    },
    {
      label: "Teklif Dönüşüm Oranı",
      value: `%${data.kpis.conversionRate}`,
      sub: `${data.kpis.acceptedQuotesCount} / ${data.kpis.totalQuotesCount} teklif onaylandı`,
      icon: FileCheck2,
      accent: "text-brand-success bg-brand-success/10",
    },
    {
      label: "Aktif Müşteriler",
      value: formatNumber(data.kpis.activeCustomersCount),
      sub: `Toplam ${formatNumber(data.kpis.totalCustomersCount)} kayıtlı firma`,
      icon: Users,
      accent: "text-brand-warning bg-brand-warning/15",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM" }, { label: "Dashboard" }]} />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Yönetici Özeti & Raporlar
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Satış performansı, teklif dönüşümü ve ambalaj üretim metrikleri.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/quotes?new=1">Yeni Teklif</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/orders?new=1">Yeni Sipariş</Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi, index) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: index * 0.04 }}
            >
              <Card className="h-full">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      {kpi.label}
                    </span>
                    <div className={`flex h-8 w-8 items-center justify-center rounded-md ${kpi.accent}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                    {kpi.value}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Packaging Operations Intelligence: Profitability, Re-Order Alerts & Overdue Risks */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="border-l-4 border-l-brand-success">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Kârlılık & Üretim Kalitesi</CardTitle>
            <CardDescription>Tahmini net kâr marjı, fire ve bekleyen onaylar</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-md bg-muted/50 p-2.5">
              <div className="text-[11px] text-muted-foreground">Net Kâr Marjı</div>
              <div className="text-lg font-bold tabular-nums text-brand-success">
                %{data.kpis.netMarginPct ?? 0}
              </div>
            </div>
            <div className="rounded-md bg-muted/50 p-2.5">
              <div className="text-[11px] text-muted-foreground">Ort. Üretim Firesi</div>
              <div className="text-lg font-bold tabular-nums text-foreground">
                %{data.kpis.avgWasteRate ?? 0}
              </div>
            </div>
            <Link
              href="/approvals"
              className="rounded-md border border-border p-2.5 hover:bg-accent transition-colors"
            >
              <div className="text-[11px] text-muted-foreground">Bekleyen Baskı Onayı</div>
              <div className="text-sm font-semibold tabular-nums text-primary">
                {data.kpis.pendingProofsCount ?? 0} iş
              </div>
            </Link>
            <Link
              href="/approvals"
              className="rounded-md border border-border p-2.5 hover:bg-accent transition-colors"
            >
              <div className="text-[11px] text-muted-foreground">Geciken Numune Takibi</div>
              <div className="text-sm font-semibold tabular-nums text-brand-warning">
                {data.kpis.overdueSamplesCount ?? 0} numune
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-secondary">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-sm flex items-center gap-1.5">
                <RefreshCw className="h-4 w-4 text-secondary" />
                Tekrar Sipariş Hatırlatıcısı
              </CardTitle>
              <CardDescription>Sipariş periyodu yaklaşan aktif müşteriler</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data.reorderAlerts || []).length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Yaklaşan tekrar sipariş uyarısı yok.
              </p>
            ) : (
              (data.reorderAlerts || []).slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">{alert.companyName}</div>
                    <div className="text-[11px] text-muted-foreground">
                      Son sipariş: {alert.daysSince} gün önce (Periyot: {alert.reorderCycleDays} gün)
                    </div>
                  </div>
                  <Button asChild size="sm" variant="outline" className="h-7 text-[11px] shrink-0">
                    <Link href="/quotes?new=1">Teklif Aç</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-brand-danger">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-brand-danger" />
              Vadesi Geçmiş Riskli Hesaplar
            </CardTitle>
            <CardDescription>Yeni sipariş öncesi tahsilat kontrolü gereken firmalar</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data.riskAccounts || []).length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Vadesi geçmiş müşteri bakiyesi bulunmuyor.
              </p>
            ) : (
              (data.riskAccounts || []).slice(0, 3).map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-brand-danger/20 bg-brand-danger/5 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-foreground truncate">{acc.companyName}</span>
                  <span className="font-bold tabular-nums text-brand-danger shrink-0">
                    {formatCurrency(acc.overdueBalance)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 1: Monthly Sales + Quote Conversion */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Aylık Satış Grafiği</CardTitle>
            <CardDescription>Son 6 aylık onaylı sipariş cirosu (TL)</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlySales} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2878C8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2878C8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="hsl(var(--muted-foreground))"
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), "Satış"]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="satis"
                  stroke="#17365D"
                  strokeWidth={2.2}
                  fill="url(#salesFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Teklif Dönüşüm Oranı</CardTitle>
            <CardDescription>Gönderilen vs. onaylanan teklifler ve dönüşüm (%)</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data.quoteConversion}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(v) => `%${v}`}
                  tick={{ fontSize: 11 }}
                  stroke="hsl(var(--muted-foreground))"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="gonderilen" name="Gönderilen" fill="#2878C8" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="left" dataKey="onaylanan" name="Onaylanan" fill="#16A36A" radius={[4, 4, 0, 0]} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="oran"
                  name="Dönüşüm %"
                  stroke="#17365D"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Order Statuses + Customer Acquisition + Category Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Sipariş Durumları</CardTitle>
            <CardDescription>Aktif ve tamamlanan sipariş dağılımı</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.orderStatuses}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {data.orderStatuses.map((entry, idx) => (
                    <Cell key={entry.status} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [`${value} sipariş`, name]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Müşteri Kazanım Grafiği</CardTitle>
            <CardDescription>Aylık yeni ve toplam firma büyümesi</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.customerAcquisition}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="toplam"
                  name="Toplam Müşteri"
                  stroke="#17365D"
                  fill="#17365D"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="yeni"
                  name="Yeni Müşteri"
                  stroke="#16A36A"
                  fill="#16A36A"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ürün Kategorisi Dağılımı</CardTitle>
            <CardDescription>Ambalaj kategorisine göre ciro (TL)</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.categoryDistribution}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11 }}
                  stroke="hsl(var(--muted-foreground))"
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={108}
                  tick={{ fontSize: 11 }}
                  stroke="hsl(var(--muted-foreground))"
                />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), "Ciro"]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="revenue" fill="#2878C8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders & Quotes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Son Siparişler</CardTitle>
              <CardDescription>Güncel üretim ve sevkiyat akışı</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/orders" className="gap-1">
                Tümü <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {data.recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-secondary tabular-nums">
                      {order.orderNumber}
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <p className="truncate text-sm font-medium text-foreground mt-0.5">
                    {order.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {order.customer.companyName} • Termin:{" "}
                    {format(new Date(order.dueDate), "dd MMM yyyy", { locale: tr })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold tabular-nums text-foreground">
                    {formatCurrency(order.totalAmount)}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Son Teklifler</CardTitle>
              <CardDescription>Müşterilere sunulan son ambalaj teklifleri</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/quotes" className="gap-1">
                Tümü <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {data.recentQuotes.map((quote) => (
              <div
                key={quote.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-primary tabular-nums">
                      {quote.quoteNumber}
                    </span>
                    <QuoteStatusBadge status={quote.status} />
                  </div>
                  <p className="truncate text-sm font-medium text-foreground mt-0.5">
                    {quote.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {quote.customer.companyName} • Geçerlilik:{" "}
                    {format(new Date(quote.validUntil), "dd MMM yyyy", { locale: tr })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold tabular-nums text-foreground">
                    {formatCurrency(quote.totalAmount)}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

"use client";

import React, { use } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import {
  Building2,
  ExternalLink,
  FileCheck2,
  Package,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ErrorState,
  OrderStatusBadge,
  QuoteStatusBadge,
  TableSkeleton,
} from "@/components/ui/state-views";

interface PortalCustomer {
  id: string;
  companyName: string;
  contactName: string;
  tenant: { name: string; phone: string; email: string };
  orders: Array<{
    id: string;
    orderNumber: string;
    title: string;
    status: string;
    productionStage: string;
    quantity: number;
    shippedQuantity: number;
    totalAmount: number;
    dueDate: string;
  }>;
  quotes: Array<{
    id: string;
    quoteNumber: string;
    title: string;
    status: string;
    totalAmount: number;
    validUntil: string;
  }>;
  artworkProofs: Array<{
    id: string;
    title: string;
    version: string;
    status: string;
    approvalToken: string;
  }>;
}

export default function CustomerPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery<{ customer: PortalCustomer }>({
    queryKey: ["portal", token],
    queryFn: async () => {
      const res = await fetch(`/api/public/portal/${token}`);
      if (!res.ok) throw new Error("Portal bulunamadı");
      return res.json();
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (sourceOrderId: string) => {
      const res = await fetch(`/api/public/portal/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceOrderId }),
      });
      if (!res.ok) throw new Error("Tekrar sipariş oluşturulamadı");
      return res.json();
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["portal", token] });
      toast.success(`Tekrar siparişiniz alındı: ${res.order.orderNumber}`, {
        description: "Mevcut bıçak/klişeniz ile üretim sırasına eklendi.",
      });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <TableSkeleton rows={5} />;
  if (isError || !data) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <ErrorState
          title="Müşteri portalı bağlantısı geçersiz"
          description="Lütfen tedarikçi firmanızdan güncel portal bağlantınızı talep edin."
        />
      </div>
    );
  }

  const { customer } = data;

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-4">
      {/* Branded Portal Header */}
      <Card className="border-primary/30 bg-primary text-primary-foreground">
        <CardContent className="p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-primary-foreground/80">
              <Building2 className="h-4 w-4" />
              <span>{customer.tenant.name} — Self-Servis Müşteri Portalı</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">{customer.companyName}</h1>
            <p className="text-sm text-primary-foreground/80">
              Hoş geldiniz, {customer.contactName}. Siparişlerinizi takip edebilir ve tek tıkla
              tekrar sipariş verebilirsiniz.
            </p>
          </div>
          <div className="text-xs text-primary-foreground/85 space-y-0.5 sm:text-right">
            <div className="font-semibold">Müşteri Temsilcisi İletişim</div>
            <div>{customer.tenant.phone}</div>
            <div>{customer.tenant.email}</div>
          </div>
        </CardContent>
      </Card>

      {/* Pending Print Approvals */}
      {customer.artworkProofs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-secondary" />
              Dijital Baskı Onaylarınız
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {customer.artworkProofs.map((proof) => (
              <div
                key={proof.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background p-3 text-sm"
              >
                <div>
                  <span className="font-medium text-foreground">{proof.title}</span>{" "}
                  <Badge variant="outline" className="ml-1 text-[10px]">
                    {proof.version}
                  </Badge>
                </div>
                <Button asChild size="sm" variant="secondary">
                  <Link href={`/approve/${proof.approvalToken}`}>
                    {proof.status === "APPROVED" ? "Onayı Görüntüle" : "İncele & Onayla"}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Orders with 1-click Reorder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Siparişleriniz & Canlı Üretim Durumu
          </CardTitle>
          <CardDescription>
            Geçmiş siparişlerinizi mevcut bıçak/klişenizle tek tıkla tekrarlayabilirsiniz.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {customer.orders.map((order) => {
            const pct =
              order.quantity > 0
                ? Math.min(100, Math.round((order.shippedQuantity / order.quantity) * 100))
                : 0;
            return (
              <div
                key={order.id}
                className="rounded-lg border border-border bg-background p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-secondary tabular-nums">
                        {order.orderNumber}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="font-semibold text-foreground mt-0.5">{order.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Termin: {format(new Date(order.dueDate), "dd MMM yyyy", { locale: tr })} •{" "}
                      {formatNumber(order.quantity)} adet
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold tabular-nums">{formatCurrency(order.totalAmount)}</div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 h-8 text-xs"
                      disabled={reorderMutation.isPending}
                      onClick={() => reorderMutation.mutate(order.id)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Aynı Ölçüde Tekrar Sipariş Ver
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Sevkiyat Durumu</span>
                    <span className="tabular-nums">
                      {formatNumber(order.shippedQuantity)} / {formatNumber(order.quantity)} adet
                    </span>
                  </div>
                  <Progress value={pct} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Quotes */}
      {customer.quotes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Teklifleriniz</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {customer.quotes.map((q) => (
              <div key={q.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-primary tabular-nums">
                      {q.quoteNumber}
                    </span>
                    <QuoteStatusBadge status={q.status} />
                  </div>
                  <div className="text-sm font-medium mt-0.5">{q.title}</div>
                </div>
                <div className="text-sm font-bold tabular-nums">{formatCurrency(q.totalAmount)}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground py-2">
        <ShieldCheck className="h-4 w-4 text-brand-success" />
        <span>PAKKETCRM Güvenli Müşteri Portalı</span>
      </div>
    </div>
  );
}

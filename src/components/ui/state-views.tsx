"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ChevronRight, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export function Breadcrumb({
  items,
}: {
  items: Array<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
          {item.href ? (
            <Link href={item.href} className="hover:text-foreground transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-foreground">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-4" size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Veriler yüklenirken bir hata oluştu",
  description = "Sunucu ile bağlantı kurulamadı. Lütfen tekrar deneyin.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-brand-danger/30 bg-brand-danger/5 px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-danger/10 text-brand-danger">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm" className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          Tekrar Dene
        </Button>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="space-y-2.5 pt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-28 hidden sm:block" />
            <Skeleton className="h-10 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CustomerStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: "success" | "warning" | "muted" }> = {
    ACTIVE: { label: "Aktif", variant: "success" },
    LEAD: { label: "Aday", variant: "warning" },
    INACTIVE: { label: "Pasif", variant: "muted" },
  };
  const item = map[status] || { label: status, variant: "muted" as const };
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function QuoteStatusBadge({ status }: { status: string }) {
  const map: Record<
    string,
    { label: string; variant: "muted" | "secondary" | "success" | "danger" | "warning" }
  > = {
    DRAFT: { label: "Taslak", variant: "muted" },
    SENT: { label: "Gönderildi", variant: "secondary" },
    ACCEPTED: { label: "Onaylandı", variant: "success" },
    REJECTED: { label: "Reddedildi", variant: "danger" },
    EXPIRED: { label: "Süresi Doldu", variant: "warning" },
  };
  const item = map[status] || { label: status, variant: "muted" as const };
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<
    string,
    { label: string; variant: "muted" | "secondary" | "success" | "danger" | "warning" }
  > = {
    PENDING: { label: "Beklemede", variant: "warning" },
    IN_PRODUCTION: { label: "Üretimde", variant: "secondary" },
    QUALITY_CHECK: { label: "Kalite Kontrol", variant: "secondary" },
    SHIPPED: { label: "Kargoda", variant: "secondary" },
    DELIVERED: { label: "Teslim Edildi", variant: "success" },
    CANCELLED: { label: "İptal", variant: "danger" },
  };
  const item = map[status] || { label: status, variant: "muted" as const };
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

"use client";

import React, { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import { CheckCircle2, FileCheck2, RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState, TableSkeleton } from "@/components/ui/state-views";

interface PublicProof {
  id: string;
  title: string;
  version: string;
  status: string;
  dimensionsText: string;
  printSpecs: string;
  approvedByName: string | null;
  approvedAt: string | null;
  revisionNotes: string | null;
  tenant: { name: string; phone: string; email: string };
  customer: { companyName: string; contactName: string };
}

export default function PublicApprovalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const queryClient = useQueryClient();
  const [approverName, setApproverName] = useState("");
  const [revisionNotes, setRevisionNotes] = useState("");

  const { data, isLoading, isError } = useQuery<{ proof: PublicProof }>({
    queryKey: ["public-proof", token],
    queryFn: async () => {
      const res = await fetch(`/api/public/approve/${token}`);
      if (!res.ok) throw new Error("Onay bağlantısı geçersiz");
      return res.json();
    },
  });

  const decisionMutation = useMutation({
    mutationFn: async (decision: "APPROVED" | "REVISION_REQUESTED") => {
      const res = await fetch(`/api/public/approve/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          approverName: approverName || data?.proof.customer.contactName || "Müşteri Yetkilisi",
          revisionNotes,
        }),
      });
      if (!res.ok) throw new Error("Onay kaydedilemedi");
      return res.json();
    },
    onSuccess: (_res, decision) => {
      queryClient.invalidateQueries({ queryKey: ["public-proof", token] });
      toast.success(
        decision === "APPROVED"
          ? "Baskı onayınız kaydedildi ve üretime iletildi!"
          : "Revize talebiniz grafik ekibine iletildi."
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <TableSkeleton rows={4} />;
  if (isError || !data) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <ErrorState
          title="Baskı onay bağlantısı bulunamadı"
          description="Bağlantı süresi dolmuş veya hatalı olabilir. Lütfen tedarikçi firmanızla iletişime geçin."
        />
      </div>
    );
  }

  const { proof } = data;

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <Card>
        <CardHeader className="border-b border-border bg-muted/30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <FileCheck2 className="h-5 w-5" />
              <span>{proof.tenant.name} — Dijital Baskı Onay Portalı</span>
            </div>
            <Badge variant="outline">{proof.version}</Badge>
          </div>
          <CardTitle className="text-xl pt-2">{proof.title}</CardTitle>
          <CardDescription>
            Sayın <strong>{proof.customer.companyName}</strong> ({proof.customer.contactName}),
            üretim öncesi ölçü ve baskı bilgilerini kontrol ederek onaylayınız.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-background p-3.5">
              <div className="text-xs font-semibold uppercase text-muted-foreground">
                Ölçü & Bıçak İzi
              </div>
              <div className="mt-1 text-sm font-medium text-foreground">{proof.dimensionsText}</div>
            </div>
            <div className="rounded-md border border-border bg-background p-3.5">
              <div className="text-xs font-semibold uppercase text-muted-foreground">
                Baskı & Yüzey Özellikleri
              </div>
              <div className="mt-1 text-sm font-medium text-foreground">{proof.printSpecs}</div>
            </div>
          </div>

          {proof.status === "APPROVED" ? (
            <div className="rounded-lg border border-brand-success/30 bg-brand-success/10 p-5 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-10 w-10 text-brand-success" />
              <h3 className="text-base font-semibold text-foreground">
                Baskı Onayı Kayıt Altına Alındı
              </h3>
              <p className="text-sm text-muted-foreground">
                <strong>{proof.approvedByName}</strong> tarafından{" "}
                {proof.approvedAt
                  ? format(new Date(proof.approvedAt), "dd MMMM yyyy HH:mm", { locale: tr })
                  : ""}{" "}
                tarihinde onaylanmıştır. İş emri otomatik olarak üretime aktarılmıştır.
              </p>
            </div>
          ) : (
            <div className="space-y-4 border-t border-border pt-4">
              <div className="space-y-1.5">
                <Label htmlFor="approverName">Onaylayan Yetkili Ad Soyad *</Label>
                <Input
                  id="approverName"
                  placeholder={proof.customer.contactName}
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="revNotes">Revize Talebi / Not (Yalnızca değişiklik varsa)</Label>
                <Textarea
                  id="revNotes"
                  rows={3}
                  placeholder="Örn: Barkod sağ alt köşeye 5 mm kaydırılsın..."
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  className="flex-1 bg-brand-success hover:bg-brand-success/90 text-white"
                  disabled={decisionMutation.isPending}
                  onClick={() => decisionMutation.mutate("APPROVED")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Baskıya Onay Veriyorum
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={decisionMutation.isPending}
                  onClick={() => decisionMutation.mutate("REVISION_REQUESTED")}
                >
                  <RotateCcw className="h-4 w-4" />
                  Revize Talep Et
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-success" />
              PAKKETCRM Zaman Damgalı Dijital Onay
            </span>
            <span>{proof.tenant.phone}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

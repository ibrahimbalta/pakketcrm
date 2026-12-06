"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isPast } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import {
  AlertCircle,
  Box,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  Plus,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

interface ProofRecord {
  id: string;
  title: string;
  version: string;
  approvalToken: string;
  status: string;
  dimensionsText: string;
  printSpecs: string;
  approvedByName: string | null;
  approvedAt: string | null;
  revisionNotes: string | null;
  createdAt: string;
  customer: { id: string; companyName: string; contactName: string };
}

interface SampleRecord {
  id: string;
  sampleNumber: string;
  title: string;
  sampleType: string;
  dimensionsText: string;
  status: string;
  carrier: string | null;
  trackingCode: string | null;
  followUpDate: string;
  notes: string | null;
  customer: { id: string; companyName: string; contactName: string };
}

const SAMPLE_TYPE_LABELS: Record<string, string> = {
  KESIM_NUMUNESI: "Kesim Numunesi",
  BASKILI_NUMUNE: "Baskılı Numune",
  MALZEME_KARTELASI: "Malzeme Kartelası",
};

const SAMPLE_STATUS_LABELS: Record<string, string> = {
  PREPARING: "Hazırlanıyor",
  SHIPPED: "Kargoda",
  DELIVERED: "Müşteride",
  APPROVED: "Onaylandı",
  REVISION: "Revize İstendi",
};

export function ApprovalsView() {
  const queryClient = useQueryClient();
  const [proofDialogOpen, setProofDialogOpen] = useState(false);
  const [sampleDialogOpen, setSampleDialogOpen] = useState(false);

  // Proof form state
  const [pCustomerId, setPCustomerId] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pVersion, setPVersion] = useState("v1");
  const [pDimensions, setPDimensions] = useState("400 × 300 × 250 mm");
  const [pSpecs, setPSpecs] = useState("CMYK + Mat Selefon");

  // Sample form state
  const [sCustomerId, setSCustomerId] = useState("");
  const [sTitle, setSTitle] = useState("");
  const [sType, setSType] = useState("KESIM_NUMUNESI");
  const [sDimensions, setSDimensions] = useState("220 × 160 × 80 mm");
  const sCarrier = "Yurtiçi Kargo";
  const [sTracking, setSTracking] = useState("");
  const [sFollowUp, setSFollowUp] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().slice(0, 10);
  });
  const [sNotes, setSNotes] = useState("");

  const { data: proofsData, isLoading: proofsLoading, isError: proofsError, refetch: refetchProofs } =
    useQuery<{ proofs: ProofRecord[] }>({
      queryKey: ["proofs"],
      queryFn: async () => {
        const res = await fetch("/api/proofs");
        if (!res.ok) throw new Error("Baskı onayları alınamadı");
        return res.json();
      },
    });

  const { data: samplesData, isLoading: samplesLoading, isError: samplesError, refetch: refetchSamples } =
    useQuery<{ samples: SampleRecord[] }>({
      queryKey: ["samples"],
      queryFn: async () => {
        const res = await fetch("/api/samples");
        if (!res.ok) throw new Error("Numuneler alınamadı");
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

  const createProofMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/proofs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: pCustomerId,
          title: pTitle,
          version: pVersion,
          dimensionsText: pDimensions,
          printSpecs: pSpecs,
        }),
      });
      if (!res.ok) throw new Error("Baskı onayı oluşturulamadı");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proofs"] });
      toast.success("Dijital baskı onay bağlantısı oluşturuldu");
      setProofDialogOpen(false);
      setPTitle("");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createSampleMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/samples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: sCustomerId,
          title: sTitle,
          sampleType: sType,
          dimensionsText: sDimensions,
          carrier: sCarrier,
          trackingCode: sTracking,
          followUpDate: sFollowUp,
          notes: sNotes,
        }),
      });
      if (!res.ok) throw new Error("Numune kaydı oluşturulamadı");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["samples"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Numune takip kaydı oluşturuldu");
      setSampleDialogOpen(false);
      setSTitle("");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateSampleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/samples/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Durum güncellenemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["samples"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Numune durumu güncellendi");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const copyApprovalLink = (token: string) => {
    const fullUrl = `${window.location.origin}/approve/${token}`;
    navigator.clipboard?.writeText(fullUrl);
    toast.success("Müşteri baskı onay bağlantısı kopyalandı", {
      description: fullUrl,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Breadcrumb items={[{ label: "PAKKETCRM", href: "/" }, { label: "Baskı Onay & Numune" }]} />
          <h1 className="text-2xl font-bold tracking-tight">Dijital Baskı Onayı & Numune Takibi</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Hatalı baskı riskini sıfırlayan müşteri onay linkleri ve numune (mock-up) geri dönüş
            takibi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setSampleDialogOpen(true)}>
            <Box className="h-4 w-4" />
            Yeni Numune
          </Button>
          <Button size="sm" onClick={() => setProofDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Yeni Baskı Onayı
          </Button>
        </div>
      </div>

      <Tabs defaultValue="proofs">
        <TabsList>
          <TabsTrigger value="proofs">
            Dijital Baskı Onayları ({proofsData?.proofs.length || 0})
          </TabsTrigger>
          <TabsTrigger value="samples">
            Numune (Mock-up) Takibi ({samplesData?.samples.length || 0})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Artwork Proofs */}
        <TabsContent value="proofs">
          {proofsLoading ? (
            <TableSkeleton rows={4} />
          ) : proofsError ? (
            <ErrorState onRetry={() => refetchProofs()} />
          ) : !proofsData?.proofs.length ? (
            <EmptyState
              icon={FileCheck2}
              title="Henüz dijital baskı onayı yok"
              description="Müşterinize tek tıkla açıp onaylayabileceği güvenli bıçak izi ve baskı onay linki gönderin."
              actionLabel="İlk Baskı Onayını Oluştur"
              onAction={() => setProofDialogOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {proofsData.proofs.map((proof) => (
                <Card key={proof.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[11px]">
                            {proof.version}
                          </Badge>
                          <span className="text-xs font-medium text-muted-foreground">
                            {proof.customer.companyName}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-foreground mt-1">
                          {proof.title}
                        </h3>
                      </div>

                      {proof.status === "APPROVED" ? (
                        <Badge variant="success">Onaylandı</Badge>
                      ) : proof.status === "REVISION_REQUESTED" ? (
                        <Badge variant="danger">Revize İstendi</Badge>
                      ) : (
                        <Badge variant="warning">Onay Bekliyor</Badge>
                      )}
                    </div>

                    <div className="rounded-md bg-muted/40 p-3 text-xs space-y-1">
                      <div>
                        <strong className="text-foreground">Ölçü:</strong>{" "}
                        <span className="text-muted-foreground">{proof.dimensionsText}</span>
                      </div>
                      <div>
                        <strong className="text-foreground">Baskı & Teknik:</strong>{" "}
                        <span className="text-muted-foreground">{proof.printSpecs}</span>
                      </div>
                    </div>

                    {proof.status === "APPROVED" && proof.approvedByName && (
                      <div className="flex items-center gap-2 rounded-md border border-brand-success/25 bg-brand-success/5 px-3 py-2 text-xs text-brand-success">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          <strong>{proof.approvedByName}</strong> tarafından{" "}
                          {proof.approvedAt
                            ? format(new Date(proof.approvedAt), "dd MMM yyyy HH:mm", {
                                locale: tr,
                              })
                            : ""}{" "}
                          tarihinde dijital olarak onaylandı.
                        </span>
                      </div>
                    )}

                    {proof.status === "REVISION_REQUESTED" && proof.revisionNotes && (
                      <div className="flex items-start gap-2 rounded-md border border-brand-danger/25 bg-brand-danger/5 px-3 py-2 text-xs text-brand-danger">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>Revize Notu: {proof.revisionNotes}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="text-[11px] text-muted-foreground">
                        Oluşturulma: {format(new Date(proof.createdAt), "dd MMM yyyy", { locale: tr })}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs text-brand-success border-brand-success/30"
                          asChild
                        >
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(
                              `Merhaba ${proof.customer.contactName}, "${proof.title}" (${proof.version}) dijital baskı onay bağlantınız: ${
                                typeof window !== "undefined" ? window.location.origin : ""
                              }/approve/${proof.approvalToken}`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            WhatsApp
                          </a>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => copyApprovalLink(proof.approvalToken)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Linki Kopyala
                        </Button>
                        <Button asChild size="sm" variant="secondary" className="h-8 text-xs">
                          <Link href={`/approve/${proof.approvalToken}`} target="_blank">
                            <ExternalLink className="h-3.5 w-3.5" />
                            Müşteri Ekranı
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Sample / Mock-up Tracking */}
        <TabsContent value="samples">
          {samplesLoading ? (
            <TableSkeleton rows={4} />
          ) : samplesError ? (
            <ErrorState onRetry={() => refetchSamples()} />
          ) : !samplesData?.samples.length ? (
            <EmptyState
              icon={Box}
              title="Aktif numune takibi bulunmuyor"
              description="Gönderdiğiniz kesim ve baskı numunelerinin kargo ve müşteri dönüşlerini buradan takip edin."
              actionLabel="Yeni Numune Kaydı"
              onAction={() => setSampleDialogOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {samplesData.samples.map((s) => {
                const overdue =
                  isPast(new Date(s.followUpDate)) &&
                  !["APPROVED", "REVISION"].includes(s.status);

                return (
                  <Card key={s.id}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-primary tabular-nums">
                            {s.sampleNumber}
                          </div>
                          <div className="font-semibold text-foreground mt-0.5">{s.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {s.customer.companyName}
                          </div>
                        </div>
                        <Badge variant="secondary" className="shrink-0">
                          {SAMPLE_TYPE_LABELS[s.sampleType] || s.sampleType}
                        </Badge>
                      </div>

                      <div className="text-xs text-muted-foreground space-y-1">
                        <div>Ölçü: {s.dimensionsText}</div>
                        {s.trackingCode && (
                          <div className="flex items-center gap-1.5">
                            <Truck className="h-3.5 w-3.5" />
                            <span>
                              {s.carrier || "Kargo"}: {s.trackingCode}
                            </span>
                          </div>
                        )}
                        <div
                          className={`flex items-center gap-1.5 ${
                            overdue ? "text-brand-danger font-medium" : ""
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            Takip Tarihi:{" "}
                            {format(new Date(s.followUpDate), "dd MMM yyyy", { locale: tr })}
                            {overdue ? " (Gecikti!)" : ""}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-2.5">
                        <span className="text-xs font-medium text-muted-foreground">Durum:</span>
                        <select
                          aria-label="Numune durumunu güncelle"
                          value={s.status}
                          onChange={(e) =>
                            updateSampleMutation.mutate({ id: s.id, status: e.target.value })
                          }
                          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                        >
                          {Object.entries(SAMPLE_STATUS_LABELS).map(([k, lbl]) => (
                            <option key={k} value={k}>
                              {lbl}
                            </option>
                          ))}
                        </select>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* New Proof Dialog */}
      <Dialog open={proofDialogOpen} onOpenChange={setProofDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Yeni Dijital Baskı Onayı Oluştur</DialogTitle>
            <DialogDescription>
              Müşteriye özel güvenli onay bağlantısı otomatik üretilir.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Müşteri *</Label>
              <select
                value={pCustomerId}
                onChange={(e) => setPCustomerId(e.target.value)}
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
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 space-y-1">
                <Label>İş / Baskı Başlığı *</Label>
                <Input
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  placeholder="Örn: 250g Kahve Poşeti Ön/Arka"
                />
              </div>
              <div className="space-y-1">
                <Label>Versiyon</Label>
                <Input value={pVersion} onChange={(e) => setPVersion(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Ölçü & Bıçak Bilgisi</Label>
              <Input value={pDimensions} onChange={(e) => setPDimensions(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Baskı, Renk & Yüzey Özellikleri</Label>
              <Textarea rows={2} value={pSpecs} onChange={(e) => setPSpecs(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProofDialogOpen(false)}>
              Vazgeç
            </Button>
            <Button
              disabled={!pCustomerId || !pTitle || createProofMutation.isPending}
              onClick={() => createProofMutation.mutate()}
            >
              Onay Linki Üret
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Sample Dialog */}
      <Dialog open={sampleDialogOpen} onOpenChange={setSampleDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Yeni Numune (Mock-up) Takip Kaydı</DialogTitle>
            <DialogDescription>
              Gönderilen kesim veya baskı numunesinin geri dönüş tarihini planlayın.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Müşteri *</Label>
              <select
                value={sCustomerId}
                onChange={(e) => setSCustomerId(e.target.value)}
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
            <div className="space-y-1">
              <Label>Numune Başlığı *</Label>
              <Input
                value={sTitle}
                onChange={(e) => setSTitle(e.target.value)}
                placeholder="Örn: Seperatörlü Beyaz Kesim Numunesi"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Numune Türü</Label>
                <select
                  value={sType}
                  onChange={(e) => setSType(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  <option value="KESIM_NUMUNESI">Kesim Numunesi</option>
                  <option value="BASKILI_NUMUNE">Baskılı Numune</option>
                  <option value="MALZEME_KARTELASI">Malzeme Kartelası</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Takip Tarihi *</Label>
                <Input
                  type="date"
                  value={sFollowUp}
                  onChange={(e) => setSFollowUp(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Ölçüler</Label>
                <Input value={sDimensions} onChange={(e) => setSDimensions(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Kargo Takip Kodu</Label>
                <Input
                  value={sTracking}
                  onChange={(e) => setSTracking(e.target.value)}
                  placeholder="Opsiyonel"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Notlar</Label>
              <Textarea rows={2} value={sNotes} onChange={(e) => setSNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSampleDialogOpen(false)}>
              Vazgeç
            </Button>
            <Button
              disabled={!sCustomerId || !sTitle || createSampleMutation.isPending}
              onClick={() => createSampleMutation.mutate()}
            >
              Numuneyi Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

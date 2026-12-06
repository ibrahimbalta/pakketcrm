"use client";

import React, { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import {
  Download,
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Breadcrumb,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from "@/components/ui/state-views";
import { PdfPreviewModal } from "@/components/files/pdf-preview-modal";

interface AttachmentRecord {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  createdAt: string;
  customer: { id: string; companyName: string } | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  TECHNICAL_DRAWING: "Teknik Çizim / Bıçak İzi",
  PRODUCT_IMAGE: "Ürün Görseli",
  DOCUMENT: "Sözleşme / Doküman",
};

export function FilesView() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState("TECHNICAL_DRAWING");
  const [customerId, setCustomerId] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pdfPreview, setPdfPreview] = useState<{ url: string; title: string } | null>(null);
  const [imagePreview, setImagePreview] = useState<{ url: string; title: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttachmentRecord | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ files: AttachmentRecord[] }>({
    queryKey: ["files"],
    queryFn: async () => {
      const res = await fetch("/api/files");
      if (!res.ok) throw new Error("Dosyalar alınamadı");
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

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      for (const rawFile of acceptedFiles) {
        try {
          setUploadProgress(15);
          let fileToUpload: File = rawFile;

          // Client-side compression for large images before server Sharp pipeline
          if (rawFile.type.startsWith("image/") && rawFile.size > 400_000) {
            setUploadProgress(35);
            const compressed = await imageCompression(rawFile, {
              maxSizeMB: 1.5,
              maxWidthOrHeight: 1920,
              useWebWorker: true,
            });
            fileToUpload = new File([compressed], rawFile.name, { type: compressed.type });
          }

          setUploadProgress(65);
          const formData = new FormData();
          formData.append("file", fileToUpload);
          formData.append("category", category);
          if (customerId) formData.append("customerId", customerId);

          const res = await fetch("/api/files", {
            method: "POST",
            body: formData,
          });
          setUploadProgress(95);

          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || "Yükleme başarısız");
          }

          toast.success(`${rawFile.name} güvenle yüklendi ve optimize edildi.`);
          queryClient.invalidateQueries({ queryKey: ["files"] });
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Dosya yüklenemedi");
        } finally {
          setTimeout(() => setUploadProgress(null), 400);
        }
      }
    },
    [category, customerId, queryClient]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 10 * 1024 * 1024,
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
      "application/pdf": [".pdf"],
    },
    onDropRejected: (rejections) => {
      const first = rejections[0]?.errors[0];
      toast.error(
        first?.code === "file-too-large"
          ? "Dosya boyutu 10 MB sınırını aşıyor."
          : "Yalnızca PDF, PNG, JPG ve WebP dosyaları yüklenebilir."
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Dosya silinemedi");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      toast.success("Dosya kalıcı olarak silindi");
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: "PAKKETCRM", href: "/" }, { label: "Teknik Çizimler & Dosyalar" }]} />
        <h1 className="text-2xl font-bold tracking-tight">Teknik Çizimler & Dosya Yönetimi</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Bıçak izi PDF&apos;leri, ürün görselleri ve müşteri dokümanları firma bazlı izole depolanır.
        </p>
      </div>

      {/* Upload Area */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fileCategory">Dosya Kategorisi</Label>
              <select
                id="fileCategory"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="TECHNICAL_DRAWING">Teknik Çizim / Bıçak İzi</option>
                <option value="PRODUCT_IMAGE">Ürün Görseli</option>
                <option value="DOCUMENT">Sözleşme / Doküman</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fileCustomer">İlişkili Müşteri (Opsiyonel)</Label>
              <select
                id="fileCustomer"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="">Genel Firma Arşivi</option>
                {(customersData?.customers || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            {...getRootProps()}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors",
              isDragActive
                ? "border-secondary bg-secondary/5"
                : "border-border bg-muted/20 hover:border-secondary/60 hover:bg-muted/40"
            )}
          >
            <input {...getInputProps()} aria-label="Dosya seç veya sürükle" />
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary/10 text-secondary">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-foreground">
              {isDragActive
                ? "Dosyaları buraya bırakın..."
                : "Dosyaları sürükleyip bırakın veya cihazınızdan seçin"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              PDF, PNG, JPG, WebP • Maksimum 10 MB • Görseller otomatik sıkıştırılır ve WebP&apos;ye
              optimize edilir
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-brand-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Yalnızca yetkili firma kullanıcıları erişebilir</span>
            </div>
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Optimize ediliyor ve yükleniyor...</span>
                <span className="tabular-nums">%{uploadProgress}</span>
              </div>
              <Progress value={uploadProgress} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* File List */}
      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data?.files.length ? (
        <EmptyState
          icon={FolderOpen}
          title="Henüz yüklenmiş dosya bulunmuyor"
          description="Yukarıdaki alana ambalaj teknik çizimi (PDF) veya ürün fotoğrafı yükleyerek arşivlemeye başlayın."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.files.map((file) => {
            const isPdf = file.mimeType === "application/pdf";
            const fileUrl = `/api/files/${file.id}`;
            return (
              <Card key={file.id} className="overflow-hidden flex flex-col">
                <div className="flex h-36 items-center justify-center bg-muted/40 border-b border-border overflow-hidden">
                  {isPdf ? (
                    <div className="flex flex-col items-center gap-2 text-primary">
                      <FileText className="h-10 w-10" />
                      <span className="text-xs font-medium">PDF Doküman</span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={fileUrl}
                      alt={file.originalName}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <CardContent className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-foreground truncate" title={file.originalName}>
                        {file.originalName}
                      </p>
                      <Badge variant="secondary" className="shrink-0 text-[10px]">
                        {isPdf ? "PDF" : "WebP"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {CATEGORY_LABELS[file.category] || file.category}
                      {file.customer ? ` • ${file.customer.companyName}` : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                      {formatFileSize(file.sizeBytes)} •{" "}
                      {format(new Date(file.createdAt), "dd MMM yyyy HH:mm", { locale: tr })}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-2.5">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() =>
                          isPdf
                            ? setPdfPreview({ url: fileUrl, title: file.originalName })
                            : setImagePreview({ url: fileUrl, title: file.originalName })
                        }
                      >
                        {isPdf ? <Eye className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
                        Önizle
                      </Button>
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                        <a href={fileUrl} download={file.originalName} aria-label="Dosyayı indir">
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-brand-danger"
                      aria-label="Dosyayı sil"
                      onClick={() => setDeleteTarget(file)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* PDF.js Preview */}
      {pdfPreview && (
        <PdfPreviewModal
          open={!!pdfPreview}
          onClose={() => setPdfPreview(null)}
          url={pdfPreview.url}
          title={pdfPreview.title}
        />
      )}

      {/* Image Preview */}
      <Dialog open={!!imagePreview} onOpenChange={(o) => !o && setImagePreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{imagePreview?.title}</DialogTitle>
          </DialogHeader>
          {imagePreview && (
            <div className="flex justify-center overflow-auto rounded-md bg-muted/30 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview.url}
                alt={imagePreview.title}
                className="max-h-[70vh] w-auto rounded object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dosyayı silmek istiyor musunuz?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.originalName}</strong> dosyası sunucudan kalıcı olarak
              silinecektir.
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

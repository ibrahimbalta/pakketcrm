"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PdfPreviewModalProps {
  open: boolean;
  onClose: () => void;
  url: string;
  title: string;
}

export function PdfPreviewModal({ open, onClose, url, title }: PdfPreviewModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !url) return;
    let cancelled = false;

    async function renderPdf() {
      setLoading(true);
      setError(null);
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjsLib.getDocument({ url, withCredentials: true });
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        setNumPages(pdf.numPages);
        const safePage = Math.min(Math.max(1, pageNum), pdf.numPages);
        const page = await pdf.getPage(safePage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport }).promise;
        if (!cancelled) setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "PDF önizlenemedi");
          setLoading(false);
        }
      }
    }

    renderPdf();
    return () => {
      cancelled = true;
    };
  }, [open, url, pageNum, scale]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="pr-8 truncate">{title}</DialogTitle>
          <DialogDescription>
            PDF.js ile güvenli tarayıcı önizlemesi • Sayfa {pageNum} / {numPages}
          </DialogDescription>
        </DialogHeader>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPageNum((p) => Math.max(1, p - 1))}
              disabled={pageNum <= 1}
              aria-label="Önceki sayfa"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-xs tabular-nums text-muted-foreground">
              {pageNum} / {numPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
              disabled={pageNum >= numPages}
              aria-label="Sonraki sayfa"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setScale((s) => Math.max(0.7, +(s - 0.15).toFixed(2)))}
              aria-label="Uzaklaştır"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="w-12 text-center text-xs tabular-nums">
              {Math.round(scale * 100)}%
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
              aria-label="Yakınlaştır"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button asChild size="sm" variant="secondary">
              <a href={url} download>
                <Download className="h-3.5 w-3.5" />
                İndir
              </a>
            </Button>
          </div>
        </div>

        {/* Canvas Container */}
        <div className="relative flex min-h-[420px] max-h-[65vh] items-start justify-center overflow-auto scroll-subtle rounded-md border border-border bg-slate-100 dark:bg-slate-900 p-4">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-card/60">
              <Loader2 className="h-6 w-6 animate-spin text-secondary" />
            </div>
          )}
          {error ? (
            <div className="py-12 text-center text-sm text-brand-danger">
              PDF önizleme hatası: {error}. Dosyayı yukarıdaki İndir butonuyla açabilirsiniz.
            </div>
          ) : (
            <canvas ref={canvasRef} className="shadow-card rounded bg-white max-w-full h-auto" />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

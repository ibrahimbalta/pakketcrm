"use client";

import React, { useMemo, useState } from "react";
import { Box, Download, RotateCw, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

interface Box3DDieLinePreviewProps {
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  packagingType: "OLUKLU_KOLI" | "KARTON_KUTU" | "ESNEK_AMBALAJ";
}

export function Box3DDieLinePreview({
  widthMm,
  lengthMm,
  heightMm,
  packagingType,
}: Box3DDieLinePreviewProps) {
  const [rotateY, setRotateY] = useState(-32);
  const [rotateX, setRotateX] = useState(-20);
  const [materialTone, setMaterialTone] = useState<"KRAFT" | "WHITE" | "DARK">(
    packagingType === "OLUKLU_KOLI" ? "KRAFT" : "WHITE"
  );

  // Normalize dimensions to fit cleanly in a ~170px 3D viewport
  const scaled = useMemo(() => {
    const W = Math.max(40, widthMm || 200);
    const L = Math.max(40, lengthMm || 150);
    const H = Math.max(20, heightMm || 80);
    const maxDim = Math.max(W, L, H);
    const factor = 150 / maxDim;
    return {
      w: Math.max(36, Math.round(W * factor)),
      l: Math.max(36, Math.round(L * factor)),
      h: Math.max(24, Math.round(H * factor)),
      W,
      L,
      H,
    };
  }, [widthMm, lengthMm, heightMm]);

  const toneStyles = {
    KRAFT: {
      front: "#C8A175",
      side: "#B58D60",
      top: "#D8B48A",
      border: "#8D6840",
      text: "#3F2A14",
    },
    WHITE: {
      front: "#F8FAFC",
      side: "#E2E8F0",
      top: "#FFFFFF",
      border: "#94A3B8",
      text: "#17365D",
    },
    DARK: {
      front: "#1E293B",
      side: "#0F172A",
      top: "#334155",
      border: "#475569",
      text: "#F8FAFC",
    },
  }[materialTone];

  // Generate 2D FEFCO 0201 / 0427 Die-Line SVG string
  const dieLineSvg = useMemo(() => {
    const W = scaled.W;
    const L = scaled.L;
    const H = scaled.H;
    const glue = 30;
    const flap = Math.round(L / 2);

    const totalW = glue + W + L + W + L;
    const totalH = flap + H + flap;
    const pad = 40;
    const vbW = totalW + pad * 2;
    const vbH = totalH + pad * 2;

    const x0 = pad;
    const x1 = x0 + glue;
    const x2 = x1 + W;
    const x3 = x2 + L;
    const x4 = x3 + W;
    const x5 = x4 + L;

    const y0 = pad;
    const y1 = y0 + flap;
    const y2 = y1 + H;
    const y3 = y2 + flap;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" width="100%" height="100%">
  <rect width="${vbW}" height="${vbH}" fill="#FFFFFF" />
  <!-- Outer Cut Lines (Red Solid) -->
  <path d="M ${x0} ${y1 + 10} L ${x1} ${y1} L ${x1} ${y0} L ${x2} ${y0} L ${x2} ${y1} L ${x2} ${y0} L ${x3} ${y0} L ${x3} ${y1} L ${x3} ${y0} L ${x4} ${y0} L ${x4} ${y1} L ${x4} ${y0} L ${x5} ${y0} L ${x5} ${y3} L ${x4} ${y3} L ${x4} ${y2} L ${x4} ${y3} L ${x3} ${y3} L ${x3} ${y2} L ${x3} ${y3} L ${x2} ${y3} L ${x2} ${y2} L ${x2} ${y3} L ${x1} ${y3} L ${x1} ${y2} L ${x0} ${y2 - 10} Z"
        fill="#F8FAFC" stroke="#D94B4B" stroke-width="3" />
  <!-- Crease / Fold Lines (Blue Dashed) -->
  <line x1="${x1}" y1="${y1}" x2="${x5}" y2="${y1}" stroke="#2878C8" stroke-width="2.5" stroke-dasharray="10,6" />
  <line x1="${x1}" y1="${y2}" x2="${x5}" y2="${y2}" stroke="#2878C8" stroke-width="2.5" stroke-dasharray="10,6" />
  <line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y2}" stroke="#2878C8" stroke-width="2.5" stroke-dasharray="10,6" />
  <line x1="${x2}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2878C8" stroke-width="2.5" stroke-dasharray="10,6" />
  <line x1="${x3}" y1="${y1}" x2="${x3}" y2="${y2}" stroke="#2878C8" stroke-width="2.5" stroke-dasharray="10,6" />
  <line x1="${x4}" y1="${y1}" x2="${x4}" y2="${y2}" stroke="#2878C8" stroke-width="2.5" stroke-dasharray="10,6" />
  <!-- Flap Slits -->
  <line x1="${x2}" y1="${y0}" x2="${x2}" y2="${y1}" stroke="#D94B4B" stroke-width="2.5" />
  <line x1="${x3}" y1="${y0}" x2="${x3}" y2="${y1}" stroke="#D94B4B" stroke-width="2.5" />
  <line x1="${x4}" y1="${y0}" x2="${x4}" y2="${y1}" stroke="#D94B4B" stroke-width="2.5" />
  <line x1="${x2}" y1="${y2}" x2="${x2}" y2="${y3}" stroke="#D94B4B" stroke-width="2.5" />
  <line x1="${x3}" y1="${y2}" x2="${x3}" y2="${y3}" stroke="#D94B4B" stroke-width="2.5" />
  <line x1="${x4}" y1="${y2}" x2="${x4}" y2="${y3}" stroke="#D94B4B" stroke-width="2.5" />
  <!-- Labels -->
  <text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2}" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#17365D" font-weight="bold">EN: ${W} mm</text>
  <text x="${(x2 + x3) / 2}" y="${(y1 + y2) / 2}" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#17365D" font-weight="bold">BOY: ${L} mm</text>
  <text x="${(x3 + x4) / 2}" y="${(y1 + y2) / 2}" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#17365D" font-weight="bold">EN: ${W} mm</text>
  <text x="${(x4 + x5) / 2}" y="${(y1 + y2) / 2}" text-anchor="middle" font-size="20" font-family="sans-serif" fill="#68758A">Y: ${H} mm</text>
</svg>`;
  }, [scaled]);

  const downloadSvg = () => {
    const blob = new Blob([dieLineSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FEFCO-BicakIzi-${scaled.W}x${scaled.L}x${scaled.H}mm.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Box className="h-4 w-4 text-secondary" />
              Canlı 3D Kutu & 2D FEFCO Bıçak İzi (Die-Line)
            </CardTitle>
            <CardDescription>
              Ölçüleri değiştirdiğinizde 3D model ve teknik kesim çizimi anlık güncellenir.
            </CardDescription>
          </div>
          <Badge variant="outline" className="tabular-nums">
            {packagingType === "OLUKLU_KOLI" ? "FEFCO 0201" : "FEFCO 0427"} • {scaled.W}×{scaled.L}×
            {scaled.H} mm
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="3d">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <TabsList>
              <TabsTrigger value="3d">3D Kutu Önizleme</TabsTrigger>
              <TabsTrigger value="dieline">2D Bıçak İzi (Die-Line)</TabsTrigger>
            </TabsList>

            <div className="flex items-center gap-1.5">
              {(["KRAFT", "WHITE", "DARK"] as const).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setMaterialTone(tone)}
                  className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                    materialTone === tone
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  {tone === "KRAFT" ? "Kraft" : tone === "WHITE" ? "Bristol" : "Siyah"}
                </button>
              ))}
            </div>
          </div>

          {/* 3D Interactive CSS Box */}
          <TabsContent value="3d" className="mt-0 space-y-3">
            <div className="relative flex h-64 w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/30">
              <div style={{ perspective: "750px" }}>
                <div
                  style={{
                    width: `${scaled.w}px`,
                    height: `${scaled.h}px`,
                    position: "relative",
                    transformStyle: "preserve-3d",
                    transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                    transition: "transform 180ms ease-out",
                  }}
                >
                  {/* Front */}
                  <div
                    style={{
                      position: "absolute",
                      width: `${scaled.w}px`,
                      height: `${scaled.h}px`,
                      background: toneStyles.front,
                      border: `1.5px solid ${toneStyles.border}`,
                      transform: `translateZ(${scaled.l / 2}px)`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      color: toneStyles.text,
                      fontSize: "10px",
                      fontWeight: 700,
                    }}
                  >
                    <span>PAKKETCRM</span>
                    <span style={{ fontSize: "9px", opacity: 0.75 }}>
                      {scaled.W}×{scaled.L}×{scaled.H} mm
                    </span>
                  </div>
                  {/* Back */}
                  <div
                    style={{
                      position: "absolute",
                      width: `${scaled.w}px`,
                      height: `${scaled.h}px`,
                      background: toneStyles.front,
                      border: `1.5px solid ${toneStyles.border}`,
                      transform: `rotateY(180deg) translateZ(${scaled.l / 2}px)`,
                    }}
                  />
                  {/* Right */}
                  <div
                    style={{
                      position: "absolute",
                      width: `${scaled.l}px`,
                      height: `${scaled.h}px`,
                      left: `${(scaled.w - scaled.l) / 2}px`,
                      background: toneStyles.side,
                      border: `1.5px solid ${toneStyles.border}`,
                      transform: `rotateY(90deg) translateZ(${scaled.w / 2}px)`,
                    }}
                  />
                  {/* Left */}
                  <div
                    style={{
                      position: "absolute",
                      width: `${scaled.l}px`,
                      height: `${scaled.h}px`,
                      left: `${(scaled.w - scaled.l) / 2}px`,
                      background: toneStyles.side,
                      border: `1.5px solid ${toneStyles.border}`,
                      transform: `rotateY(-90deg) translateZ(${scaled.w / 2}px)`,
                    }}
                  />
                  {/* Top */}
                  <div
                    style={{
                      position: "absolute",
                      width: `${scaled.w}px`,
                      height: `${scaled.l}px`,
                      top: `${(scaled.h - scaled.l) / 2}px`,
                      background: toneStyles.top,
                      border: `1.5px solid ${toneStyles.border}`,
                      transform: `rotateX(90deg) translateZ(${scaled.h / 2}px)`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: "1px",
                        background: toneStyles.border,
                        opacity: 0.5,
                      }}
                    />
                  </div>
                  {/* Bottom */}
                  <div
                    style={{
                      position: "absolute",
                      width: `${scaled.w}px`,
                      height: `${scaled.l}px`,
                      top: `${(scaled.h - scaled.l) / 2}px`,
                      background: toneStyles.side,
                      border: `1.5px solid ${toneStyles.border}`,
                      transform: `rotateX(-90deg) translateZ(${scaled.h / 2}px)`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                <RotateCw className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="range"
                  aria-label="Yatay dönüş açısı"
                  min={-180}
                  max={180}
                  value={rotateY}
                  onChange={(e) => setRotateY(Number(e.target.value))}
                  className="flex-1 accent-primary"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => {
                    setRotateY(-32);
                    setRotateX(-20);
                  }}
                >
                  İzometrik
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => {
                    setRotateY(0);
                    setRotateX(-60);
                  }}
                >
                  Üstten
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* 2D Technical Die-Line SVG */}
          <TabsContent value="dieline" className="mt-0 space-y-3">
            <div
              className="flex h-64 w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-3"
              dangerouslySetInnerHTML={{ __html: dieLineSvg }}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-4 text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-brand-danger inline-block" /> Kesim Çizgisi
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-secondary inline-block" />{" "}
                  Pilyaj (Kırım)
                </span>
                <span className="hidden sm:flex items-center gap-1">
                  <Ruler className="h-3.5 w-3.5" /> 1:1 Oranlı Vektör
                </span>
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={downloadSvg}>
                <Download className="h-3.5 w-3.5" />
                Bıçak İzini SVG İndir
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

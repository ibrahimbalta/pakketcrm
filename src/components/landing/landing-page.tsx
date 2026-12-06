"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { Drawer } from "vaul";
import {
  ArrowRight,
  BarChart3,
  Box,
  Check,
  CheckCircle2,
  Factory,
  FileCheck2,
  FileText,
  FolderOpen,
  Layers,
  Menu,
  Moon,
  RefreshCw,
  Scissors,
  ShieldCheck,
  Smartphone,
  Sun,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  {
    icon: FileText,
    title: "Kademeli Tiraj & Kurumsal PDF Teklif",
    description:
      "mm/cm hassasiyetinde ölçü girişi, bıçak/klişe bedeli, tekrar siparişte kalıp muafiyeti ve 3 kademeli otomatik PDF teklif çıktısı.",
    href: "/quotes",
    tag: "Satış & Teklif",
  },
  {
    icon: Factory,
    title: "7 İstasyonlu Üretim Panosu",
    description:
      "Grafik onayından baskı, selefon, kesim, kalite kontrol ve sevkiyata kadar her iş emrini tek ekrandan yönetin; kısmi sevkiyat ve fire (%) kaydedin.",
    href: "/production",
    tag: "Atölye & Üretim",
  },
  {
    icon: FileCheck2,
    title: "Müşteri Dijital Baskı Onayı",
    description:
      "WhatsApp karmaşasını bitirin. Müşterinize tek tıkla açılan zaman damgalı baskı onay linki gönderin, hatalı baskı riskini sıfırlayın.",
    href: "/approvals",
    tag: "Sıfır Hata",
  },
  {
    icon: Scissors,
    title: "Bıçak & Klişe Raf Arşivi",
    description:
      "Müşterilere ait kesim bıçakları ve klişelerin raf konumunu (Raf A-04), kullanım sayısını ve bakım durumunu saniyeler içinde bulun.",
    href: "/tooling",
    tag: "Kalıp Yönetimi",
  },
  {
    icon: RefreshCw,
    title: "Tekrar Sipariş & Kârlılık Zekâsı",
    description:
      "Sipariş periyodu yaklaşan müşterileri otomatik hatırlatın, vadesi geçmiş riskli hesapları sipariş öncesi görün, net kâr marjınızı izleyin.",
    href: "/dashboard",
    tag: "Gelir Artışı",
  },
  {
    icon: FolderOpen,
    title: "Güvenli Bıçak İzi & PDF.js Arşivi",
    description:
      "Teknik çizim PDF'leri ve ürün görsellerini firma bazlı izole depolayın, otomatik sıkıştırın ve tarayıcı içinde anında önizleyin.",
    href: "/files",
    tag: "Multi-Tenant",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Ölçülü Teklif & PDF",
    desc: "En × Boy × Yükseklik, malzeme, baskı ve 3 kademeli tiraj ile 60 saniyede kurumsal PDF teklif hazırlayın.",
  },
  {
    step: "02",
    title: "Numune & Dijital Onay",
    desc: "Kesim numunesini kargolayın, müşteriden zaman damgalı dijital baskı onayını alın.",
  },
  {
    step: "03",
    title: "7 İstasyonlu Üretim",
    desc: "Onaylanan iş otomatik üretime geçer. Bıçak rafından baskı ve kesime kadar canlı takip edin.",
  },
  {
    step: "04",
    title: "Kısmi Sevkiyat & Tekrar",
    desc: "±%10 toleranslı kısmi teslimatları işleyin; periyot geldiğinde tek tıkla tekrar sipariş açın.",
  },
];

const PLANS = [
  {
    name: "Atölye",
    price: "2.900 ₺",
    period: "/ ay",
    desc: "Büyüyen karton kutu ve etiket atölyeleri için temel CRM & teklif paketi.",
    features: [
      "5 kullanıcıya kadar ekip erişimi",
      "Sınırsız müşteri ve kurumsal PDF teklif",
      "Bıçak & klişe raf arşivi",
      "Mobil PWA ve çevrimdışı koruma",
    ],
    highlighted: false,
  },
  {
    name: "Fabrika",
    price: "6.400 ₺",
    period: "/ ay",
    desc: "Oluklu koli, esnek ambalaj ve matbaa tesisleri için uçtan uca operasyon paketi.",
    features: [
      "20 kullanıcı + atölye tablet ekranı",
      "7 istasyonlu üretim panosu & kısmi sevkiyat",
      "Müşteri dijital baskı onay portalı",
      "Tekrar sipariş hatırlatıcı & net kârlılık analizi",
      "Numune (mock-up) takip modülü",
    ],
    highlighted: true,
  },
  {
    name: "Kurumsal Grup",
    price: "Özel",
    period: "fiyatlandırma",
    desc: "Çoklu tesis ve yüksek hacimli ambalaj üreticileri için özel entegrasyon.",
    features: [
      "Sınırsız kullanıcı & çoklu firma (multi-tenant)",
      "ERP / Logo / Mikro muhasebe entegrasyonu",
      "Özel alan adı ile müşteri onay portalı",
      "Öncelikli SLA ve yerinde kurulum desteği",
    ],
    highlighted: false,
  },
];

export function LandingPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-20 md:pb-0">
      {/* Sticky SaaS Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm shadow-subtle">
              PK
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-foreground">PAKKETCRM</span>
              <span className="hidden sm:inline-block ml-2 rounded bg-secondary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-secondary">
                Ambalaj SaaS
              </span>
            </div>
          </Link>

          <nav aria-label="Ana Sayfa Navigasyonu" className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground">
            <a href="#ozellikler" className="hover:text-foreground transition-colors">
              Modüller
            </a>
            <a href="#akis" className="hover:text-foreground transition-colors">
              Üretim Akışı
            </a>
            <a href="#planlar" className="hover:text-foreground transition-colors">
              Planlar
            </a>
            <Link
              href="/approve/demo-bozkurt-koli-v2"
              className="hover:text-foreground transition-colors"
            >
              Baskı Onay Demo
            </Link>
            <Link
              href="/portal/demo-bozkurt-portal"
              className="hover:text-foreground transition-colors"
            >
              Müşteri Portalı
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Tema değiştir"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="h-9 w-9"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Giriş Yap</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link href="/dashboard">
                Canlı Panele Gir
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            {/* Mobile Menu Trigger */}
            <Button
              variant="outline"
              size="icon"
              aria-label="Mobil menüyü aç"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden h-10 w-10"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Vaul Navigation Drawer for Landing Page */}
      <Drawer.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed bottom-0 left-0 right-0 z-50 flex flex-col rounded-t-2xl border-t border-border bg-card pb-safe pt-3 shadow-elevated">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-muted" />
            <div className="px-5 pb-4 space-y-4">
              <Drawer.Title className="text-base font-bold text-foreground">
                PAKKETCRM Menü
              </Drawer.Title>
              <div className="grid grid-cols-1 gap-1.5 text-sm">
                {[
                  { label: "Modüller & Özellikler", href: "#ozellikler" },
                  { label: "4 Adımlı Üretim Akışı", href: "#akis" },
                  { label: "SaaS Planları", href: "#planlar" },
                  { label: "Müşteri Baskı Onayı Demo", href: "/approve/demo-bozkurt-koli-v2" },
                  { label: "Self-Servis Müşteri Portalı", href: "/portal/demo-bozkurt-portal" },
                  { label: "3D Kutu & Maliyet Hesaplayıcı", href: "/calculator" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-lg px-3 py-3 font-medium text-foreground hover:bg-accent active:bg-accent"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-3">
                <Button asChild variant="outline" className="h-11" onClick={() => setMobileMenuOpen(false)}>
                  <Link href="/login">Giriş Yap</Link>
                </Button>
                <Button asChild className="h-11" onClick={() => setMobileMenuOpen(false)}>
                  <Link href="/dashboard">Canlı Panel</Link>
                </Button>
              </div>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative border-b border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              {/* Left Copy */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-brand-success" />
                  Oluklu Koli, Karton Kutu, Esnek Ambalaj ve Etiket Üreticileri İçin
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
                  Tekliften Bıçak İzine, Baskıdan Sevkiyata{" "}
                  <span className="text-secondary">Tek Platform.</span>
                </h1>

                <p className="text-base text-muted-foreground sm:text-lg leading-relaxed max-w-xl">
                  PAKKETCRM; ambalaj üreticilerinin kademeli teklif, dijital baskı onayı, bıçak/klişe
                  raf takibi, 7 istasyonlu üretim ve tekrar sipariş süreçlerini tek bir kurumsal SaaS
                  paneline toplar.
                </p>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center pt-1">
                  <Button asChild size="lg" className="h-12 px-6 text-sm">
                    <Link href="/dashboard">
                      Canlı CRM Panelini Aç
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="h-12 px-6 text-sm">
                    <Link href="/approve/demo-bozkurt-koli-v2">
                      <FileCheck2 className="h-4 w-4 text-secondary" />
                      Müşteri Baskı Onayını Dene
                    </Link>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-brand-success" />
                    Multi-Tenant İzole Veri
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Smartphone className="h-4 w-4 text-secondary" />
                    Mobil PWA & Tablet Uyumlu
                  </span>
                  <span className="flex items-center gap-1.5">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Canlı Kârlılık & Fire Analizi
                  </span>
                </div>
              </motion.div>

              {/* Right Live-Styled Product Preview */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08 }}
                className="lg:col-span-6"
              >
                <div className="rounded-xl border border-border bg-background p-3 shadow-elevated">
                  {/* Window Top Bar */}
                  <div className="flex items-center justify-between border-b border-border pb-2.5 mb-3 px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-brand-danger/60" />
                      <span className="h-2.5 w-2.5 rounded-full bg-brand-warning/60" />
                      <span className="h-2.5 w-2.5 rounded-full bg-brand-success/60" />
                    </div>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      PAKKETCRM • Anadolu Ambalaj A.Ş.
                    </span>
                    <Badge variant="success" className="text-[10px]">
                      Canlı
                    </Badge>
                  </div>

                  {/* Mini KPI Row */}
                  <div className="grid grid-cols-3 gap-2.5 mb-3">
                    <div className="rounded-lg border border-border bg-card p-3">
                      <div className="text-[11px] text-muted-foreground">Aylık Ciro</div>
                      <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                        1.84M ₺
                      </div>
                      <div className="text-[10px] text-brand-success font-medium">+%18,4</div>
                    </div>
                    <div className="rounded-lg border border-border bg-card p-3">
                      <div className="text-[11px] text-muted-foreground">Net Kâr Marjı</div>
                      <div className="mt-1 text-base font-bold tabular-nums text-brand-success">
                        %34
                      </div>
                      <div className="text-[10px] text-muted-foreground">Ort. Fire: %2,4</div>
                    </div>
                    <div className="rounded-lg border border-border bg-card p-3">
                      <div className="text-[11px] text-muted-foreground">Teklif Dönüşüm</div>
                      <div className="mt-1 text-base font-bold tabular-nums text-secondary">
                        %67
                      </div>
                      <div className="text-[10px] text-muted-foreground">Kurumsal PDF</div>
                    </div>
                  </div>

                  {/* Mini Production Job Card */}
                  <div className="rounded-lg border border-border bg-card p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-secondary tabular-nums">
                            SIP-2026-109
                          </span>
                          <Badge variant="secondary" className="text-[10px]">
                            Kısmi Sevkiyat
                          </Badge>
                        </div>
                        <div className="text-sm font-semibold text-foreground mt-0.5">
                          Çift Bantlı E-Ticaret Kutusu (350×250×120 mm)
                        </div>
                      </div>
                      <span className="hidden sm:inline-flex items-center gap-1 rounded bg-muted px-2 py-1 text-[11px] font-medium text-foreground">
                        <Scissors className="h-3 w-3 text-primary" />
                        Raf B-11
                      </span>
                    </div>

                    {/* 7-station progress strip */}
                    <div className="grid grid-cols-7 gap-1">
                      {[
                        "Grafik",
                        "Kalıp",
                        "Baskı",
                        "Lak",
                        "Kesim",
                        "Kalite",
                        "Sevk",
                      ].map((st, idx) => (
                        <div key={st} className="space-y-1 text-center">
                          <div
                            className={`h-1.5 rounded-full ${
                              idx < 6 ? "bg-brand-success" : "bg-secondary"
                            }`}
                          />
                          <div className="text-[9px] text-muted-foreground truncate">{st}</div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs">
                      <span className="flex items-center gap-1.5 text-brand-success font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Dijital Baskı Onayı Alındı
                      </span>
                      <span className="flex items-center gap-1 text-muted-foreground tabular-nums">
                        <Truck className="h-3.5 w-3.5" />
                        7.500 / 12.500 adet
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Trust / Capability Strip */}
        <section className="border-b border-border bg-background">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4 lg:px-8">
            <div>
              <div className="text-2xl font-bold tabular-nums text-primary">7 İstasyon</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Grafikten sevkiyata canlı atölye takibi
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-primary">3 Kademe</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Otomatik tiraj seçenekli kurumsal PDF teklif
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-primary">%100 İzole</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Çok kiracılı firma veri ve dosya güvenliği
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-primary">±%10 Tolerans</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Kısmi sevkiyat ve fire oranı raporlaması
              </div>
            </div>
          </div>
        </section>

        {/* Modules Grid */}
        <section id="ozellikler" className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Ambalaj Sektörü İçin Tasarlandı
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Genel CRM&apos;lerin Eksik Kaldığı Her Noktada Hazır Çözüm
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Herhangi bir kartın üzerine tıklayarak çalışan canlı modülü doğrudan inceleyebilirsiniz.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Link key={feat.title} href={feat.href} className="group">
                    <Card className="h-full transition-all duration-200 hover:border-secondary/60 hover:shadow-elevated">
                      <CardContent className="p-6 flex flex-col justify-between h-full space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                              <Icon className="h-5 w-5" />
                            </div>
                            <Badge variant="outline" className="text-[11px]">
                              {feat.tag}
                            </Badge>
                          </div>
                          <h3 className="text-base font-semibold text-foreground">{feat.title}</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {feat.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-semibold text-secondary">
                          Modülü Aç
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4-Step End-to-End Workflow */}
        <section id="akis" className="border-y border-border bg-card py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Uçtan Uca Operasyon Akışı
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Satıştan Sevkiyata Kopukluk Olmayan Süreç
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((w) => (
                <div
                  key={w.step}
                  className="rounded-lg border border-border bg-background p-5 space-y-2.5"
                >
                  <div className="text-xs font-bold tracking-wider text-secondary tabular-nums">
                    ADIM {w.step}
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{w.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{w.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="planlar" className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Şeffaf SaaS Paketleri
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Üretim Hacminize Göre Ölçeklenen Planlar
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {PLANS.map((plan) => (
                <Card
                  key={plan.name}
                  className={
                    plan.highlighted
                      ? "border-2 border-primary shadow-elevated relative"
                      : "border-border"
                  }
                >
                  <CardContent className="p-6 flex flex-col justify-between h-full space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                        {plan.highlighted && <Badge variant="default">En Popüler</Badge>}
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold tabular-nums text-foreground">
                          {plan.price}
                        </span>
                        <span className="text-xs text-muted-foreground">{plan.period}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{plan.desc}</p>
                      <ul className="space-y-2.5 pt-2">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                            <Check className="h-4 w-4 text-brand-success shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      asChild
                      variant={plan.highlighted ? "default" : "outline"}
                      className="w-full"
                    >
                      <Link href="/dashboard">Canlı Demoyu Başlat</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Banner */}
        <section className="border-t border-border bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Ambalaj Operasyonunuzu Dijitalleştirmeye Hazır mısınız?
              </h2>
              <p className="text-sm text-primary-foreground/80 sm:text-base">
                Örnek verilerle dolu canlı PAKKETCRM panelini şimdi açın; teklif PDF&apos;i oluşturun,
                üretim istasyonlarını ilerletin ve müşteri baskı onayını test edin.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="bg-white text-primary hover:bg-white/90"
              >
                <Link href="/dashboard">
                  Yönetim Paneline Git
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">PAKKETCRM</span>
            <span>• Ambalaj & Paketleme SaaS Platformu</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/quotes" className="hover:text-foreground">
              Teklifler
            </Link>
            <Link href="/production" className="hover:text-foreground">
              Üretim Panosu
            </Link>
            <Link href="/approvals" className="hover:text-foreground">
              Baskı Onay
            </Link>
            <Link href="/tooling" className="hover:text-foreground">
              Bıçak Arşivi
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <Box className="h-3.5 w-3.5" />
            <span>© 2026 PAKKETCRM</span>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Thumb-Reach CTA Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex md:hidden items-center gap-2.5 border-t border-border bg-card/95 px-4 pt-2.5 pb-safe backdrop-blur shadow-elevated">
        <Button asChild variant="outline" className="h-11 flex-1 text-xs font-semibold">
          <Link href="/login">Giriş Yap</Link>
        </Button>
        <Button asChild className="h-11 flex-[1.5] text-xs font-semibold">
          <Link href="/dashboard">
            Canlı Paneli Aç
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

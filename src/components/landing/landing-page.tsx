"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { Drawer } from "vaul";
import {
  ArrowRight,
  Box,
  Calculator,
  Check,
  CheckCircle2,
  Cpu,
  Factory,
  FileCheck2,
  FileText,
  Globe,
  Menu,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { useUIStore } from "@/store/ui-store";
import { DICTIONARIES } from "@/lib/i18n";

const MODULE_ICONS = [Box, Cpu, FileText, Factory, FileCheck2, Globe];

export function LandingPage() {
  const { theme, setTheme } = useTheme();
  const locale = useUIStore((s) => s.locale);
  const t = DICTIONARIES[locale].landing;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive ROI Calculator state (normalized in EUR-equivalent slider index 1..50)
  const [spendStep, setSpendStep] = useState(10); // TR: 500k ₺, EN/DE: €25k
  const [monthlyOrders, setMonthlyOrders] = useState(85);

  const roi = useMemo(() => {
    const isTr = locale === "tr";
    const spend = isTr ? spendStep * 50_000 : spendStep * 2_500;
    const trimSavings = Math.round(spend * 0.038); // 3.8% conservative trim + margin recovery
    const hoursSaved = Math.round((monthlyOrders * 18) / 60); // 18 min saved per quote/order
    const laborValue = isTr ? hoursSaved * 450 : hoursSaved * 28;
    const monthlyTotal = trimSavings + laborValue;
    const yearlyTotal = monthlyTotal * 12;

    const fmt = (val: number) =>
      isTr
        ? `${new Intl.NumberFormat("tr-TR").format(val)} ₺`
        : locale === "de"
          ? `${new Intl.NumberFormat("de-DE").format(val)} €`
          : `€${new Intl.NumberFormat("en-US").format(val)}`;

    return {
      spendText: fmt(spend),
      monthlyText: fmt(monthlyTotal),
      yearlyText: fmt(yearlyTotal),
      hoursText:
        locale === "tr"
          ? `${hoursSaved} saat / ay`
          : locale === "de"
            ? `${hoursSaved} Std. / Monat`
            : `${hoursSaved} hrs / mo`,
    };
  }, [locale, spendStep, monthlyOrders]);

  const heroMetrics = useMemo(() => {
    if (locale === "en") {
      return {
        liveLabel: "LIVE PLANT TELEMETRY",
        trimLabel: "Roll Trim Waste",
        quoteLabel: "Avg. Quote Time",
        misprintLabel: "Misprint Rate",
        stationTitle: "Active 7-Station Production Floor",
        stations: [
          { name: "Die & Artwork", count: 4, pct: 100 },
          { name: "Offset / Flexo Print", count: 6, pct: 74 },
          { name: "Die-Cut & Glue", count: 5, pct: 56 },
          { name: "Pallet & Dispatch", count: 3, pct: 92 },
        ],
      };
    }
    if (locale === "de") {
      return {
        liveLabel: "LIVE-WERKSTELEMETRIE",
        trimLabel: "Randbeschnitt",
        quoteLabel: "Ø Angebotszeit",
        misprintLabel: "Fehldruckquote",
        stationTitle: "Aktive 7-Stationen-Produktion",
        stations: [
          { name: "Grafik & Stanzform", count: 4, pct: 100 },
          { name: "Offset- / Flexodruck", count: 6, pct: 74 },
          { name: "Stanzen & Kleben", count: 5, pct: 56 },
          { name: "Palette & Versand", count: 3, pct: 92 },
        ],
      };
    }
    return {
      liveLabel: "CANLI FABRİKA TELEMETRİSİ",
      trimLabel: "Bobin Trim Firesi",
      quoteLabel: "Ort. Teklif Süresi",
      misprintLabel: "Hatalı Baskı",
      stationTitle: "Aktif 7 İstasyonlu Üretim Akışı",
      stations: [
        { name: "Grafik & Bıçak Hazırlık", count: 4, pct: 100 },
        { name: "Ofset / Flekso Baskı", count: 6, pct: 74 },
        { name: "Kesim & Yapıştırma", count: 5, pct: 56 },
        { name: "Paletleme & Sevkiyat", count: 3, pct: 92 },
      ],
    };
  }, [locale]);

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-secondary/20">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <Box className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-foreground">
                PAKKET<span className="text-secondary">CRM</span>
              </span>
              <Badge variant="secondary" className="hidden sm:inline-flex text-[10px]">
                {t.badge}
              </Badge>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex">
            <a href="#modules" className="transition-colors hover:text-foreground">
              {t.navModules}
            </a>
            <a href="#roi" className="transition-colors hover:text-foreground">
              {t.navRoi}
            </a>
            <a href="#workflow" className="transition-colors hover:text-foreground">
              {t.navWorkflow}
            </a>
            <a href="#pricing" className="transition-colors hover:text-foreground">
              {t.navPricing}
            </a>
            <Link
              href="/portal/demo-bozkurt-portal"
              className="transition-colors hover:text-secondary font-semibold"
            >
              {t.navPortal}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher className="hidden sm:inline-flex" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Theme"
              className="h-9 w-9"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">{t.loginBtn}</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex gap-1.5">
              <Link href="/dashboard">
                {t.openPanelBtn}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden h-9 w-9"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Vaul Drawer */}
      <Drawer.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl border-t border-border bg-card p-5 pb-8 outline-none">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-bold text-foreground">PAKKETCRM</span>
              <LanguageSwitcher />
            </div>
            <div className="flex flex-col gap-2">
              <a
                href="#modules"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
              >
                {t.navModules}
              </a>
              <a
                href="#roi"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
              >
                {t.navRoi}
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
              >
                {t.navWorkflow}
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
              >
                {t.navPricing}
              </a>
              <Link
                href="/portal/demo-bozkurt-portal"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-secondary hover:bg-background"
              >
                {t.navPortal}
              </Link>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button asChild variant="outline" className="w-full">
                  <Link href="/login">{t.loginBtn}</Link>
                </Button>
                <Button asChild className="w-full">
                  <Link href="/dashboard">{t.openPanelBtn}</Link>
                </Button>
              </div>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-card via-background to-background pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-secondary/25 bg-secondary/10 px-3.5 py-1.5 text-xs font-semibold text-secondary">
                <Sparkles className="h-3.5 w-3.5" />
                {t.heroPill}
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                {t.heroTitle1}{" "}
                <span className="bg-gradient-to-r from-primary via-secondary to-sky-500 bg-clip-text text-transparent">
                  {t.heroTitleAccent}
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {t.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button asChild size="lg" className="h-12 gap-2 px-6 text-base shadow-md">
                  <Link href="/dashboard">
                    {t.heroCtaPrimary}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-12 gap-2 px-6 text-base">
                  <Link href="/calculator">
                    <Box className="h-4 w-4 text-secondary" />
                    {t.heroCtaSecondary}
                  </Link>
                </Button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  {t.trust1}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-secondary" />
                  {t.trust2}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-primary dark:text-sky-400" />
                  {t.trust3}
                </span>
              </div>
            </motion.div>

            {/* Right Live Factory Preview Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <Card className="overflow-hidden border-primary/20 bg-card shadow-xl">
                <div className="flex items-center justify-between border-b border-border bg-primary px-5 py-3.5 text-white">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[11px] font-bold tracking-wider">
                      {heroMetrics.liveLabel}
                    </span>
                  </div>
                  <Badge className="bg-white/15 text-white border-0 text-[10px]">
                    FEFCO 0201 · 70×100
                  </Badge>
                </div>
                <CardContent className="space-y-5 p-5">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                        {heroMetrics.trimLabel}
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-success">3.8%</p>
                      <p className="text-[10px] text-muted-foreground line-through">12.4%</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                        {heroMetrics.quoteLabel}
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-secondary">2 dk</p>
                      <p className="text-[10px] text-muted-foreground line-through">20 dk</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                        {heroMetrics.misprintLabel}
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-foreground">0%</p>
                      <p className="text-[10px] text-success font-semibold">QR + Proof</p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {heroMetrics.stationTitle}
                    </p>
                    <div className="space-y-3">
                      {heroMetrics.stations.map((st) => (
                        <div key={st.name}>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">{st.name}</span>
                            <span className="font-mono text-muted-foreground">{st.count} iş · %{st.pct}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-background">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
                              style={{ width: `${st.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button asChild size="sm" variant="outline" className="w-full text-xs">
                      <Link href="/optimization">
                        <Cpu className="mr-1.5 h-3.5 w-3.5 text-secondary" />
                        Trim & FX AI
                      </Link>
                    </Button>
                    <Button asChild size="sm" className="w-full text-xs">
                      <Link href="/production">
                        <Factory className="mr-1.5 h-3.5 w-3.5" />
                        7-Station Board
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Before vs. After Comparison Section */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              {t.problemEyebrow}
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {t.problemTitle}
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Old Way */}
            <Card className="border-destructive/25 bg-destructive/5">
              <CardContent className="p-6 sm:p-8">
                <div className="mb-5 flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
                    <XCircle className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{t.problemOldTitle}</h3>
                </div>
                <ul className="space-y-3.5">
                  {t.oldPoints.map((pt) => (
                    <li key={pt} className="flex items-start gap-3 text-sm text-foreground/90">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* New Way */}
            <Card className="border-success/30 bg-success/5 shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="mb-5 flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/15 text-success">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{t.problemNewTitle}</h3>
                </div>
                <ul className="space-y-3.5">
                  {t.newPoints.map((pt) => (
                    <li key={pt} className="flex items-start gap-3 text-sm font-medium text-foreground">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Interactive ROI Calculator */}
      <section id="roi" className="border-y border-border bg-card py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-3 gap-1.5">
              <Calculator className="h-3.5 w-3.5" />
              {t.roiEyebrow}
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {t.roiTitle}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">{t.roiSub}</p>
          </div>

          <div className="mt-10 grid items-center gap-8 rounded-3xl border border-border bg-background p-6 sm:p-10 lg:grid-cols-12">
            <div className="space-y-7 lg:col-span-7">
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="roi-spend" className="font-semibold text-foreground">
                    {t.roiSpendLabel}
                  </label>
                  <span className="rounded-lg bg-primary/10 px-3 py-1 font-mono text-sm font-bold text-primary dark:text-sky-300">
                    {roi.spendText}
                  </span>
                </div>
                <input
                  id="roi-spend"
                  type="range"
                  min={2}
                  max={50}
                  step={1}
                  value={spendStep}
                  onChange={(e) => setSpendStep(Number(e.target.value))}
                  className="h-2.5 w-full cursor-pointer accent-secondary"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="roi-orders" className="font-semibold text-foreground">
                    {t.roiOrdersLabel}
                  </label>
                  <span className="rounded-lg bg-secondary/10 px-3 py-1 font-mono text-sm font-bold text-secondary">
                    {monthlyOrders}
                  </span>
                </div>
                <input
                  id="roi-orders"
                  type="range"
                  min={20}
                  max={300}
                  step={5}
                  value={monthlyOrders}
                  onChange={(e) => setMonthlyOrders(Number(e.target.value))}
                  className="h-2.5 w-full cursor-pointer accent-secondary"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-primary p-6 text-white shadow-lg lg:col-span-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-200">
                <TrendingUp className="h-4 w-4" />
                {t.roiMonthlySave}
              </div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {roi.monthlyText}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
                <div>
                  <p className="text-[11px] text-sky-200">{t.roiYearlySave}</p>
                  <p className="mt-0.5 text-lg font-bold text-emerald-300">{roi.yearlyText}</p>
                </div>
                <div>
                  <p className="text-[11px] text-sky-200">{t.roiHoursSaved}</p>
                  <p className="mt-0.5 text-lg font-bold text-white">{roi.hoursText}</p>
                </div>
              </div>

              <Button
                asChild
                size="lg"
                className="mt-6 w-full bg-white text-primary hover:bg-sky-50 font-bold"
              >
                <Link href="/dashboard">
                  {t.roiCta}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Live Clickable Modules */}
      <section id="modules" className="py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              {t.modulesEyebrow}
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {t.modulesTitle}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">{t.modulesSub}</p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {t.features.map((feat, idx) => {
              const Icon = MODULE_ICONS[idx % MODULE_ICONS.length];
              return (
                <Link key={feat.href} href={feat.href} className="group block">
                  <Card className="h-full transition-all duration-200 hover:-translate-y-1 hover:border-secondary/60 hover:shadow-lg">
                    <CardContent className="flex h-full flex-col p-6">
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white dark:bg-secondary/15 dark:text-sky-300">
                          <Icon className="h-5 w-5" />
                        </div>
                        <Badge variant="secondary" className="text-[11px]">
                          {feat.tag}
                        </Badge>
                      </div>
                      <h3 className="text-lg font-bold text-foreground group-hover:text-secondary transition-colors">
                        {feat.title}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{feat.desc}</p>
                      <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-secondary">
                        {t.openModule}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-Step Workflow */}
      <section id="workflow" className="border-y border-border bg-card py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              {t.workflowEyebrow}
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {t.workflowTitle}
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.workflowSteps.map((ws) => (
              <div
                key={ws.step}
                className="relative rounded-2xl border border-border bg-background p-6"
              >
                <span className="font-mono text-3xl font-extrabold text-secondary/35">
                  {ws.step}
                </span>
                <h3 className="mt-3 text-base font-bold text-foreground">{ws.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ws.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              {t.pricingEyebrow}
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {t.pricingTitle}
            </h2>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {t.plans.map((plan) => (
              <Card
                key={plan.name}
                className={
                  plan.highlighted
                    ? "relative border-2 border-secondary bg-card shadow-xl"
                    : "border-border bg-card"
                }
              >
                {plan.highlighted && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <Badge className="bg-secondary text-white px-3 py-1 text-xs shadow">
                      {t.popularBadge}
                    </Badge>
                  </div>
                )}
                <CardContent className="flex h-full flex-col p-6 sm:p-8">
                  <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{plan.desc}</p>
                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-foreground">{plan.price}</span>
                    <span className="text-sm text-muted-foreground">{plan.period}</span>
                  </div>
                  <ul className="mt-6 flex-1 space-y-3">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-foreground/90">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    variant={plan.highlighted ? "default" : "outline"}
                    className="mt-8 w-full"
                  >
                    <Link href="/register">{t.startDemo}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-border bg-card py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t.faqTitle}
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {t.faqs.map((faq) => (
              <Card key={faq.q} className="bg-background">
                <CardContent className="p-5">
                  <h3 className="text-sm font-bold text-foreground">{faq.q}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{faq.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 pb-28 sm:pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-primary via-[#1E4474] to-secondary p-8 text-center text-white shadow-xl sm:p-12">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {t.finalCtaTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-sky-100 sm:text-base">
              {t.finalCtaSub}
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="bg-white text-primary hover:bg-sky-50 font-bold"
              >
                <Link href="/dashboard">
                  {t.finalCtaBtn}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <Link href="/register">{t.startDemo}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Multi-Column Footer */}
      <footer className="border-t border-border bg-card pt-14 pb-28 sm:pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand & Positioning */}
            <div className="lg:col-span-4 space-y-4">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                  <Box className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-base font-extrabold tracking-tight text-foreground">
                    PAKKET<span className="text-secondary">CRM</span>
                  </span>
                  <span className="ml-2 rounded-md bg-secondary/10 px-1.5 py-0.5 text-[10px] font-bold text-secondary">
                    {t.badge}
                  </span>
                </div>
              </Link>

              <p className="text-xs leading-relaxed text-muted-foreground max-w-sm">
                {locale === "en"
                  ? "The all-in-one B2B CRM, 3D FEFCO costing, roll deckle optimization, and 7-station production platform built exclusively for packaging manufacturers."
                  : locale === "de"
                    ? "Die All-in-One-Plattform für B2B-CRM, 3D-FEFCO-Kalkulation, Rollen-Optimierung und 7-Stationen-Produktion — speziell für Verpackungshersteller."
                    : "Oluklu koli, karton kutu, esnek ambalaj ve etiket üreticileri için geliştirilmiş uçtan uca B2B CRM, 3D FEFCO maliyet, bobin trim optimizasyonu ve 7 istasyonlu üretim platformu."}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground">
                  <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                  {locale === "en"
                    ? "All Systems Operational"
                    : locale === "de"
                      ? "Alle Systeme aktiv"
                      : "Tüm Sistemler Aktif"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" />
                  KVKK · GDPR · SSL
                </span>
              </div>
            </div>

            {/* Product Modules */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                {locale === "en" ? "Platform Modules" : locale === "de" ? "Plattform-Module" : "Platform Modülleri"}
              </h3>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>
                  <Link href="/calculator" className="hover:text-secondary transition-colors">
                    {DICTIONARIES[locale].nav.calculator}
                  </Link>
                </li>
                <li>
                  <Link href="/optimization" className="hover:text-secondary transition-colors">
                    {DICTIONARIES[locale].nav.optimization}
                  </Link>
                </li>
                <li>
                  <Link href="/quotes" className="hover:text-secondary transition-colors">
                    {DICTIONARIES[locale].nav.quotes}
                  </Link>
                </li>
                <li>
                  <Link href="/production" className="hover:text-secondary transition-colors">
                    {DICTIONARIES[locale].nav.production}
                  </Link>
                </li>
                <li>
                  <Link href="/approvals" className="hover:text-secondary transition-colors">
                    {DICTIONARIES[locale].nav.approvals}
                  </Link>
                </li>
                <li>
                  <Link href="/tooling" className="hover:text-secondary transition-colors">
                    {DICTIONARIES[locale].nav.tooling}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Industry Solutions */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                {locale === "en" ? "Solutions" : locale === "de" ? "Lösungen" : "Çözümler"}
              </h3>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>
                  <a href="#roi" className="hover:text-secondary transition-colors">
                    {t.navRoi}
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-secondary transition-colors">
                    {t.navWorkflow}
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-secondary transition-colors">
                    {t.navPricing}
                  </a>
                </li>
                <li>
                  <Link href="/portal/demo-bozkurt-portal" className="hover:text-secondary transition-colors">
                    {t.navPortal}
                  </Link>
                </li>
                <li>
                  <Link href="/inventory" className="hover:text-secondary transition-colors">
                    {DICTIONARIES[locale].nav.inventory}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Quick Start & Contact */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                {locale === "en" ? "Get Started & Contact" : locale === "de" ? "Start & Kontakt" : "Hızlı Erişim & İletişim"}
              </h3>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>
                  <Link href="/dashboard" className="font-semibold text-secondary hover:underline">
                    {t.openPanelBtn} →
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-secondary transition-colors">
                    {t.startDemo}
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-secondary transition-colors">
                    {t.loginBtn}
                  </Link>
                </li>
                <li className="pt-1 text-foreground font-medium">info@pakketcrm.com</li>
                <li className="text-[11px] text-muted-foreground">
                  {locale === "en"
                    ? "Istanbul · Frankfurt Cloud (EU-Central)"
                    : locale === "de"
                      ? "Istanbul · Frankfurt Cloud (EU-Central)"
                      : "İstanbul · Frankfurt Bulut Altyapısı (EU)"}
                </li>
              </ul>
              <div className="pt-2">
                <LanguageSwitcher />
              </div>
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
            <p>
              © {new Date().getFullYear()} PAKKETCRM.{" "}
              {locale === "en"
                ? "All rights reserved."
                : locale === "de"
                  ? "Alle Rechte vorbehalten."
                  : "Tüm hakları saklıdır."}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/settings" className="hover:text-foreground transition-colors">
                {locale === "en" ? "Privacy & Security" : locale === "de" ? "Datenschutz" : "Gizlilik & KVKK"}
              </Link>
              <Link href="/settings" className="hover:text-foreground transition-colors">
                {locale === "en" ? "Terms of Service" : locale === "de" ? "AGB" : "Kullanım Koşulları"}
              </Link>
              <a href="#modules" className="hover:text-foreground transition-colors">
                {t.navModules}
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card/95 p-3 backdrop-blur-md sm:hidden">
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="flex-1">
            <Link href="/calculator">3D & FEFCO</Link>
          </Button>
          <Button asChild size="sm" className="flex-1">
            <Link href="/dashboard">{t.openPanelBtn}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

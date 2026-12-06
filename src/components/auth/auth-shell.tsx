"use client";

import React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ArrowLeft, CheckCircle2, Lock, Moon, ShieldCheck, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { useUIStore } from "@/store/ui-store";
import { DICTIONARIES } from "@/lib/i18n";

interface AuthShellProps {
  badge: string;
  mobileSubtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ badge, mobileSubtitle, children }: AuthShellProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const locale = useUIStore((s) => s.locale);
  const t = DICTIONARIES[locale].auth;

  return (
    <div className="min-h-screen bg-background text-foreground grid grid-cols-1 lg:grid-cols-12">
      {/* Desktop Left Brand Showcase Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-primary text-primary-foreground p-10 xl:p-12 relative overflow-hidden">
        {/* Subtle architectural grid overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Top Brand */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-primary font-bold text-base shadow-card">
              PK
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">PAKKETCRM</div>
              <div className="text-[11px] text-primary-foreground/75">
                Ambalaj & Paketleme SaaS Suite
              </div>
            </div>
          </Link>
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
            {badge}
          </span>
        </div>

        {/* Center Value Prop */}
        <div className="relative z-10 space-y-6 my-10">
          <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-[1.15]">
            {t.leftHeadline}
          </h2>
          <p className="text-sm text-primary-foreground/80 leading-relaxed max-w-md">
            {t.leftSub}
          </p>

          <ul className="space-y-3 text-sm">
            {DICTIONARIES[locale].landing.newPoints.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-primary-foreground/90">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Factory Testimonial */}
          <div className="rounded-xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm space-y-2.5">
            <p className="text-xs leading-relaxed text-primary-foreground/90">
              &ldquo;{t.testimonial}&rdquo;
            </p>
            <div className="flex items-center justify-between text-[11px] text-primary-foreground/75">
              <span className="font-semibold text-white">Ahmet Yılmaz</span>
              <span>Anadolu Ambalaj A.Ş.</span>
            </div>
          </div>
        </div>

        {/* Bottom Security Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-primary-foreground/75">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            OWASP & KVKK Uyumlu Altyapı
          </span>
          <span className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            256-bit Şifreli Oturum
          </span>
        </div>
      </aside>

      {/* Right Auth Column */}
      <div className="lg:col-span-7 flex flex-col min-h-screen">
        {/* Desktop Top Utility Bar */}
        <div className="hidden lg:flex items-center justify-between px-8 py-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.backHome}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Theme"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="h-9 w-9"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
          </div>
        </div>

        {/* Mobile Native-Style Brand Header */}
        <div className="bg-primary text-primary-foreground px-5 pt-6 pb-12 lg:hidden">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-primary-foreground/85"
            >
              <ArrowLeft className="h-4 w-4" />
              {t.backHome}
            </Link>
            <LanguageSwitcher className="bg-white/10 border-white/20" />
          </div>
          <div className="mt-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary font-bold text-base shadow-card">
              PK
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">PAKKETCRM</h1>
              <p className="text-xs text-primary-foreground/80">{mobileSubtitle}</p>
            </div>
          </div>
        </div>

        {/* Form Center Area */}
        <div className="flex-1 flex items-start lg:items-center justify-center px-3 sm:px-6 -mt-6 lg:mt-0 pb-10 lg:pb-12">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
      </div>
    </div>
  );
}

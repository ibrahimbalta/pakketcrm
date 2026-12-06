"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  Factory,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useUIStore } from "@/store/ui-store";
import { DICTIONARIES } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const DEMO_ROLES = [
  {
    label: "Yönetici (ADMIN)",
    email: "admin@anadoluambalaj.com.tr",
    desc: "Tüm modüller, kârlılık, e-fatura & ayarlar",
    redirect: "/dashboard",
    icon: ShieldCheck,
  },
  {
    label: "Satış Temsilcisi (SALES)",
    email: "satis@anadoluambalaj.com.tr",
    desc: "Müşteri, teklif, 3D hesaplayıcı & numune",
    redirect: "/quotes",
    icon: Users,
  },
  {
    label: "Atölye / Üretim (OPERATIONS)",
    email: "atolye@anadoluambalaj.com.tr",
    desc: "Üretim panosu, QR iş emri & stok (fiyat gizli)",
    redirect: "/production",
    icon: Factory,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const locale = useUIStore((s) => s.locale);
  const t = DICTIONARIES[locale].auth;

  const [email, setEmail] = useState("admin@anadoluambalaj.com.tr");
  const [password, setPassword] = useState("Pakket2026!");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const performLogin = async (
    targetEmail: string,
    targetPassword: string,
    redirect = "/dashboard"
  ) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "E-posta veya şifre hatalı");
      await queryClient.invalidateQueries();
      toast.success(`Hoş geldiniz, ${data.user.name}`);
      router.push(redirect);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Giriş yapılamadı";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge={t.loginBadge}
      mobileSubtitle={t.loginSub}
    >
      <Card className="rounded-2xl shadow-elevated border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-bold">{t.loginTitle}</CardTitle>
          <CardDescription>
            {t.loginSub}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-brand-danger/30 bg-brand-danger/10 px-3.5 py-2.5 text-xs font-medium text-brand-danger"
            >
              {errorMsg}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              performLogin(email, password);
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="loginEmail">Kurumsal E-Posta</Label>
              <Input
                id="loginEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="ad.soyad@firma.com.tr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="loginPassword">Şifre</Label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-medium text-secondary hover:underline"
                >
                  Şifremi Unuttum
                </button>
              </div>
              <div className="relative">
                <Input
                  id="loginPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-11"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <span>Bu cihazda 7 gün boyunca oturumumu açık tut</span>
            </label>

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserCheck className="h-4 w-4" />
              )}
              Giriş Yap
            </Button>
          </form>

          {/* Divider */}
          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-card px-2.5 font-semibold text-muted-foreground">
                Tek Dokunuşla Demo Rol Testi
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {DEMO_ROLES.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.email}
                  type="button"
                  disabled={loading}
                  onClick={() => performLogin(r.email, "Pakket2026!", r.redirect)}
                  className="flex w-full items-center gap-3 rounded-xl border border-border bg-background p-3 text-left transition-all active:scale-[0.98] hover:border-secondary/60 hover:bg-accent"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground">{r.label}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{r.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-center text-xs text-muted-foreground pt-1">
            Henüz firma hesabınız yok mu?{" "}
            <Link href="/register" className="font-semibold text-secondary hover:underline">
              14 Gün Ücretsiz Kayıt Ol
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Forgot Password Dialog */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-secondary" />
              Şifre Sıfırlama Bağlantısı
            </DialogTitle>
            <DialogDescription>
              Kayıtlı kurumsal e-posta adresinizi girin; güvenli sıfırlama bağlantısı gönderelim.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="resetEmail">E-Posta Adresi</Label>
            <Input
              id="resetEmail"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="ornek@firma.com.tr"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setForgotOpen(false)}>
              Vazgeç
            </Button>
            <Button
              onClick={() => {
                toast.success("Sıfırlama bağlantısı gönderildi", {
                  description: `${resetEmail || "E-posta adresiniz"} kontrol ediniz.`,
                });
                setForgotOpen(false);
              }}
            >
              Bağlantı Gönder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthShell>
  );
}

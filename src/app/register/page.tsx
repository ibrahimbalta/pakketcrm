"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { formatPhoneMask } from "@/lib/utils";
import { AuthShell } from "@/components/auth/auth-shell";
import { useUIStore } from "@/store/ui-store";
import { DICTIONARIES } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "bg-muted" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 25, label: "Zayıf", color: "bg-brand-danger" };
  if (score === 2) return { score: 55, label: "Orta", color: "bg-brand-warning" };
  if (score === 3) return { score: 80, label: "İyi", color: "bg-secondary" };
  return { score: 100, label: "Güçlü", color: "bg-brand-success" };
}

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const locale = useUIStore((s) => s.locale);
  const t = DICTIONARIES[locale].auth;

  const [companyName, setCompanyName] = useState("");
  const [sector, setSector] = useState("Oluklu Koli & Karton Kutu");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      setErrorMsg("Devam etmek için KVKK ve kullanım koşullarını onaylayınız.");
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, name, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kayıt tamamlanamadı");
      await queryClient.invalidateQueries();
      toast.success("Firma çalışma alanınız oluşturuldu!", {
        description: "14 günlük Fabrika deneme paketiniz aktif edildi.",
      });
      router.push("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Kayıt başarısız";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge={t.registerBadge}
      mobileSubtitle={t.registerSub}
    >
      <Card className="rounded-2xl shadow-elevated border-border">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <Building2 className="h-5 w-5 text-secondary" />
              {t.registerTitle}
            </CardTitle>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-success/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand-success">
              <Sparkles className="h-3 w-3" /> {t.registerBadge}
            </span>
          </div>
          <CardDescription>
            Kredi kartı gerekmez. Çok kiracılı izole veritabanınız anında hazırlanır.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-brand-danger/30 bg-brand-danger/10 px-3.5 py-2.5 text-xs font-medium text-brand-danger"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="regCompany">Firma Ünvanı *</Label>
              <Input
                id="regCompany"
                required
                placeholder="Örn: Ege Oluklu Ambalaj A.Ş."
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regSector">Ana Üretim Alanı</Label>
              <select
                id="regSector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="flex h-11 sm:h-10 w-full rounded-lg border border-input bg-card px-3 text-base sm:text-sm text-foreground"
              >
                <option value="Oluklu Koli & Karton Kutu">Oluklu Koli & Karton Kutu</option>
                <option value="Esnek Ambalaj & Doypack">Esnek Ambalaj & Doypack</option>
                <option value="Etiket & Ofset Matbaa">Etiket & Ofset Matbaa</option>
                <option value="E-Ticaret & Kargo Ambalajı">E-Ticaret & Kargo Ambalajı</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="regName">Yetkili Ad Soyad *</Label>
                <Input
                  id="regName"
                  required
                  placeholder="Ahmet Demir"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="regPhone">Telefon *</Label>
                <Input
                  id="regPhone"
                  type="tel"
                  inputMode="tel"
                  required
                  placeholder="+90 (532) 000 00 00"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regEmail">Kurumsal E-Posta *</Label>
              <Input
                id="regEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                placeholder="ahmet@firma.com.tr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regPassword">Şifre (En az 8 karakter) *</Label>
              <div className="relative">
                <Input
                  id="regPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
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
              {password.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full transition-all duration-200 ${strength.color}`}
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Şifre Güvenliği</span>
                    <span className="font-semibold text-foreground">{strength.label}</span>
                  </div>
                </div>
              )}
            </div>

            <label className="flex items-start gap-2 pt-1 text-xs text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
              />
              <span>
                <strong>KVKK Aydınlatma Metni</strong> ve <strong>Kullanım Koşulları</strong>&apos;nı
                okudum, firma çalışma alanımın oluşturulmasını onaylıyorum.
              </span>
            </label>

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Ücretsiz Firma Hesabımı Oluştur
            </Button>
          </form>

          <div className="text-center text-xs text-muted-foreground pt-4">
            Zaten hesabınız var mı?{" "}
            <Link href="/login" className="font-semibold text-secondary hover:underline">
              Oturum Aç
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}

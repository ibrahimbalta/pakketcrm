"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Drawer } from "vaul";
import {
  Boxes,
  Calculator,
  Cpu,
  Factory,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogIn,
  Package,
  PackagePlus,
  Scissors,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import { useUIStore } from "@/store/ui-store";

const ALL_MOBILE_MODULES = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Müşteriler", icon: Users },
  { href: "/calculator", label: "3D & Maliyet", icon: Calculator },
  { href: "/quotes", label: "Teklifler", icon: FileText },
  { href: "/orders", label: "Siparişler", icon: Package },
  { href: "/production", label: "Üretim Panosu", icon: Factory },
  { href: "/optimization", label: "Fabrika Zekâsı", icon: Cpu },
  { href: "/approvals", label: "Baskı Onay", icon: FileCheck2 },
  { href: "/tooling", label: "Bıçak & Klişe", icon: Scissors },
  { href: "/inventory", label: "Hammadde Stok", icon: Boxes },
  { href: "/files", label: "Dosyalar", icon: FolderOpen },
  { href: "/settings", label: "Ayarlar & Fatura", icon: Settings },
  { href: "/login", label: "Rol Değiştir", icon: LogIn },
];

export function MobileActionDrawer() {
  const router = useRouter();
  const { mobileActionDrawerOpen, setMobileActionDrawerOpen } = useUIStore();

  const go = (href: string) => {
    setMobileActionDrawerOpen(false);
    router.push(href);
  };

  return (
    <Drawer.Root open={mobileActionDrawerOpen} onOpenChange={setMobileActionDrawerOpen}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
        <Drawer.Content className="fixed bottom-0 left-0 right-0 z-50 flex max-h-[86dvh] flex-col rounded-t-2xl border-t border-border bg-card pt-3 pb-safe shadow-elevated">
          <div className="mx-auto mb-3 h-1.5 w-12 shrink-0 rounded-full bg-muted" />
          <div className="overflow-y-auto scroll-subtle px-5 pb-4 space-y-5">
            <div>
              <Drawer.Title className="text-base font-bold text-foreground">
                Hızlı İşlemler & Tüm Modüller
              </Drawer.Title>
              <Drawer.Description className="text-xs text-muted-foreground mt-0.5">
                PAKKETCRM mobil kontrol merkezi
              </Drawer.Description>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => go("/customers?new=1")}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-all active:scale-[0.98]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">Yeni Müşteri</div>
                  <div className="text-[11px] text-muted-foreground">Firma kartı</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => go("/quotes?new=1")}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-all active:scale-[0.98]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary">
                  <FilePlus2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">Yeni Teklif</div>
                  <div className="text-[11px] text-muted-foreground">Kademeli PDF</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => go("/orders?new=1")}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-all active:scale-[0.98]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-success/10 text-brand-success">
                  <PackagePlus className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">Yeni Sipariş</div>
                  <div className="text-[11px] text-muted-foreground">İş emri aç</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => go("/calculator")}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-all active:scale-[0.98]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-warning/15 text-brand-warning">
                  <Calculator className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">3D & Maliyet</div>
                  <div className="text-[11px] text-muted-foreground">FEFCO & Fiyat</div>
                </div>
              </button>
            </div>

            {/* All Modules Grid */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Tüm Modüller
              </div>
              <div className="grid grid-cols-3 gap-2">
                {ALL_MOBILE_MODULES.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.href}
                      type="button"
                      onClick={() => go(m.href)}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-2 py-3 text-center transition-all active:scale-[0.97] active:bg-accent"
                    >
                      <Icon className="h-5 w-5 text-primary" />
                      <span className="text-[11px] font-medium text-foreground leading-tight">
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

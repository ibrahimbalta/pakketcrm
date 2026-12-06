"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { toast } from "sonner";
import {
  Boxes,
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Factory,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  UserPlus,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { canAccessRoute, ROLE_LABELS } from "@/lib/rbac";
import { useUIStore } from "@/store/ui-store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ErrorState } from "@/components/ui/state-views";
import { CommandMenu } from "@/components/layout/command-menu";
import { MobileActionDrawer } from "@/components/layout/mobile-action-drawer";
import { PakketScroll } from "@/components/ui/pakketcrm-scroll";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { DICTIONARIES, type Dictionary } from "@/lib/i18n";

const NAV_ITEMS: Array<{ href: string; key: keyof Dictionary["nav"]; icon: React.ComponentType<{ className?: string }> }> = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/customers", key: "customers", icon: Users },
  { href: "/calculator", key: "calculator", icon: Calculator },
  { href: "/quotes", key: "quotes", icon: FileText },
  { href: "/orders", key: "orders", icon: Package },
  { href: "/production", key: "production", icon: Factory },
  { href: "/optimization", key: "optimization", icon: Cpu },
  { href: "/approvals", key: "approvals", icon: FileCheck2 },
  { href: "/tooling", key: "tooling", icon: Scissors },
  { href: "/inventory", key: "inventory", icon: Boxes },
  { href: "/files", key: "files", icon: FolderOpen },
  { href: "/settings", key: "settings", icon: Settings },
];

interface SessionResponse {
  authenticated: boolean;
  user: {
    userId: string;
    tenantId: string;
    email: string;
    name: string;
    role: string;
    tenantName: string;
    tenantSlug: string;
  } | null;
  tenants: Array<{ id: string; name: string; slug: string }>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const {
    sidebarCollapsed,
    toggleSidebar,
    setCommandOpen,
    setMobileActionDrawerOpen,
    locale,
  } = useUIStore();
  const t = DICTIONARIES[locale].nav;

  const { data: sessionData } = useQuery<SessionResponse>({
    queryKey: ["session"],
    queryFn: async () => {
      const res = await fetch("/api/auth/session");
      if (!res.ok) throw new Error("Oturum alınamadı");
      return res.json();
    },
  });

  const handleSwitchTenant = async (slug: string, name: string) => {
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ switchTenantSlug: slug }),
      });
      if (!res.ok) throw new Error("Firma değiştirilemedi");
      await queryClient.invalidateQueries();
      toast.success(`Aktif firma değiştirildi: ${name}`, {
        description: "Multi-tenant veri izolasyonu uygulandı.",
      });
    } catch {
      toast.error("Firma değiştirilirken bir hata oluştu.");
    }
  };

  // Public landing, auth, and customer portal pages render without internal CRM chrome
  if (pathname === "/" || pathname === "/login" || pathname === "/register") {
    return <>{children}</>;
  }

  if (pathname.startsWith("/approve/") || pathname.startsWith("/portal/")) {
    return (
      <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
        {children}
      </div>
    );
  }

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    canAccessRoute(sessionData?.user?.role, item.href)
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Ana Navigasyon"
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-card transition-all duration-200 sticky top-0 h-screen shrink-0",
          sidebarCollapsed ? "w-[72px]" : "w-60"
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm shadow-subtle">
              PK
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-foreground truncate">
                  PAKKETCRM
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  Ambalaj SaaS Suite
                </div>
              </div>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "Menüyü genişlet" : "Menüyü daralt"}
            className="h-8 w-8 shrink-0 text-muted-foreground"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Navigation Links with Auto-Hiding OverlayScrollbars */}
        <PakketScroll className="flex-1 min-h-0" autoHide="leave">
          <nav className="space-y-1 p-3">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const label = t[item.key];
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              const linkEl = (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    sidebarCollapsed && "justify-center px-2"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </Link>
              );

              if (sidebarCollapsed) {
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                    <TooltipContent side="right">{label}</TooltipContent>
                  </Tooltip>
                );
              }
              return linkEl;
            })}
          </nav>
        </PakketScroll>

        {/* Tenant Isolation Indicator */}
        {!sidebarCollapsed && (
          <div className="border-t border-border p-3">
            <div className="rounded-md bg-muted/60 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-success shrink-0" />
                <span className="truncate">
                  {sessionData?.user?.tenantName || "Anadolu Ambalaj A.Ş."}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {t.isolatedWorkspace}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 md:px-6 backdrop-blur supports-[backdrop-filter]:bg-card/80">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/dashboard" className="flex md:hidden items-center gap-2 shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-xs">
                PK
              </div>
              <span className="text-sm font-bold tracking-tight">PAKKETCRM</span>
            </Link>

            {/* Command Menu Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Hızlı arama ve komut menüsü"
              className="hidden sm:flex h-9 w-64 lg:w-80 items-center justify-between rounded-md border border-input bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-secondary/60 hover:text-foreground"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                <span>{t.searchPlaceholder}</span>
              </span>
              <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile search button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCommandOpen(true)}
              aria-label="Ara"
              className="sm:hidden h-9 w-9"
            >
              <Search className="h-4 w-4" />
            </Button>

            {/* Multi-Tenant Switcher */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 gap-1.5 max-w-[125px] sm:max-w-none px-2.5">
                  <Building2 className="h-3.5 w-3.5 text-secondary shrink-0" />
                  <span className="truncate text-xs font-medium">
                    {sessionData?.user?.tenantName || "Firma Seç"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>{t.activeTenant}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(sessionData?.tenants || []).map((tenant) => (
                  <DropdownMenuItem
                    key={tenant.id}
                    onClick={() => handleSwitchTenant(tenant.slug, tenant.name)}
                    className="flex items-center justify-between"
                  >
                    <span className="truncate">{tenant.name}</span>
                    {sessionData?.user?.tenantId === tenant.id && (
                      <span className="text-[10px] font-semibold text-brand-success">●</span>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Language Switcher (TR / EN / DE) */}
            <LanguageSwitcher className="hidden sm:inline-flex" />

            {/* Theme Toggle */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                  aria-label={t.themeSwitch}
                  className="h-9 w-9"
                >
                  <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t.themeSwitch}</TooltipContent>
            </Tooltip>

            {/* User Avatar Dropdown -> Role Switch / Logout */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Kullanıcı menüsü"
                  className="hidden lg:flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-3 hover:border-secondary/60 transition-colors"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary/15 text-xs font-semibold text-secondary">
                    {(sessionData?.user?.name || "AY")
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div className="text-xs leading-tight text-left">
                    <div className="font-medium text-foreground">
                      {sessionData?.user?.name || "Ahmet Yılmaz"}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {ROLE_LABELS[sessionData?.user?.role || "ADMIN"] || "Yönetici"}
                    </div>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="text-xs font-semibold text-foreground">
                    {sessionData?.user?.name || "Ahmet Yılmaz"}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {sessionData?.user?.email || "admin@anadoluambalaj.com.tr"}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/login">
                    <Users className="h-3.5 w-3.5" />
                    {t.switchRole}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/register">
                    <UserPlus className="h-3.5 w-3.5" />
                    {t.newCompany}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-brand-danger focus:text-brand-danger"
                  onClick={async () => {
                    await fetch("/api/auth/session", { method: "DELETE" });
                    await queryClient.invalidateQueries();
                    toast.success("Güvenli çıkış yapıldı");
                    router.push("/login");
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.logout}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Body wrapped in ErrorBoundary */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <ErrorBoundary
            FallbackComponent={({ resetErrorBoundary }) => (
              <ErrorState
                title="Bu modülde beklenmeyen bir arayüz hatası oluştu"
                description="Hata izole edildi. Diğer modülleri kullanmaya devam edebilir veya ekranı yenileyebilirsiniz."
                onRetry={resetErrorBoundary}
              />
            )}
          >
            {children}
          </ErrorBoundary>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobil Alt Navigasyon"
        className="fixed bottom-0 left-0 right-0 z-40 flex md:hidden items-center justify-around border-t border-border bg-card/95 px-1 pt-1.5 pb-safe backdrop-blur shadow-elevated"
      >
        {[
          { href: "/dashboard", label: t.mobilePanel, icon: LayoutDashboard },
          { href: "/production", label: t.mobileProd, icon: Factory },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-[11px] font-medium min-w-[60px] transition-colors",
                active ? "text-primary bg-primary/8 font-semibold" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Quick Action Center FAB -> opens Vaul Drawer */}
        <button
          type="button"
          onClick={() => setMobileActionDrawerOpen(true)}
          aria-label="Hızlı işlemler menüsünü aç"
          className="flex h-12 w-12 -mt-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-elevated ring-4 ring-card active:scale-95 transition-transform"
        >
          <Plus className="h-5 w-5" />
        </button>

        <Link
          href="/quotes"
          className={cn(
            "flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-[11px] font-medium min-w-[60px] transition-colors",
            pathname.startsWith("/quotes")
              ? "text-primary bg-primary/8 font-semibold"
              : "text-muted-foreground"
          )}
        >
          <FileText className="h-5 w-5" />
          <span>{t.mobileQuotes}</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileActionDrawerOpen(true)}
          aria-label={t.allModules}
          className="flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-[11px] font-medium min-w-[60px] text-muted-foreground active:text-primary"
        >
          <Menu className="h-5 w-5" />
          <span>{t.mobileMenu}</span>
        </button>
      </nav>

      <CommandMenu />
      <MobileActionDrawer />
    </div>
  );
}

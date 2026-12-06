"use client";

import React, { useEffect, useState } from "react";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { WifiOff } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useUIStore } from "@/store/ui-store";
import { DICTIONARIES, type Locale } from "@/lib/i18n";

function LocaleHydrator() {
  const setLocale = useUIStore((s) => s.setLocale);
  useEffect(() => {
    const saved = localStorage.getItem("pakketcrm_locale") as Locale | null;
    if (saved && ["tr", "en", "de"].includes(saved)) {
      setLocale(saved);
    }
  }, [setLocale]);
  return null;
}

function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const locale = useUIStore((s) => s.locale);
  const t = DICTIONARIES[locale];

  useEffect(() => {
    const updateStatus = () => setIsOffline(!navigator.onLine);
    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-brand-warning px-4 py-2 text-xs font-medium text-brand-text"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>{t.nav.offlineBanner}</span>
    </div>
  );
}

function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Silent fail in unsupported dev environments
      });
    }
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={250}>
          <LocaleHydrator />
          <ServiceWorkerRegistrar />
          <OfflineBanner />
          {children}
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              className: "font-sans text-sm",
            }}
          />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

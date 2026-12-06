"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useUIStore } from "@/store/ui-store";
import { LOCALE_META, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LOCALES: Locale[] = ["tr", "en", "de"];

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale } = useUIStore();

  return (
    <div
      role="group"
      aria-label="Dil seçimi / Language / Sprache"
      className={cn(
        "inline-flex items-center rounded-lg border border-border bg-background p-0.5 text-[11px] font-semibold",
        className
      )}
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 text-muted-foreground hidden sm:block" />
      {LOCALES.map((l) => {
        const active = locale === l;
        return (
          <button
            key={l}
            type="button"
            onClick={() => setLocale(l)}
            title={LOCALE_META[l].label}
            aria-pressed={active}
            className={cn(
              "rounded-md px-2 py-1 transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {LOCALE_META[l].code}
          </button>
        );
      })}
    </div>
  );
}

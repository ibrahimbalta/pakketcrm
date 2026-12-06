"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Command } from "cmdk";
import {
  Cpu,
  Factory,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Moon,
  Package,
  Scissors,
  Search,
  Sun,
  Users,
} from "lucide-react";
import { useUIStore } from "@/store/ui-store";
import { DICTIONARIES } from "@/lib/i18n";

export function CommandMenu() {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const { commandOpen, setCommandOpen, locale } = useUIStore();
  const t = DICTIONARIES[locale].nav;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      }
      if (e.key === "Escape" && commandOpen) {
        setCommandOpen(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [commandOpen, setCommandOpen]);

  if (!commandOpen) return null;

  const navigate = (href: string) => {
    setCommandOpen(false);
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 pt-[14vh] backdrop-blur-[2px]"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-lg border border-border bg-card shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Hızlı Komut Menüsü" className="w-full">
          <div className="flex items-center border-b border-border px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <Command.Input
              autoFocus
              placeholder={t.searchPlaceholder}
              className="flex h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-72 overflow-y-auto scroll-subtle p-2">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
              —
            </Command.Empty>

            <Command.Group
              heading={t.allModules}
              className="px-2 py-1 text-xs font-medium text-muted-foreground"
            >
              <Command.Item
                onSelect={() => navigate("/dashboard")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <LayoutDashboard className="h-4 w-4 text-secondary" />
                <span>{t.dashboard}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/customers")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <Users className="h-4 w-4 text-secondary" />
                <span>{t.customers}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/quotes")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <FileText className="h-4 w-4 text-secondary" />
                <span>{t.quotes}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/orders")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <Package className="h-4 w-4 text-secondary" />
                <span>{t.orders}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/production")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <Factory className="h-4 w-4 text-secondary" />
                <span>{t.production}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/optimization")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <Cpu className="h-4 w-4 text-secondary" />
                <span>{t.optimization}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/approvals")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <FileCheck2 className="h-4 w-4 text-secondary" />
                <span>{t.approvals}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/tooling")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <Scissors className="h-4 w-4 text-secondary" />
                <span>{t.tooling}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => navigate("/files")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                <FolderOpen className="h-4 w-4 text-secondary" />
                <span>{t.files}</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading={t.themeSwitch}
              className="mt-2 px-2 py-1 text-xs font-medium text-muted-foreground"
            >
              <Command.Item
                onSelect={() => {
                  setTheme(resolvedTheme === "dark" ? "light" : "dark");
                  setCommandOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-4 w-4 text-brand-warning" />
                ) : (
                  <Moon className="h-4 w-4 text-secondary" />
                )}
                <span>{t.themeSwitch}</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}

import { create } from "zustand";
import type { Locale } from "@/lib/i18n";

interface UIState {
  locale: Locale;
  sidebarCollapsed: boolean;
  commandOpen: boolean;
  mobileActionDrawerOpen: boolean;
  setLocale: (locale: Locale) => void;
  toggleSidebar: () => void;
  setCommandOpen: (open: boolean) => void;
  setMobileActionDrawerOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  locale: "tr",
  sidebarCollapsed: false,
  commandOpen: false,
  mobileActionDrawerOpen: false,
  setLocale: (locale) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("pakketcrm_locale", locale);
      document.documentElement.lang = locale;
    }
    set({ locale });
  },
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setCommandOpen: (open) => set({ commandOpen: open }),
  setMobileActionDrawerOpen: (open) => set({ mobileActionDrawerOpen: open }),
}));

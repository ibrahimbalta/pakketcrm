export type UserRole = "ADMIN" | "SALES" | "OPERATIONS";

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Yönetici",
  SALES: "Satış Temsilcisi",
  OPERATIONS: "Atölye / Üretim",
};

export function canViewFinancials(role?: string | null): boolean {
  return role === "ADMIN" || role === "SALES";
}

export function canViewProfitability(role?: string | null): boolean {
  return role === "ADMIN";
}

export function canViewSettings(role?: string | null): boolean {
  return role === "ADMIN";
}

export function canAccessRoute(role: string | undefined | null, href: string): boolean {
  const r = role || "ADMIN";
  if (r === "ADMIN") return true;
  if (r === "SALES") {
    return ![
      "/settings",
      "/inventory",
    ].includes(href);
  }
  if (r === "OPERATIONS") {
    return [
      "/production",
      "/optimization",
      "/tooling",
      "/inventory",
      "/approvals",
      "/files",
    ].includes(href);
  }
  return true;
}

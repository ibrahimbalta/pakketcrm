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
  if (!role) return false;
  if (role === "ADMIN") return true;
  if (role === "SALES") {
    return !["/settings", "/inventory"].includes(href);
  }
  if (role === "OPERATIONS") {
    return [
      "/production",
      "/optimization",
      "/tooling",
      "/inventory",
      "/approvals",
      "/files",
    ].includes(href);
  }
  // Fail-closed for any unknown role
  return false;
}

export function hasRole(role: string | undefined | null, allowed: UserRole[]): boolean {
  if (!role) return false;
  return allowed.includes(role as UserRole);
}

import { describe, expect, it, beforeEach } from "vitest";
import {
  DEMO_TENANT_SLUGS,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import {
  canAccessRoute,
  canViewFinancials,
  canViewProfitability,
  canViewSettings,
  hasRole,
} from "@/lib/rbac";
import {
  checkRateLimit,
  resetRateLimits,
  sanitizeCsvCell,
  sanitizeDownloadFilename,
  validateFileMagicBytes,
  validatePasswordStrength,
} from "@/lib/security";

describe("PAKKETCRM Enterprise Security Regression Suite", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  describe("1. Authentication, Password Hashing & Token Tampering", () => {
    it("hashes passwords with unique per-password random salts and verifies timing-safely", () => {
      const h1 = hashPassword("Pakket2026!");
      const h2 = hashPassword("Pakket2026!");
      expect(h1).not.toBe(h2);
      expect(verifyPassword("Pakket2026!", h1)).toBe(true);
      expect(verifyPassword("WrongPass2026!", h1)).toBe(false);
      expect(verifyPassword("Pakket2026!", "malformed-hash")).toBe(false);
    });

    it("rejects tampered session payloads and forged signatures", () => {
      const token = signSessionToken({
        userId: "user-1",
        tenantId: "tenant-a",
        email: "sales@a.com",
        name: "Sales User",
        role: "SALES",
      });

      const verified = verifySessionToken(token);
      expect(verified?.tenantId).toBe("tenant-a");
      expect(verified?.role).toBe("SALES");

      // Attempt privilege escalation by modifying payload without valid HMAC
      const [, sig] = token.split(".");
      const forgedPayload = Buffer.from(
        JSON.stringify({
          userId: "user-1",
          tenantId: "tenant-b",
          email: "sales@a.com",
          name: "Sales User",
          role: "ADMIN",
          exp: Math.floor(Date.now() / 1000) + 3600,
        })
      ).toString("base64url");

      expect(verifySessionToken(`${forgedPayload}.${sig}`)).toBeNull();
      expect(verifySessionToken("invalid.token.parts")).toBeNull();
      expect(verifySessionToken(null)).toBeNull();
    });

    it("enforces strong password complexity policy", () => {
      expect(validatePasswordStrength("1234567").valid).toBe(false);
      expect(validatePasswordStrength("alllowercase1").valid).toBe(false);
      expect(validatePasswordStrength("ALLUPPERCASE1").valid).toBe(false);
      expect(validatePasswordStrength("NoDigitsHere").valid).toBe(false);
      expect(validatePasswordStrength("StrongPass1").valid).toBe(true);
    });
  });

  describe("2. RBAC Fail-Closed Authorization & Tenant Switcher Allowlist", () => {
    it("fails closed for null, undefined, or unknown roles", () => {
      expect(canAccessRoute(null, "/dashboard")).toBe(false);
      expect(canAccessRoute(undefined, "/settings")).toBe(false);
      expect(canAccessRoute("SUPER_HACKER", "/dashboard")).toBe(false);
      expect(hasRole("UNKNOWN", ["ADMIN", "SALES"])).toBe(false);
    });

    it("restricts OPERATIONS role from financial, customer, quote, and settings routes", () => {
      expect(canViewFinancials("OPERATIONS")).toBe(false);
      expect(canViewProfitability("OPERATIONS")).toBe(false);
      expect(canViewProfitability("SALES")).toBe(false);
      expect(canViewSettings("SALES")).toBe(false);
      expect(canAccessRoute("OPERATIONS", "/quotes")).toBe(false);
      expect(canAccessRoute("OPERATIONS", "/customers")).toBe(false);
      expect(canAccessRoute("OPERATIONS", "/settings")).toBe(false);
      expect(canAccessRoute("OPERATIONS", "/production")).toBe(true);
      expect(canAccessRoute("ADMIN", "/settings")).toBe(true);
    });

    it("restricts demo tenant switching strictly to seeded demo slugs", () => {
      expect(DEMO_TENANT_SLUGS.has("anadolu-ambalaj")).toBe(true);
      expect(DEMO_TENANT_SLUGS.has("ege-koli")).toBe(true);
      expect(DEMO_TENANT_SLUGS.has("real-customer-factory-1234")).toBe(false);
    });
  });

  describe("3. Brute-Force Rate Limiting", () => {
    it("blocks requests exceeding threshold within the active window", () => {
      for (let i = 0; i < 5; i++) {
        const res = checkRateLimit("login:1.2.3.4:test@example.com", 5, 60_000);
        expect(res.allowed).toBe(true);
      }
      const blocked = checkRateLimit("login:1.2.3.4:test@example.com", 5, 60_000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
    });
  });

  describe("4. File Upload Magic-Byte Verification & Anti-XSS / Path Traversal", () => {
    it("accepts valid PDF, PNG, JPEG, and WebP file signatures", () => {
      expect(validateFileMagicBytes(Buffer.from("%PDF-1.7\n1 0 obj"), "application/pdf").valid).toBe(true);
      expect(
        validateFileMagicBytes(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
          "image/png"
        ).valid
      ).toBe(true);
      expect(
        validateFileMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70]), "image/jpeg")
          .valid
      ).toBe(true);
      expect(
        validateFileMagicBytes(Buffer.from("RIFF\x24\x00\x00\x00WEBPVP8 "), "image/webp").valid
      ).toBe(true);
    });

    it("rejects spoofed HTML, SVG, or script payloads masquerading as PDF or PNG", () => {
      const htmlAsPdf = validateFileMagicBytes(
        Buffer.from("<html><script>alert(1)</script></html>"),
        "application/pdf"
      );
      expect(htmlAsPdf.valid).toBe(false);

      const svgAsPng = validateFileMagicBytes(
        Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'),
        "image/png"
      );
      expect(svgAsPng.valid).toBe(false);

      const textAsJpeg = validateFileMagicBytes(Buffer.from("hello world 123456"), "image/jpeg");
      expect(textAsJpeg.valid).toBe(false);
    });

    it("sanitizes filenames against path traversal and CRLF header injection", () => {
      const safe = sanitizeDownloadFilename('../../etc/passwd\r\nSet-Cookie: evil=1"test.pdf');
      expect(safe).not.toContain("..");
      expect(safe).not.toContain("\r");
      expect(safe).not.toContain("\n");
      expect(safe).not.toContain('"');
      expect(safe).not.toContain("/");
    });
  });

  describe("5. CSV Formula Injection Protection", () => {
    it("neutralizes DDE/Excel formula prefixes while preserving normal values", () => {
      expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe(`"'=CMD|' /C calc'!A0"`);
      expect(sanitizeCsvCell("+1+2")).toBe(`"'+1+2"`);
      expect(sanitizeCsvCell("-100")).toBe(`"'-100"`);
      expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`);
      expect(sanitizeCsvCell("Anadolu Ambalaj A.Ş.")).toBe(`"Anadolu Ambalaj A.Ş."`);
    });
  });
});

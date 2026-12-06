import { describe, expect, it } from "vitest";
import {
  formatDimensions,
  formatFileSize,
  formatPhoneMask,
  formatTaxNumberMask,
} from "@/lib/utils";
import { customerSchema, orderSchema, quoteSchema } from "@/lib/validations";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import { calculatePackagingCost } from "@/lib/packaging-cost";
import { canAccessRoute, canViewProfitability } from "@/lib/rbac";

describe("PAKKETCRM Formatters & Input Masks", () => {
  it("formats Turkish mobile phone numbers cleanly", () => {
    expect(formatPhoneMask("5324128810")).toBe("+90 (532) 412 88 10");
    expect(formatPhoneMask("+90 533 765 21 90")).toBe("+90 (533) 765 21 90");
  });

  it("masks tax number to max 10 digits", () => {
    expect(formatTaxNumberMask("123-456-789099")).toBe("1234567890");
  });

  it("formats packaging dimensions with unit", () => {
    expect(formatDimensions(400, 300, 250, "mm")).toBe("400 × 300 × 250 mm");
    expect(formatDimensions(35.5, 25, 12, "cm")).toBe("35.5 × 25 × 12 cm");
  });

  it("formats file sizes", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(2 * 1024 * 1024)).toBe("2.00 MB");
  });
});

describe("PAKKETCRM Zod Validation Schemas", () => {
  it("validates a proper customer payload", () => {
    const res = customerSchema.safeParse({
      companyName: "Test Ambalaj A.Ş.",
      contactName: "Ali Veli",
      email: "ali@testambalaj.com",
      phone: "+90 (532) 111 22 33",
      taxNumber: "1234567890",
      sector: "Gıda & İçecek",
      status: "ACTIVE",
    });
    expect(res.success).toBe(true);
  });

  it("rejects invalid customer email and short tax number", () => {
    const res = customerSchema.safeParse({
      companyName: "A",
      contactName: "B",
      email: "invalid-email",
      phone: "123",
      taxNumber: "12345",
      sector: "Gıda & İçecek",
    });
    expect(res.success).toBe(false);
  });

  it("validates quote with decimal packaging dimensions", () => {
    const res = quoteSchema.safeParse({
      customerId: "cust_1",
      title: "Doypack Teklifi",
      validUntil: "2026-12-31",
      deliveryTerms: "10 iş günü",
      paymentTerms: "%50 peşin",
      items: [
        {
          productName: "Doypack 250g",
          category: "Esnek Ambalaj",
          widthMm: 18.5,
          lengthMm: 26.2,
          heightMm: 9,
          dimensionUnit: "cm",
          material: "PET/AL/PE",
          printColors: "CMYK",
          quantity: 5000,
          unitPrice: 6.45,
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  it("validates order payload", () => {
    const res = orderSchema.safeParse({
      customerId: "cust_1",
      title: "Sevkiyat Kolisi",
      totalAmount: 45000,
      quantity: 2000,
      category: "Oluklu Koli",
      dueDate: "2026-12-25",
    });
    expect(res.success).toBe(true);
  });
});

describe("PAKKETCRM Auth & Session Security", () => {
  it("hashes and verifies passwords with scrypt timingSafeEqual", () => {
    const hashed = hashPassword("Pakket2026!");
    expect(hashed).not.toContain("Pakket2026!");
    expect(verifyPassword("Pakket2026!", hashed)).toBe(true);
    expect(verifyPassword("WrongPass!", hashed)).toBe(false);
  });

  it("signs and verifies HMAC session tokens and rejects tampered tokens", () => {
    const token = signSessionToken({
      userId: "u1",
      tenantId: "t1",
      email: "admin@test.com",
      name: "Admin",
      role: "ADMIN",
    });
    const payload = verifySessionToken(token);
    expect(payload?.tenantId).toBe("t1");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });
});

describe("Packaging Cost Calculator & RBAC", () => {
  it("calculates unit cost, sheet yield, and decreasing tiered prices", () => {
    const res = calculatePackagingCost({
      packagingType: "KARTON_KUTU",
      widthMm: 220,
      lengthMm: 160,
      heightMm: 80,
      grammageGsm: 350,
      paperTonPriceTry: 58000,
      printColors: 4,
      surfaceFinish: "MAT_SELEFON",
      toolingFeeTry: 5500,
      wastePercent: 5,
      quantity: 3000,
      targetMarginPercent: 30,
    });
    expect(res.totalUnitCost).toBeGreaterThan(0);
    expect(res.suggestedUnitPrice).toBeGreaterThan(res.totalUnitCost);
    expect(res.piecesPer70x100Sheet).toBeGreaterThanOrEqual(1);
    expect(res.tiers).toHaveLength(3);
    expect(res.tiers[2].unitPrice).toBeLessThan(res.tiers[0].unitPrice);
  });

  it("enforces RBAC route and profitability restrictions for OPERATIONS role", () => {
    expect(canViewProfitability("ADMIN")).toBe(true);
    expect(canViewProfitability("OPERATIONS")).toBe(false);
    expect(canAccessRoute("OPERATIONS", "/production")).toBe(true);
    expect(canAccessRoute("OPERATIONS", "/settings")).toBe(false);
    expect(canAccessRoute("OPERATIONS", "/quotes")).toBe(false);
  });
});

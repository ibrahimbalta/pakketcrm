// @vitest-environment node
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";

describe("Multi-Tenant Data Isolation (SQLite / Prisma)", () => {
  it("keeps customers and orders strictly isolated between tenants", async () => {
    const t1 = await prisma.tenant.findUnique({ where: { slug: "anadolu-ambalaj" } });
    const t2 = await prisma.tenant.findUnique({ where: { slug: "marmara-paketleme" } });

    expect(t1).not.toBeNull();
    expect(t2).not.toBeNull();

    const t1Customers = await prisma.customer.findMany({ where: { tenantId: t1!.id } });
    const t2Customers = await prisma.customer.findMany({ where: { tenantId: t2!.id } });

    expect(t1Customers.length).toBeGreaterThan(0);
    expect(t2Customers.length).toBeGreaterThan(0);

    // Ensure zero overlap between tenant 1 and tenant 2 customer IDs
    const t1Ids = new Set(t1Customers.map((c) => c.id));
    for (const c of t2Customers) {
      expect(t1Ids.has(c.id)).toBe(false);
    }

    // Attempting to fetch a Tenant 2 customer scoped by Tenant 1 ID must return null
    const crossTenantLookup = await prisma.customer.findFirst({
      where: { id: t2Customers[0].id, tenantId: t1!.id },
    });
    expect(crossTenantLookup).toBeNull();
  });

  it("seeds packaging operations data (tooling, proofs, samples, production stages)", async () => {
    const t1 = await prisma.tenant.findUnique({ where: { slug: "anadolu-ambalaj" } });
    expect(t1).not.toBeNull();

    const [toolings, proofs, samples, orders] = await Promise.all([
      prisma.dieTooling.findMany({ where: { tenantId: t1!.id } }),
      prisma.artworkProof.findMany({ where: { tenantId: t1!.id } }),
      prisma.sampleRequest.findMany({ where: { tenantId: t1!.id } }),
      prisma.order.findMany({ where: { tenantId: t1!.id } }),
    ]);

    expect(toolings.length).toBeGreaterThanOrEqual(3);
    expect(proofs.length).toBeGreaterThanOrEqual(2);
    expect(samples.length).toBeGreaterThanOrEqual(2);
    expect(orders.some((o) => o.shippedQuantity > 0 && o.shippedQuantity < o.quantity)).toBe(true);
  });
});

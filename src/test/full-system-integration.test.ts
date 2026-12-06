// @vitest-environment node
import { describe, expect, it } from "vitest";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

describe("PAKKETCRM Full Database Structure & Relations Verification", () => {
  it("verifies all 12 Prisma tables and their relational graphs on seeded data", async () => {
    const tenant = await prisma.tenant.findUnique({
      where: { slug: "anadolu-ambalaj" },
      include: {
        users: true,
        customers: true,
        products: true,
        quotes: { include: { items: true, customer: true } },
        orders: { include: { customer: true, quote: true, dieTooling: true } },
        dieToolings: { include: { customer: true, orders: true } },
        artworkProofs: { include: { customer: true, order: true, quote: true } },
        sampleRequests: { include: { customer: true, quote: true } },
        rawMaterials: true,
      },
    });

    expect(tenant).not.toBeNull();
    expect(tenant!.users.length).toBeGreaterThanOrEqual(3); // ADMIN, SALES, OPERATIONS
    expect(tenant!.customers.length).toBeGreaterThanOrEqual(10);
    expect(tenant!.products.length).toBeGreaterThanOrEqual(5);
    expect(tenant!.quotes.length).toBeGreaterThanOrEqual(8);
    expect(tenant!.quotes.every((q) => q.items.length > 0 && q.customer.tenantId === tenant!.id)).toBe(true);
    expect(tenant!.orders.length).toBeGreaterThanOrEqual(10);
    expect(tenant!.orders.some((o) => o.quote !== null)).toBe(true);
    expect(tenant!.orders.some((o) => o.dieTooling !== null)).toBe(true);
    expect(tenant!.dieToolings.length).toBeGreaterThanOrEqual(5);
    expect(tenant!.artworkProofs.length).toBeGreaterThanOrEqual(3);
    expect(tenant!.sampleRequests.length).toBeGreaterThanOrEqual(3);
    expect(tenant!.rawMaterials.length).toBeGreaterThanOrEqual(5);
  });

  it("executes a full end-to-end relational CRUD lifecycle and cleans up via cascade", async () => {
    const tenant = await prisma.tenant.findUniqueOrThrow({
      where: { slug: "anadolu-ambalaj" },
    });

    const suffix = crypto.randomBytes(4).toString("hex");

    // 1. Create Customer
    const customer = await prisma.customer.create({
      data: {
        tenantId: tenant.id,
        companyName: `Entegrasyon Test Ambalaj ${suffix}`,
        contactName: "Test Yetkili",
        email: `test-${suffix}@example.com`,
        phone: "+90 (532) 000 00 00",
        sector: "Gıda & İçecek",
        portalToken: `portal-${suffix}`,
      },
    });

    // 2. Create DieTooling linked to Customer
    const tooling = await prisma.dieTooling.create({
      data: {
        tenantId: tenant.id,
        customerId: customer.id,
        code: `BCK-TEST-${suffix}`,
        type: "BICAK",
        name: "Test Koli Bıçağı",
        widthMm: 300,
        lengthMm: 200,
        heightMm: 150,
        shelfLocation: "Raf T-99",
      },
    });

    // 3. Create Quote with QuoteItems linked to Customer
    const quote = await prisma.quote.create({
      data: {
        tenantId: tenant.id,
        quoteNumber: `TKL-TEST-${suffix}`,
        customerId: customer.id,
        title: "Test Kademeli Teklif",
        subtotal: 25000,
        toolingFee: 5000,
        taxRate: 20,
        taxAmount: 5000,
        totalAmount: 30000,
        validUntil: new Date(Date.now() + 86400000 * 14),
        items: {
          create: [
            {
              productName: "Test Dopel Koli",
              category: "Oluklu Koli",
              widthMm: 300,
              lengthMm: 200,
              heightMm: 150,
              dimensionUnit: "mm",
              material: "BC Kraft",
              quantity: 1000,
              unitPrice: 20,
              lineTotal: 20000,
            },
          ],
        },
      },
      include: { items: true },
    });
    expect(quote.items).toHaveLength(1);

    // 4. Create Order linked to Customer + Quote + DieTooling
    const order = await prisma.order.create({
      data: {
        tenantId: tenant.id,
        orderNumber: `SIP-TEST-${suffix}`,
        customerId: customer.id,
        quoteId: quote.id,
        dieToolingId: tooling.id,
        title: "Test Üretim Siparişi",
        status: "IN_PRODUCTION",
        productionStage: "BASKI",
        totalAmount: 30000,
        estimatedCost: 19500,
        quantity: 1000,
        shippedQuantity: 400,
        wasteRate: 2.0,
        dueDate: new Date(Date.now() + 86400000 * 10),
      },
      include: { customer: true, quote: true, dieTooling: true },
    });
    expect(order.customer.id).toBe(customer.id);
    expect(order.quote?.id).toBe(quote.id);
    expect(order.dieTooling?.id).toBe(tooling.id);

    // 5. Create ArtworkProof & SampleRequest linked to Customer/Order/Quote
    const proof = await prisma.artworkProof.create({
      data: {
        tenantId: tenant.id,
        customerId: customer.id,
        orderId: order.id,
        quoteId: quote.id,
        title: "Test Baskı Onayı",
        approvalToken: `tok-${suffix}`,
        dimensionsText: "300 × 200 × 150 mm",
        printSpecs: "CMYK",
      },
    });

    const sample = await prisma.sampleRequest.create({
      data: {
        tenantId: tenant.id,
        customerId: customer.id,
        quoteId: quote.id,
        sampleNumber: `NUM-TEST-${suffix}`,
        title: "Test Kesim Numunesi",
        dimensionsText: "300 × 200 × 150 mm",
        followUpDate: new Date(Date.now() + 86400000 * 3),
      },
    });

    expect(proof.orderId).toBe(order.id);
    expect(sample.quoteId).toBe(quote.id);

    // 6. Delete Customer -> Cascade cleans up Tooling, Quote, QuoteItems, Order, Proof, Sample
    await prisma.customer.delete({ where: { id: customer.id } });

    const [deletedOrder, deletedQuote, deletedTooling, deletedProof, deletedSample] =
      await Promise.all([
        prisma.order.findUnique({ where: { id: order.id } }),
        prisma.quote.findUnique({ where: { id: quote.id } }),
        prisma.dieTooling.findUnique({ where: { id: tooling.id } }),
        prisma.artworkProof.findUnique({ where: { id: proof.id } }),
        prisma.sampleRequest.findUnique({ where: { id: sample.id } }),
      ]);

    expect(deletedOrder).toBeNull();
    expect(deletedQuote).toBeNull();
    expect(deletedTooling).toBeNull();
    expect(deletedProof).toBeNull();
    expect(deletedSample).toBeNull();
  });
});

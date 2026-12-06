import { NextResponse } from "next/server";
import { format, startOfMonth, subMonths } from "date-fns";
import { tr } from "date-fns/locale";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials, canViewProfitability } from "@/lib/rbac";

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Beklemede",
  IN_PRODUCTION: "Üretimde",
  QUALITY_CHECK: "Kalite Kontrol",
  SHIPPED: "Kargoda",
  DELIVERED: "Teslim Edildi",
  CANCELLED: "İptal",
};

const QUOTE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Taslak",
  SENT: "Gönderildi",
  ACCEPTED: "Onaylandı",
  REJECTED: "Reddedildi",
  EXPIRED: "Süresi Doldu",
};

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Yönetici özetine erişim yetkiniz yok" }, { status: 403 });
    }

    const { tenantId } = session;

    const [customers, quotes, orders, pendingProofsCount, overdueSamplesCount] = await Promise.all([
      prisma.customer.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.quote.findMany({
        where: { tenantId },
        include: { customer: { select: { companyName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: { tenantId },
        include: { customer: { select: { companyName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.artworkProof.count({
        where: { tenantId, status: "PENDING_APPROVAL" },
      }),
      prisma.sampleRequest.count({
        where: {
          tenantId,
          status: { notIn: ["APPROVED", "REVISION"] },
          followUpDate: { lt: new Date() },
        },
      }),
    ]);

    // Last 6 months buckets
    const now = new Date();
    const monthBuckets = Array.from({ length: 6 }, (_, i) => {
      const date = startOfMonth(subMonths(now, 5 - i));
      return {
        key: format(date, "yyyy-MM"),
        month: format(date, "MMM yy", { locale: tr }),
        sales: 0,
        orderCount: 0,
        newCustomers: 0,
        quotesSent: 0,
        quotesAccepted: 0,
      };
    });

    const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));

    for (const order of orders) {
      if (order.status === "CANCELLED") continue;
      const key = format(new Date(order.createdAt), "yyyy-MM");
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.sales += order.totalAmount;
        bucket.orderCount += 1;
      }
    }

    for (const customer of customers) {
      const key = format(new Date(customer.createdAt), "yyyy-MM");
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.newCustomers += 1;
      }
    }

    for (const quote of quotes) {
      const key = format(new Date(quote.createdAt), "yyyy-MM");
      const bucket = bucketMap.get(key);
      if (bucket) {
        if (quote.status !== "DRAFT") bucket.quotesSent += 1;
        if (quote.status === "ACCEPTED") bucket.quotesAccepted += 1;
      }
    }

    // Order statuses distribution
    const orderStatusCounts = new Map<string, { status: string; label: string; count: number; amount: number }>();
    for (const [status, label] of Object.entries(ORDER_STATUS_LABELS)) {
      orderStatusCounts.set(status, { status, label, count: 0, amount: 0 });
    }
    for (const order of orders) {
      const entry = orderStatusCounts.get(order.status);
      if (entry) {
        entry.count += 1;
        entry.amount += order.totalAmount;
      }
    }

    // Quote statuses distribution
    const quoteStatusCounts = new Map<string, { status: string; label: string; count: number; amount: number }>();
    for (const [status, label] of Object.entries(QUOTE_STATUS_LABELS)) {
      quoteStatusCounts.set(status, { status, label, count: 0, amount: 0 });
    }
    for (const quote of quotes) {
      const entry = quoteStatusCounts.get(quote.status);
      if (entry) {
        entry.count += 1;
        entry.amount += quote.totalAmount;
      }
    }

    // Category distribution
    const categoryMap = new Map<string, { category: string; revenue: number; orders: number }>();
    for (const order of orders) {
      if (order.status === "CANCELLED") continue;
      const existing = categoryMap.get(order.category) ?? {
        category: order.category,
        revenue: 0,
        orders: 0,
      };
      existing.revenue += order.totalAmount;
      existing.orders += 1;
      categoryMap.set(order.category, existing);
    }

    // KPIs
    const validOrders = orders.filter((o) => o.status !== "CANCELLED");
    const totalRevenue = validOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const activeOrdersCount = orders.filter((o) =>
      ["PENDING", "IN_PRODUCTION", "QUALITY_CHECK", "SHIPPED"].includes(o.status)
    ).length;

    const decidedQuotes = quotes.filter((q) =>
      ["SENT", "ACCEPTED", "REJECTED", "EXPIRED"].includes(q.status)
    );
    const acceptedQuotes = quotes.filter((q) => q.status === "ACCEPTED");
    const conversionRate =
      decidedQuotes.length > 0
        ? Math.round((acceptedQuotes.length / decidedQuotes.length) * 100)
        : 0;

    const activeCustomersCount = customers.filter((c) => c.status === "ACTIVE").length;

    // Cumulative customer acquisition series
    let runningCustomers = Math.max(
      0,
      customers.length - monthBuckets.reduce((sum, b) => sum + b.newCustomers, 0)
    );
    const customerAcquisition = monthBuckets.map((b) => {
      runningCustomers += b.newCustomers;
      return {
        month: b.month,
        yeni: b.newCustomers,
        toplam: runningCustomers,
      };
    });

    // Monthly quote conversion rate
    const quoteConversionSeries = monthBuckets.map((b) => ({
      month: b.month,
      gonderilen: b.quotesSent,
      onaylanan: b.quotesAccepted,
      oran: b.quotesSent > 0 ? Math.round((b.quotesAccepted / b.quotesSent) * 100) : 0,
    }));

    // Profitability & average waste rate
    const ordersWithCost = validOrders.filter((o) => o.estimatedCost > 0);
    const totalCost = ordersWithCost.reduce((sum, o) => sum + o.estimatedCost, 0);
    const totalRevWithCost = ordersWithCost.reduce((sum, o) => sum + o.totalAmount, 0);
    const netMarginPct =
      totalRevWithCost > 0
        ? Math.round(((totalRevWithCost - totalCost) / totalRevWithCost) * 100)
        : 0;
    const ordersWithWaste = validOrders.filter((o) => o.wasteRate > 0);
    const avgWasteRate =
      ordersWithWaste.length > 0
        ? +(
            ordersWithWaste.reduce((sum, o) => sum + o.wasteRate, 0) / ordersWithWaste.length
          ).toFixed(1)
        : 0;

    // Re-order reminders (active customers approaching or past their reorder cycle)
    const nowMs = Date.now();
    const reorderAlerts = customers
      .filter((c) => c.status === "ACTIVE" && c.lastOrderDate && c.reorderCycleDays)
      .map((c) => {
        const daysSince = Math.floor(
          (nowMs - new Date(c.lastOrderDate!).getTime()) / (1000 * 60 * 60 * 24)
        );
        const daysUntilDue = (c.reorderCycleDays || 45) - daysSince;
        return {
          id: c.id,
          companyName: c.companyName,
          contactName: c.contactName,
          daysSince,
          reorderCycleDays: c.reorderCycleDays || 45,
          daysUntilDue,
        };
      })
      .filter((a) => a.daysUntilDue <= 7)
      .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

    // Overdue / risk accounts
    const riskAccounts = customers
      .filter((c) => c.overdueBalance > 0)
      .map((c) => ({
        id: c.id,
        companyName: c.companyName,
        overdueBalance: c.overdueBalance,
        creditLimit: c.creditLimit || 0,
      }))
      .sort((a, b) => b.overdueBalance - a.overdueBalance);

    return NextResponse.json({
      kpis: {
        totalRevenue,
        activeOrdersCount,
        totalOrdersCount: validOrders.length,
        conversionRate,
        acceptedQuotesCount: acceptedQuotes.length,
        totalQuotesCount: quotes.length,
        activeCustomersCount,
        totalCustomersCount: customers.length,
        netMarginPct: canViewProfitability(session.role) ? netMarginPct : 0,
        avgWasteRate,
        pendingProofsCount,
        overdueSamplesCount,
      },
      reorderAlerts,
      riskAccounts,
      monthlySales: monthBuckets.map((b) => ({
        month: b.month,
        satis: Math.round(b.sales),
        siparis: b.orderCount,
      })),
      quoteConversion: quoteConversionSeries,
      quoteStatuses: Array.from(quoteStatusCounts.values()),
      orderStatuses: Array.from(orderStatusCounts.values()).filter((s) => s.count > 0),
      customerAcquisition,
      categoryDistribution: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue),
      recentOrders: orders.slice(0, 5),
      recentQuotes: quotes.slice(0, 5),
    });
  } catch (error) {
    console.error("[DASHBOARD_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Dashboard verileri yüklenemedi" }, { status: 500 });
  }
}

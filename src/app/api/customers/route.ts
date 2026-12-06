import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { customerSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Müşteri listesine erişim yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";

    const customers = await prisma.customer.findMany({
      where: {
        tenantId: session.tenantId,
        ...(status && status !== "ALL" ? { status } : {}),
        ...(search
          ? {
              OR: [
                { companyName: { contains: search } },
                { contactName: { contains: search } },
                { email: { contains: search } },
                { city: { contains: search } },
                { sector: { contains: search } },
              ],
            }
          : {}),
      },
      include: {
        _count: {
          select: { quotes: true, orders: true, attachments: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 250,
    });

    return NextResponse.json({ customers });
  } catch (error) {
    console.error("[CUSTOMERS_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Müşteriler alınamadı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Müşteri oluşturma yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = customerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Form doğrulama hatası", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.create({
      data: {
        ...parsed.data,
        tenantId: session.tenantId,
      },
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    console.error("[CUSTOMERS_POST]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Müşteri oluşturulamadı" }, { status: 500 });
  }
}

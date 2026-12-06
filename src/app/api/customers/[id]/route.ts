import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { customerSchema } from "@/lib/validations";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }
    const { id } = await context.params;

    const customer = await prisma.customer.findFirst({
      where: { id, tenantId: session.tenantId },
      include: {
        quotes: { orderBy: { createdAt: "desc" }, take: 10 },
        orders: { orderBy: { createdAt: "desc" }, take: 10 },
        attachments: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "Müşteri bulunamadı" }, { status: 404 });
    }

    return NextResponse.json({ customer });
  } catch (error) {
    console.error("[CUSTOMER_GET]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Müşteri bilgisi alınamadı" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }
    const { id } = await context.params;

    const existing = await prisma.customer.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Müşteri bulunamadı" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = customerSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Form doğrulama hatası", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updated = await prisma.customer.update({
      where: { id: existing.id },
      data: parsed.data,
    });

    return NextResponse.json({ customer: updated });
  } catch (error) {
    console.error("[CUSTOMER_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Müşteri güncellenemedi" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }
    const { id } = await context.params;

    const existing = await prisma.customer.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Müşteri bulunamadı" }, { status: 404 });
    }

    await prisma.customer.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[CUSTOMER_DELETE]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Müşteri silinemedi" }, { status: 500 });
  }
}

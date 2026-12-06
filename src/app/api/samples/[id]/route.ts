import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const samplePatchSchema = z.object({
  status: z.enum(["PREPARING", "SHIPPED", "DELIVERED", "APPROVED", "REVISION"]),
  trackingCode: z.string().max(60).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    const { id } = await context.params;

    const existing = await prisma.sampleRequest.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) return NextResponse.json({ error: "Numune bulunamadı" }, { status: 404 });

    const body = await req.json();
    const parsed = samplePatchSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Geçersiz durum" }, { status: 400 });

    const updated = await prisma.sampleRequest.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.status === "SHIPPED" && !existing.sentAt ? { sentAt: new Date() } : {}),
        ...(parsed.data.trackingCode !== undefined
          ? { trackingCode: parsed.data.trackingCode || null }
          : {}),
      },
    });

    return NextResponse.json({ sample: updated });
  } catch (error) {
    console.error("[SAMPLE_PATCH]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Güncellenemedi" }, { status: 500 });
  }
}

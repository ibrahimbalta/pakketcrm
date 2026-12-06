import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

function csvCell(val: string | number | null | undefined): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const toolings = await prisma.dieTooling.findMany({
      where: { tenantId: session.tenantId },
      include: { customer: { select: { companyName: true } } },
      orderBy: { code: "asc" },
    });

    const headers = [
      "Kalıp Kodu",
      "Tür",
      "Müşteri",
      "Tanım",
      "En (mm)",
      "Boy (mm)",
      "Yükseklik (mm)",
      "Raf Konumu",
      "Kullanım",
      "Durum",
    ];

    const rows = toolings.map((t) =>
      [
        t.code,
        t.type,
        t.customer.companyName,
        t.name,
        t.widthMm,
        t.lengthMm,
        t.heightMm,
        t.shelfLocation,
        t.usageCount,
        t.status,
      ]
        .map(csvCell)
        .join(";")
    );

    const csv = `\uFEFF${headers.map(csvCell).join(";")}\r\n${rows.join("\r\n")}`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="pakketcrm-bicak-klise.csv"`,
      },
    });
  } catch (error) {
    console.error("[TOOLING_EXPORT]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Dışa aktarma başarısız" }, { status: 500 });
  }
}

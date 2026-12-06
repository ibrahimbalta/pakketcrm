import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { sanitizeCsvCell as csvCell } from "@/lib/security";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Müşteri listesi dışa aktarma yetkiniz yok" }, { status: 403 });
    }

    const customers = await prisma.customer.findMany({
      where: { tenantId: session.tenantId },
      orderBy: { createdAt: "desc" },
    });

    const headers = [
      "Firma Adı",
      "Yetkili",
      "E-Posta",
      "Telefon",
      "Vergi No",
      "Vergi Dairesi",
      "Şehir",
      "Sektör",
      "Durum",
      "Notlar",
    ];

    const rows = customers.map((c) =>
      [
        c.companyName,
        c.contactName,
        c.email,
        c.phone,
        c.taxNumber,
        c.taxOffice,
        c.city,
        c.sector,
        c.status,
        c.notes,
      ]
        .map(csvCell)
        .join(";")
    );

    // UTF-8 BOM + semicolon delimiter for seamless Turkish Excel opening
    const csv = `\uFEFF${headers.map(csvCell).join(";")}\r\n${rows.join("\r\n")}`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="pakketcrm-musteriler.csv"`,
      },
    });
  } catch (error) {
    console.error("[CUSTOMERS_EXPORT]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Dışa aktarma başarısız" }, { status: 500 });
  }
}

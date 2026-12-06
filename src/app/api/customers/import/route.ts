import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canViewFinancials } from "@/lib/rbac";
import { customerSchema } from "@/lib/validations";

const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB

function parseCsvLines(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, "").trim();
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const delimiter = lines[0].includes(";") ? ";" : ",";
  return lines.map((line) =>
    line
      .split(delimiter)
      .map((cell) => cell.trim().replace(/^"|"$/g, "").replace(/""/g, '"'))
  );
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    if (!canViewFinancials(session.role)) {
      return NextResponse.json({ error: "Toplu müşteri aktarma yetkiniz yok" }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "CSV dosyası bulunamadı" }, { status: 400 });
    }
    if (file.size > MAX_CSV_BYTES) {
      return NextResponse.json({ error: "CSV dosyası en fazla 2 MB olabilir" }, { status: 400 });
    }

    const text = await file.text();
    const rows = parseCsvLines(text);
    if (rows.length < 2) {
      return NextResponse.json(
        { error: "Dosyada başlık satırı dışında en az 1 müşteri satırı olmalıdır" },
        { status: 400 }
      );
    }

    let imported = 0;
    let skipped = 0;

    // Expected columns: Firma Adı; Yetkili; E-Posta; Telefon; Vergi No; Vergi Dairesi; Şehir; Sektör
    for (const cols of rows.slice(1, 501)) {
      const candidate = {
        companyName: cols[0] || "",
        contactName: cols[1] || "Yetkili",
        email: cols[2] || "",
        phone: cols[3] || "",
        taxNumber: (cols[4] || "").replace(/\D/g, "").slice(0, 11),
        taxOffice: cols[5] || "",
        city: cols[6] || "İstanbul",
        sector: cols[7] || "Gıda & İçecek",
        status: "ACTIVE" as const,
      };

      const parsed = customerSchema.safeParse(candidate);
      if (!parsed.success) {
        skipped += 1;
        continue;
      }

      const exists = await prisma.customer.findFirst({
        where: { tenantId: session.tenantId, email: parsed.data.email },
      });
      if (exists) {
        skipped += 1;
        continue;
      }

      await prisma.customer.create({
        data: {
          ...parsed.data,
          tenantId: session.tenantId,
        },
      });
      imported += 1;
    }

    return NextResponse.json({ imported, skipped });
  } catch (error) {
    console.error("[CUSTOMERS_IMPORT]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "İçe aktarma başarısız" }, { status: 500 });
  }
}

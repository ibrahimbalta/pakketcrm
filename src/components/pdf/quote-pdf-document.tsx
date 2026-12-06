import React from "react";
import fs from "fs";
import path from "path";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Svg,
  Rect,
  Path,
} from "@react-pdf/renderer";

// Register a UTF-8 Turkish-capable TTF font if available on host OS
let REGISTERED_FONT = "Helvetica";
const candidateFonts = [
  {
    name: "SegoeUI",
    regular: "C:\\Windows\\Fonts\\segoeui.ttf",
    bold: "C:\\Windows\\Fonts\\segoeuib.ttf",
  },
  {
    name: "ArialTR",
    regular: "C:\\Windows\\Fonts\\arial.ttf",
    bold: "C:\\Windows\\Fonts\\arialbd.ttf",
  },
  {
    name: "DejaVuSans",
    regular: "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    bold: "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  },
];

for (const candidate of candidateFonts) {
  if (fs.existsSync(candidate.regular) && fs.existsSync(candidate.bold)) {
    try {
      Font.register({
        family: candidate.name,
        fonts: [
          { src: path.resolve(candidate.regular), fontWeight: "normal" },
          { src: path.resolve(candidate.bold), fontWeight: "bold" },
        ],
      });
      REGISTERED_FONT = candidate.name;
      break;
    } catch {
      // fallback to Helvetica
    }
  }
}

const styles = StyleSheet.create({
  page: {
    fontFamily: REGISTERED_FONT,
    fontSize: 9.5,
    color: "#172033",
    padding: 36,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 2,
    borderBottomColor: "#17365D",
    paddingBottom: 16,
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#17365D",
  },
  brandSub: {
    fontSize: 8.5,
    color: "#68758A",
    marginTop: 2,
  },
  quoteMeta: {
    alignItems: "flex-end",
  },
  quoteBadge: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#2878C8",
    marginBottom: 4,
  },
  metaText: {
    fontSize: 8.5,
    color: "#68758A",
    marginBottom: 2,
  },
  infoGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 20,
  },
  infoCard: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    borderRadius: 6,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardLabel: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#2878C8",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 10.5,
    fontWeight: "bold",
    color: "#172033",
    marginBottom: 3,
  },
  cardLine: {
    fontSize: 8.5,
    color: "#475569",
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#17365D",
    marginBottom: 8,
  },
  table: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 18,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#17365D",
    color: "#FFFFFF",
    paddingVertical: 7,
    paddingHorizontal: 8,
    fontSize: 8,
    fontWeight: "bold",
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: "#F8FAFC",
  },
  colProduct: { width: "28%" },
  colDims: { width: "17%" },
  colSpec: { width: "21%" },
  colQty: { width: "10%", textAlign: "right" },
  colUnit: { width: "11%", textAlign: "right" },
  colTotal: { width: "13%", textAlign: "right" },
  totalsWrapper: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 20,
  },
  totalsBox: {
    width: 230,
    backgroundColor: "#F5F7FA",
    borderRadius: 6,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
    fontSize: 9,
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#CBD5E1",
    paddingTop: 7,
    marginTop: 4,
    fontSize: 11,
    fontWeight: "bold",
    color: "#17365D",
  },
  termsBox: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 6,
    padding: 12,
    marginBottom: 24,
  },
  termLine: {
    fontSize: 8.5,
    color: "#475569",
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 36,
    right: 36,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#68758A",
  },
});

function fmtTRY(n: number): string {
  return `${new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)} TL`;
}

export interface QuotePdfData {
  quoteNumber: string;
  title: string;
  createdAt: string;
  validUntil: string;
  subtotal: number;
  toolingFee?: number;
  isRepeatOrder?: boolean;
  tierOptions?: Array<{ quantity: number; unitPrice: number; total: number }>;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  deliveryTerms: string;
  paymentTerms: string;
  notes?: string | null;
  tenant: {
    name: string;
    taxNumber: string;
    taxOffice: string;
    phone: string;
    email: string;
    address: string;
  };
  customer: {
    companyName: string;
    contactName: string;
    email: string;
    phone: string;
    taxNumber?: string | null;
    taxOffice?: string | null;
    address?: string | null;
    city?: string | null;
  };
  items: Array<{
    productName: string;
    category: string;
    widthMm: number;
    lengthMm: number;
    heightMm: number;
    dimensionUnit: string;
    material: string;
    printColors: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

export function QuotePdfDocument({ data }: { data: QuotePdfData }) {
  return (
    <Document title={`Teklif ${data.quoteNumber}`} author={data.tenant.name}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Svg width="34" height="34" viewBox="0 0 36 36">
              <Rect width="36" height="36" rx="8" fill="#17365D" />
              <Path d="M18 7L28 12.5V23.5L18 29L8 23.5V12.5L18 7Z" fill="#2878C8" />
              <Path d="M18 7L28 12.5L18 18L8 12.5L18 7Z" fill="#FFFFFF" />
            </Svg>
            <View>
              <Text style={styles.brandName}>{data.tenant.name}</Text>
              <Text style={styles.brandSub}>PAKKETCRM Kurumsal Ambalaj Teklifi</Text>
            </View>
          </View>

          <View style={styles.quoteMeta}>
            <Text style={styles.quoteBadge}>{data.quoteNumber}</Text>
            <Text style={styles.metaText}>Tarih: {data.createdAt}</Text>
            <Text style={styles.metaText}>Geçerlilik: {data.validUntil}</Text>
          </View>
        </View>

        {/* Supplier & Customer Cards */}
        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <Text style={styles.cardLabel}>Tedarikçi Firma</Text>
            <Text style={styles.cardTitle}>{data.tenant.name}</Text>
            <Text style={styles.cardLine}>{data.tenant.address}</Text>
            <Text style={styles.cardLine}>
              VD: {data.tenant.taxOffice} / VN: {data.tenant.taxNumber}
            </Text>
            <Text style={styles.cardLine}>
              {data.tenant.phone} • {data.tenant.email}
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.cardLabel}>Müşteri Bilgileri</Text>
            <Text style={styles.cardTitle}>{data.customer.companyName}</Text>
            <Text style={styles.cardLine}>Yetkili: {data.customer.contactName}</Text>
            {data.customer.address ? (
              <Text style={styles.cardLine}>
                {data.customer.address} {data.customer.city ? `/ ${data.customer.city}` : ""}
              </Text>
            ) : null}
            {data.customer.taxNumber ? (
              <Text style={styles.cardLine}>
                VD: {data.customer.taxOffice || "-"} / VN: {data.customer.taxNumber}
              </Text>
            ) : null}
            <Text style={styles.cardLine}>
              {data.customer.phone} • {data.customer.email}
            </Text>
          </View>
        </View>

        {/* Title */}
        <Text style={styles.sectionTitle}>Teklif Konusu: {data.title}</Text>

        {/* Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colProduct}>Ürün & Kategori</Text>
            <Text style={styles.colDims}>Ölçüler (E×B×Y)</Text>
            <Text style={styles.colSpec}>Malzeme & Baskı</Text>
            <Text style={styles.colQty}>Adet</Text>
            <Text style={styles.colUnit}>Birim</Text>
            <Text style={styles.colTotal}>Tutar</Text>
          </View>

          {data.items.map((item, idx) => (
            <View
              key={idx}
              style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
            >
              <View style={styles.colProduct}>
                <Text style={{ fontWeight: "bold", fontSize: 8.5 }}>{item.productName}</Text>
                <Text style={{ fontSize: 7.5, color: "#68758A" }}>{item.category}</Text>
              </View>
              <Text style={[styles.colDims, { fontSize: 8.5 }]}>
                {item.widthMm} × {item.lengthMm} × {item.heightMm} {item.dimensionUnit}
              </Text>
              <View style={styles.colSpec}>
                <Text style={{ fontSize: 8 }}>{item.material}</Text>
                <Text style={{ fontSize: 7.5, color: "#68758A" }}>{item.printColors}</Text>
              </View>
              <Text style={[styles.colQty, { fontSize: 8.5 }]}>
                {new Intl.NumberFormat("tr-TR").format(item.quantity)}
              </Text>
              <Text style={[styles.colUnit, { fontSize: 8.5 }]}>{fmtTRY(item.unitPrice)}</Text>
              <Text style={[styles.colTotal, { fontSize: 8.5, fontWeight: "bold" }]}>
                {fmtTRY(item.lineTotal)}
              </Text>
            </View>
          ))}
        </View>

        {/* Optional Tiered Volume Pricing */}
        {data.tierOptions && data.tierOptions.length > 0 ? (
          <View style={styles.termsBox}>
            <Text style={[styles.cardLabel, { marginBottom: 6 }]}>
              Kademeli Tiraj Fiyat Alternatifleri (KDV Hariç)
            </Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              {data.tierOptions.map((tier, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    backgroundColor: "#F5F7FA",
                    padding: 8,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: "#E2E8F0",
                  }}
                >
                  <Text style={{ fontSize: 8.5, fontWeight: "bold", color: "#17365D" }}>
                    {new Intl.NumberFormat("tr-TR").format(tier.quantity)} Adet
                  </Text>
                  <Text style={{ fontSize: 8, color: "#475569", marginTop: 2 }}>
                    Birim: {fmtTRY(tier.unitPrice)}
                  </Text>
                  <Text style={{ fontSize: 8.5, fontWeight: "bold", color: "#2878C8", marginTop: 2 }}>
                    Toplam: {fmtTRY(tier.total)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Totals */}
        <View style={styles.totalsWrapper}>
          <View style={styles.totalsBox}>
            {data.isRepeatOrder ? (
              <View style={styles.totalRow}>
                <Text style={{ color: "#16A36A" }}>Bıçak / Klişe (Tekrar Sipariş)</Text>
                <Text style={{ color: "#16A36A" }}>0,00 TL</Text>
              </View>
            ) : data.toolingFee && data.toolingFee > 0 ? (
              <View style={styles.totalRow}>
                <Text style={{ color: "#68758A" }}>Bıçak / Klişe Bedeli</Text>
                <Text>{fmtTRY(data.toolingFee)}</Text>
              </View>
            ) : null}
            <View style={styles.totalRow}>
              <Text style={{ color: "#68758A" }}>Ara Toplam</Text>
              <Text>{fmtTRY(data.subtotal)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={{ color: "#68758A" }}>KDV (%{data.taxRate})</Text>
              <Text>{fmtTRY(data.taxAmount)}</Text>
            </View>
            <View style={styles.grandTotalRow}>
              <Text>Genel Toplam</Text>
              <Text>{fmtTRY(data.totalAmount)}</Text>
            </View>
          </View>
        </View>

        {/* Terms */}
        <View style={styles.termsBox}>
          <Text style={[styles.cardLabel, { marginBottom: 5 }]}>Teslimat ve Ticari Koşullar</Text>
          <Text style={styles.termLine}>• Teslimat Koşulları: {data.deliveryTerms}</Text>
          <Text style={styles.termLine}>• Ödeme Koşulları: {data.paymentTerms}</Text>
          {data.notes ? <Text style={styles.termLine}>• Teknik Notlar: {data.notes}</Text> : null}
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>{data.tenant.name} — PAKKETCRM ile oluşturulmuştur</Text>
          <Text>Teklif No: {data.quoteNumber}</Text>
        </View>
      </Page>
    </Document>
  );
}

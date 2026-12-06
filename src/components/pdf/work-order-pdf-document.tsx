import React from "react";
import fs from "fs";
import path from "path";
import { Document, Page, Text, View, StyleSheet, Font, Image } from "@react-pdf/renderer";

let REGISTERED_FONT = "Helvetica";
const candidates = [
  {
    name: "SegoeUIWO",
    regular: "C:\\Windows\\Fonts\\segoeui.ttf",
    bold: "C:\\Windows\\Fonts\\segoeuib.ttf",
  },
  {
    name: "ArialWO",
    regular: "C:\\Windows\\Fonts\\arial.ttf",
    bold: "C:\\Windows\\Fonts\\arialbd.ttf",
  },
];
for (const c of candidates) {
  if (fs.existsSync(c.regular) && fs.existsSync(c.bold)) {
    try {
      Font.register({
        family: c.name,
        fonts: [
          { src: path.resolve(c.regular), fontWeight: "normal" },
          { src: path.resolve(c.bold), fontWeight: "bold" },
        ],
      });
      REGISTERED_FONT = c.name;
      break;
    } catch {
      // fallback
    }
  }
}

const styles = StyleSheet.create({
  page: {
    fontFamily: REGISTERED_FONT,
    fontSize: 10,
    color: "#172033",
    padding: 32,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#17365D",
    paddingBottom: 14,
    marginBottom: 18,
  },
  title: { fontSize: 18, fontWeight: "bold", color: "#17365D" },
  sub: { fontSize: 9, color: "#68758A", marginTop: 2 },
  qrBox: { alignItems: "center" },
  qrImg: { width: 88, height: 88 },
  qrHint: { fontSize: 7.5, color: "#68758A", marginTop: 3 },
  grid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 6,
    padding: 12,
    backgroundColor: "#F8FAFC",
  },
  label: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#2878C8",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  value: { fontSize: 11, fontWeight: "bold", color: "#172033" },
  line: { fontSize: 9, color: "#475569", marginTop: 3 },
  table: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 6,
    overflow: "hidden",
    marginTop: 8,
  },
  th: {
    flexDirection: "row",
    backgroundColor: "#17365D",
    color: "#FFFFFF",
    padding: 8,
    fontSize: 8.5,
    fontWeight: "bold",
  },
  tr: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 9,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#68758A",
  },
});

const STATIONS = [
  "1. Grafik & Baskı Onayı",
  "2. Bıçak / Klişe Hazırlık",
  "3. Baskı İstasyonu",
  "4. Selefon / Lak / Varak",
  "5. Kesim & Yapıştırma",
  "6. Kalite Kontrol & Paketleme",
  "7. Sevkiyat & İrsaliye",
];

export interface WorkOrderPdfData {
  orderNumber: string;
  title: string;
  category: string;
  quantity: number;
  shippedQuantity: number;
  dueDate: string;
  tenantName: string;
  customerName: string;
  toolingCode?: string | null;
  toolingShelf?: string | null;
  notes?: string | null;
  qrDataUrl: string;
}

export function WorkOrderPdfDocument({ data }: { data: WorkOrderPdfData }) {
  return (
    <Document title={`İş Emri ${data.orderNumber}`} author={data.tenantName}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>ATÖLYE İŞ EMRİ FİŞİ</Text>
            <Text style={styles.sub}>
              {data.tenantName} • {data.orderNumber}
            </Text>
            <Text style={[styles.sub, { color: "#172033", fontWeight: "bold", marginTop: 6 }]}>
              {data.title}
            </Text>
          </View>
          <View style={styles.qrBox}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={data.qrDataUrl} style={styles.qrImg} />
            <Text style={styles.qrHint}>İstasyon güncellemek için okutun</Text>
          </View>
        </View>

        <View style={styles.grid}>
          <View style={styles.card}>
            <Text style={styles.label}>Müşteri & Üretim Bilgisi</Text>
            <Text style={styles.value}>{data.customerName}</Text>
            <Text style={styles.line}>Kategori: {data.category}</Text>
            <Text style={styles.line}>
              Üretim Adedi: {new Intl.NumberFormat("tr-TR").format(data.quantity)} adet
            </Text>
            <Text style={styles.line}>Termin Tarihi: {data.dueDate}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Bıçak / Klişe & Raf Konumu</Text>
            <Text style={styles.value}>{data.toolingCode || "Yeni Kalıp / Standart"}</Text>
            <Text style={styles.line}>Raf Konumu: {data.toolingShelf || "Atölye Kontrol"}</Text>
            <Text style={styles.line}>
              Sevk Edilen: {new Intl.NumberFormat("tr-TR").format(data.shippedQuantity)} adet
            </Text>
          </View>
        </View>

        {data.notes ? (
          <View style={[styles.card, { marginBottom: 14, flex: 0 }]}>
            <Text style={styles.label}>Üretim Notları</Text>
            <Text style={styles.line}>{data.notes}</Text>
          </View>
        ) : null}

        <Text style={[styles.label, { fontSize: 9.5 }]}>Üretim İstasyonu Kontrol Çizelgesi</Text>
        <View style={styles.table}>
          <View style={styles.th}>
            <Text style={{ width: "38%" }}>İstasyon</Text>
            <Text style={{ width: "22%" }}>Operatör İmza</Text>
            <Text style={{ width: "20%" }}>Tarih / Saat</Text>
            <Text style={{ width: "20%" }}>Fire / Not</Text>
          </View>
          {STATIONS.map((st) => (
            <View key={st} style={styles.tr}>
              <Text style={{ width: "38%", fontWeight: "bold" }}>{st}</Text>
              <Text style={{ width: "22%", color: "#94A3B8" }}>_______________</Text>
              <Text style={{ width: "20%", color: "#94A3B8" }}>____ / ____</Text>
              <Text style={{ width: "20%", color: "#94A3B8" }}>%____</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer} fixed>
          <Text>PAKKETCRM Atölye İş Emri (Fiyat bilgisi içermez)</Text>
          <Text>{data.orderNumber}</Text>
        </View>
      </Page>
    </Document>
  );
}

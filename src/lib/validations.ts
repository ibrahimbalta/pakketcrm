import { z } from "zod";

export const customerSchema = z.object({
  companyName: z.string().min(2, "Firma adı en az 2 karakter olmalıdır").max(120),
  contactName: z.string().min(2, "Yetkili adı en az 2 karakter olmalıdır").max(100),
  email: z.string().email("Geçerli bir e-posta adresi giriniz"),
  phone: z
    .string()
    .min(10, "Geçerli bir telefon numarası giriniz")
    .max(25),
  taxNumber: z
    .string()
    .regex(/^$|^\d{10,11}$/, "Vergi numarası 10 veya 11 haneli olmalıdır")
    .optional()
    .or(z.literal("")),
  taxOffice: z.string().max(80).optional().or(z.literal("")),
  city: z.string().max(60).optional().or(z.literal("")),
  address: z.string().max(250).optional().or(z.literal("")),
  sector: z.string().min(2, "Sektör seçiniz").max(80),
  status: z.enum(["ACTIVE", "LEAD", "INACTIVE"]).default("ACTIVE"),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

export type CustomerFormInput = z.input<typeof customerSchema>;
export type CustomerFormValues = z.infer<typeof customerSchema>;

export const quoteItemSchema = z.object({
  productName: z.string().min(2, "Ürün adı gereklidir").max(120),
  category: z.string().min(2, "Kategori seçiniz"),
  widthMm: z.coerce.number().positive("En 0'dan büyük olmalıdır").max(50000),
  lengthMm: z.coerce.number().positive("Boy 0'dan büyük olmalıdır").max(50000),
  heightMm: z.coerce.number().min(0, "Yükseklik negatif olamaz").max(50000),
  dimensionUnit: z.enum(["mm", "cm"]).default("mm"),
  material: z.string().min(2, "Malzeme bilgisi gereklidir").max(100),
  printColors: z.string().max(60).default("CMYK + Lak"),
  quantity: z.coerce.number().int().min(1, "Adet en az 1 olmalıdır").max(10000000),
  unitPrice: z.coerce.number().positive("Birim fiyat 0'dan büyük olmalıdır"),
});

export const quoteSchema = z.object({
  customerId: z.string().min(1, "Müşteri seçiniz"),
  title: z.string().min(3, "Teklif başlığı en az 3 karakter olmalıdır").max(150),
  status: z.enum(["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED"]).default("DRAFT"),
  toolingFee: z.coerce.number().min(0).default(0),
  isRepeatOrder: z.boolean().default(false),
  includeTieredPricing: z.boolean().default(false),
  taxRate: z.coerce.number().min(0).max(100).default(20),
  validUntil: z.string().min(1, "Geçerlilik tarihi seçiniz"),
  deliveryTerms: z.string().min(2, "Teslimat koşulları gereklidir").max(200),
  paymentTerms: z.string().min(2, "Ödeme koşulları gereklidir").max(200),
  notes: z.string().max(1000).optional().or(z.literal("")),
  items: z.array(quoteItemSchema).min(1, "En az bir ambalaj kalemi ekleyiniz"),
});

export type QuoteFormInput = z.input<typeof quoteSchema>;
export type QuoteFormValues = z.infer<typeof quoteSchema>;

export const orderSchema = z.object({
  customerId: z.string().min(1, "Müşteri seçiniz"),
  quoteId: z.string().optional().nullable(),
  title: z.string().min(3, "Sipariş başlığı en az 3 karakter olmalıdır").max(150),
  status: z
    .enum(["PENDING", "IN_PRODUCTION", "QUALITY_CHECK", "SHIPPED", "DELIVERED", "CANCELLED"])
    .default("PENDING"),
  totalAmount: z.coerce.number().positive("Tutar 0'dan büyük olmalıdır"),
  quantity: z.coerce.number().int().min(1, "Adet en az 1 olmalıdır"),
  category: z.string().min(2, "Kategori seçiniz"),
  dueDate: z.string().min(1, "Termin tarihi seçiniz"),
  trackingCode: z.string().max(60).optional().or(z.literal("")),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

export type OrderFormInput = z.input<typeof orderSchema>;
export type OrderFormValues = z.infer<typeof orderSchema>;

export const orderStatusUpdateSchema = z.object({
  status: z.enum([
    "PENDING",
    "IN_PRODUCTION",
    "QUALITY_CHECK",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
  trackingCode: z.string().max(60).optional(),
});

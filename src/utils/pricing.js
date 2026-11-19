export const FREE_SHIPPING_THRESHOLD = 500;
export const STANDARD_SHIPPING_FEE = 35;
export const VAT_RATE = 0.15;

export const SIZE_OPTIONS = [
  { id: "30x40", label: "30 × 40 سم", labelEn: "30 × 40 cm", multiplier: 0.85 },
  { id: "50x70", label: "50 × 70 سم", labelEn: "50 × 70 cm", multiplier: 1.0 },
  {
    id: "70x100",
    label: "70 × 100 سم",
    labelEn: "70 × 100 cm",
    multiplier: 1.45,
  },
];

export const FRAME_OPTIONS = [
  {
    id: "walnut",
    label: "إطار خشب الجوز الطبيعي",
    labelEn: "Natural Walnut Frame",
    extra: 120,
  },
  {
    id: "gold",
    label: "إطار مذهب كلاسيكي",
    labelEn: "Classic Gilded Frame",
    extra: 150,
  },
  {
    id: "matte_black",
    label: "إطار أسود مطفي عصري",
    labelEn: "Matte Black Gallery Frame",
    extra: 110,
  },
  {
    id: "unframed",
    label: "بدون إطار (ورق مطبوع فقط)",
    labelEn: "Unframed Archival Print",
    extra: 0,
  },
];

export const PAPER_OPTIONS = [
  {
    id: "cotton",
    label: "ورق قطني عاجي 320 جم",
    labelEn: "Ivory Cotton 320gsm",
    extra: 0,
  },
  {
    id: "handmade",
    label: "ورق يدوي بحواف خشنة",
    labelEn: "Handmade Deckle-Edge Paper",
    extra: 85,
  },
  {
    id: "obsidian",
    label: "ورق أسود ملكي فاخر",
    labelEn: "Royal Obsidian Stock",
    extra: 75,
  },
];

export function calculateCustomItemPrice({
  basePrice = 280,
  sizeId = "50x70",
  frameId = "walnut",
  paperId = "cotton",
  tahmir = false,
}) {
  const size = SIZE_OPTIONS.find((s) => s.id === sizeId) || SIZE_OPTIONS[1];
  const frame = FRAME_OPTIONS.find((f) => f.id === frameId) || FRAME_OPTIONS[0];
  const paper = PAPER_OPTIONS.find((p) => p.id === paperId) || PAPER_OPTIONS[0];

  const scaledBase = Math.round(Number(basePrice || 280) * size.multiplier);
  const tahmirFee = tahmir ? 35 : 0;
  return scaledBase + frame.extra + paper.extra + tahmirFee;
}

export function formatPrice(amount, lang = "ar") {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString("en-US", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return lang === "en" ? `${formatted} SAR` : `${formatted} ر.س`;
}

export function calculateCartTotals(items = [], promoCode = "", lang = "ar") {
  const subtotal = items.reduce(
    (sum, item) =>
      sum + Number(item.unitPrice || 0) * Number(item.quantity || 1),
    0,
  );

  const code = String(promoCode || "")
    .trim()
    .toUpperCase();
  let discountAmount = 0;
  let promoLabel = "";
  let promoError = "";

  if (code) {
    if (code === "NAKHEEL10") {
      discountAmount = Math.round(subtotal * 0.1);
      promoLabel =
        lang === "en"
          ? "10% Heritage Discount Applied"
          : "تم تطبيق خصم 10% (NAKHEEL10)";
    } else if (code === "VIP20") {
      discountAmount = Math.round(subtotal * 0.2);
      promoLabel =
        lang === "en"
          ? "20% Collector Discount Applied"
          : "تم تطبيق خصم كبار المقتنين 20%";
    } else if (code === "DAMMAM50" && subtotal >= 250) {
      discountAmount = 50;
      promoLabel =
        lang === "en"
          ? "50 SAR Dammam Press Discount"
          : "تم تطبيق خصم 50 ر.س الفوري";
    } else {
      promoError =
        lang === "en"
          ? "Invalid code or minimum order not met"
          : "كود غير صالح أو لم يبلغ الحد الأدنى للطلب";
    }
  }

  const netAfterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    netAfterDiscount === 0 || netAfterDiscount >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const taxableAmount = netAfterDiscount + shippingFee;
  const vatAmount = Number((taxableAmount * VAT_RATE).toFixed(2));
  const totalAmount = Number((taxableAmount + vatAmount).toFixed(2));

  return {
    subtotal,
    discountAmount,
    netAfterDiscount,
    shippingFee,
    vatAmount,
    totalAmount,
    promoLabel,
    promoError,
  };
}

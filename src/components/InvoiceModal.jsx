import { X, Printer } from "lucide-react";
import { formatPrice } from "../utils/pricing.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function InvoiceModal({ order, onClose }) {
  const { t, lang } = useLanguage();
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14261E]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        id="printable-invoice"
        className="animate-modal-pop my-8 w-full max-w-2xl border border-[#14261E] bg-white p-6 text-[#14261E] shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#14261E]/20 pb-4">
          <div>
            <h3 className="font-amiri text-2xl font-bold">{t("brandName")}</h3>
            <p className="text-xs text-[#9E2A2B]">
              {lang === "en" ? "Simplified Tax Invoice" : "فاتورة ضريبية مبسطة"}
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#14261E] px-3 py-1.5 text-xs font-semibold text-[#FBF9F5]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{lang === "en" ? "Print" : "طباعة"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#14261E]/25 p-1.5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="font-bold">{order.customer_name}</p>
            <p dir="ltr" className="text-start">
              {order.customer_phone}
            </p>
            <p>
              {order.shipping_city} — {order.shipping_address}
            </p>
          </div>
          <div className="text-end">
            <p className="font-mono font-bold text-[#9E2A2B]">
              {order.order_number}
            </p>
            <p>
              {new Date(order.created_at).toLocaleDateString(
                lang === "en" ? "en-US" : "ar-SA",
              )}
            </p>
          </div>
        </div>

        <table className="mt-6 w-full border-collapse border border-[#14261E]/20 text-xs">
          <thead>
            <tr className="bg-[#FBF9F5]">
              <th className="border border-[#14261E]/20 p-2 text-start">
                {lang === "en" ? "Item" : "البند"}
              </th>
              <th className="border border-[#14261E]/20 p-2 text-center">
                {lang === "en" ? "Qty" : "الكمية"}
              </th>
              <th className="border border-[#14261E]/20 p-2 text-end">
                {lang === "en" ? "Amount" : "المبلغ"}
              </th>
            </tr>
          </thead>
          <tbody>
            {(order.items || []).map((item, idx) => (
              <tr key={idx}>
                <td className="border border-[#14261E]/20 p-2">
                  <div className="font-bold">{item.title}</div>
                  <div className="text-[11px] opacity-75">
                    {[item.font, item.sizeLabel, item.frameLabel]
                      .filter(Boolean)
                      .join(" • ")}
                  </div>
                </td>
                <td className="border border-[#14261E]/20 p-2 text-center">
                  {item.quantity}
                </td>
                <td className="border border-[#14261E]/20 p-2 text-end">
                  {formatPrice(item.unitPrice * item.quantity, lang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 space-y-1 text-end text-xs">
          <p>
            {t("subtotal")}:{" "}
            <strong>{formatPrice(order.subtotal, lang)}</strong>
          </p>
          {Number(order.discount_amount) > 0 && (
            <p>
              {t("discount")}:{" "}
              <strong>- {formatPrice(order.discount_amount, lang)}</strong>
            </p>
          )}
          <p>
            {t("shippingFee")}:{" "}
            <strong>{formatPrice(order.shipping_fee, lang)}</strong>
          </p>
          <p>
            {t("vatLabel")}:{" "}
            <strong>{formatPrice(order.vat_amount, lang)}</strong>
          </p>
          <p className="pt-2 text-base font-bold text-[#9E2A2B]">
            {t("grandTotal")}: {formatPrice(order.total_amount, lang)}
          </p>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Printer, ReceiptText } from "lucide-react";
import { formatPrice } from "../utils/pricing.mjs";
import { useLanguage } from "../context/LanguageContext.jsx";
import { ORDER_STATUS_META } from "../data/catalog.mjs";

export default function InvoiceModal({ order, onClose }) {
  const { t, lang, isRTL } = useLanguage();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!order) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [order]);

  if (!order) return null;

  const items = Array.isArray(order.items) ? order.items : [];
  const parsedDate = order.created_at ? new Date(order.created_at) : null;
  const invoiceDate = order.created_at
    && parsedDate
    && !Number.isNaN(parsedDate.getTime())
    ? parsedDate.toLocaleDateString(
        lang === "en" ? "en-US" : "ar-SA",
        { year: "numeric", month: "long", day: "numeric" },
      )
    : "—";
  const statusMeta = ORDER_STATUS_META[order.status];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-title"
      className="invoice-overlay fixed inset-0 z-[70] flex h-[100dvh] flex-col items-center overflow-hidden bg-[#102019] p-3 sm:p-5"
      onClick={onClose}
    >
      <div className="invoice-toolbar mb-3 flex w-full max-w-[794px] shrink-0 items-center justify-between gap-3 print:hidden">
        <p className="invoice-toolbar-label text-xs font-semibold">
          {t("taxInvoice")}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="invoice-toolbar-print inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors"
          >
            <Printer className="h-4 w-4" />
            <span>{lang === "en" ? "Print / Save PDF" : "طباعة / حفظ PDF"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "en" ? "Close invoice" : "إغلاق الفاتورة"}
            className="invoice-toolbar-close flex h-10 w-10 items-center justify-center rounded-lg border transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <article
        id="printable-invoice"
        aria-labelledby="invoice-title"
        className="invoice-document animate-modal-pop min-h-0 w-full max-w-[794px] flex-1 overflow-y-auto rounded-2xl border shadow-[0_24px_80px_rgba(12,28,21,.28)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="invoice-divider relative border-b px-5 py-5 sm:px-8 sm:py-7">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#14261E] via-[#C59B27] to-[#9E2A2B]" />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="invoice-brand-mark flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
                <ReceiptText className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="font-amiri truncate text-xl font-bold sm:text-2xl">
                  {t("brandName")}
                </p>
                <h1
                  id="invoice-title"
                  className="invoice-accent-text mt-0.5 text-xs font-semibold tracking-wide"
                >
                  {t("taxInvoice")}
                </h1>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="invoice-soft-panel rounded-xl p-3 sm:p-3.5">
              <p className="invoice-muted-text text-[10px] font-semibold">
                {lang === "en" ? "Invoice number" : "رقم الفاتورة"}
              </p>
              <p className="invoice-accent-text mt-1 break-all font-mono text-xs font-bold">
                {order.order_number || "—"}
              </p>
            </div>
            <div className="invoice-soft-panel rounded-xl p-3 sm:p-3.5">
              <p className="invoice-muted-text text-[10px] font-semibold">
                {lang === "en" ? "Issue date" : "تاريخ الإصدار"}
              </p>
              <p className="mt-1 text-xs font-semibold">{invoiceDate}</p>
            </div>
            <div className="invoice-soft-panel col-span-2 rounded-xl p-3 sm:col-span-1 sm:p-3.5">
              <p className="invoice-muted-text text-[10px] font-semibold">
                {lang === "en" ? "Order status" : "حالة الطلب"}
              </p>
              <p className="mt-1 text-xs font-semibold">
                {statusMeta
                  ? lang === "en"
                    ? statusMeta.labelEn
                    : statusMeta.label
                  : order.status || "—"}
              </p>
            </div>
          </div>
        </header>

        <main className="space-y-5 p-5 sm:space-y-6 sm:p-8">
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="invoice-border rounded-xl border p-4 sm:p-5">
              <h2 className="invoice-accent-text text-[10px] font-bold uppercase tracking-wider">
                {lang === "en" ? "Customer" : "بيانات العميل"}
              </h2>
              <div className="mt-3 space-y-1.5 text-xs leading-5">
                <p className="font-bold">{order.customer_name || "—"}</p>
                {order.customer_email && (
                  <p dir="ltr" className="invoice-muted-text break-all text-start">
                    {order.customer_email}
                  </p>
                )}
                {order.customer_phone && (
                  <p dir="ltr" className="invoice-muted-text text-start">
                    {order.customer_phone}
                  </p>
                )}
              </div>
            </div>
            <div className="invoice-border rounded-xl border p-4 sm:p-5">
              <h2 className="invoice-accent-text text-[10px] font-bold uppercase tracking-wider">
                {lang === "en" ? "Shipping address" : "عنوان الشحن"}
              </h2>
              <p className="mt-3 break-words text-xs leading-5">
                {[order.shipping_city, order.shipping_address]
                  .filter(Boolean)
                  .join(" — ") || "—"}
              </p>
            </div>
          </section>

          <section>
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold">
                {lang === "en" ? "Order details" : "تفاصيل الطلب"}
              </h2>
              <span className="invoice-muted-text text-[10px]">
                {items.length} {lang === "en" ? "items" : "منتجات"}
              </span>
            </div>
            <div className="invoice-border overflow-hidden rounded-xl border">
              <table className="w-full table-fixed border-collapse text-[10px] sm:text-xs">
                <colgroup>
                  <col className="w-[56%]" />
                  <col className="w-[14%]" />
                  <col className="w-[30%]" />
                </colgroup>
                <thead>
                  <tr className="invoice-table-header text-white">
                    <th className="px-2.5 py-3 text-start font-semibold sm:px-4">
                      {lang === "en" ? "Item" : "المنتج"}
                    </th>
                    <th className="px-1.5 py-3 text-center font-semibold sm:px-3">
                      {lang === "en" ? "Qty" : "الكمية"}
                    </th>
                    <th className="px-2.5 py-3 text-end font-semibold sm:px-4">
                      {lang === "en" ? "Amount" : "المبلغ"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr
                      key={`${item.title || "item"}-${index}`}
                      className="invoice-divider border-t odd:bg-white even:bg-[#FBF9F5]/70"
                    >
                      <td className="break-words px-2.5 py-3 sm:px-4">
                        <p className="font-semibold">{item.title || "—"}</p>
                        <p className="invoice-muted-text mt-1 break-words text-[9px] leading-4 sm:text-[10px]">
                          {[item.font, item.sizeLabel, item.frameLabel]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                      </td>
                      <td className="px-1.5 py-3 text-center tabular-nums sm:px-3">
                        {item.quantity}
                      </td>
                      <td className="break-words px-2.5 py-3 text-end font-medium tabular-nums sm:px-4">
                        {formatPrice(
                          Number(item.unitPrice || 0) *
                            Number(item.quantity || 0),
                          lang,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex justify-end">
            <div className="invoice-soft-panel w-full max-w-sm space-y-2 rounded-xl p-4 sm:p-5">
              <p className="flex justify-between gap-4 text-xs">
                <span className="invoice-muted-text">{t("subtotal")}</span>
                <strong>{formatPrice(order.subtotal, lang)}</strong>
              </p>
              {Number(order.discount_amount) > 0 && (
                <p className="flex justify-between gap-4 text-xs">
                  <span className="invoice-muted-text">{t("discount")}</span>
                  <strong className="invoice-discount-text">
                    − {formatPrice(order.discount_amount, lang)}
                  </strong>
                </p>
              )}
              <p className="flex justify-between gap-4 text-xs">
                <span className="invoice-muted-text">{t("shippingFee")}</span>
                <strong>{formatPrice(order.shipping_fee, lang)}</strong>
              </p>
              <p className="flex justify-between gap-4 text-xs">
                <span className="invoice-muted-text">{t("vatLabel")}</span>
                <strong>{formatPrice(order.vat_amount, lang)}</strong>
              </p>
              <div className="invoice-divider mt-3 flex items-center justify-between gap-4 border-t pt-3">
                <span className="text-xs font-bold">{t("grandTotal")}</span>
                <strong
                  dir={isRTL ? "rtl" : "ltr"}
                  className="invoice-accent-text font-amiri text-lg font-bold"
                >
                  {formatPrice(order.total_amount, lang)}
                </strong>
              </div>
            </div>
          </section>
        </main>
      </article>
    </div>,
    document.body,
  );
}

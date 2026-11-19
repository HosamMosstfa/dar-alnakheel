import { useState } from "react";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Tag,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { formatPrice } from "../utils/pricing.js";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import {
  getInitialEmailConfig,
  sendCommissionEmail,
} from "../utils/emailService.js";

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `DN-${year}-${suffix}`;
}

function generateDemoOrderId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `ord-${crypto.randomUUID()}`;
  }
  return `ord-${Math.random().toString(36).slice(2, 10)}`;
}

function getIsoTimestamp() {
  return new Date().toISOString();
}

export default function CartDrawer({ onOpenAuth, onOrderSuccess }) {
  const {
    items,
    isOpen,
    setIsOpen,
    updateQuantity,
    removeItem,
    promoCode,
    setPromoCode,
    totals,
    clearCart,
  } = useCart();
  const { user, profile } = useAuth();
  const { t, lang, isRTL } = useLanguage();

  const [step, setStep] = useState("cart");
  const [shippingCity, setShippingCity] = useState(
    profile?.city || (lang === "en" ? "Dammam" : "الدمام"),
  );
  const [shippingAddress, setShippingAddress] = useState(
    profile?.address || "",
  );
  const [phone, setPhone] = useState(profile?.phone || "");
  const [paymentMethod, setPaymentMethod] = useState("mada_applepay");
  const [submitting, setSubmitting] = useState(false);
  const [createdOrderNumber, setCreatedOrderNumber] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleCheckoutStart = () => {
    if (!user) {
      setIsOpen(false);
      onOpenAuth("login");
      return;
    }
    setShippingCity(profile?.city || (lang === "en" ? "Dammam" : "الدمام"));
    setShippingAddress(profile?.address || "");
    setPhone(profile?.phone || "");
    setStep("checkout");
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!user || !profile) return;
    setSubmitting(true);
    setErrorMsg("");

    const orderNumber = generateOrderNumber();
    const orderRecord = {
      order_number: orderNumber,
      user_id: user.id,
      customer_name: profile.full_name,
      customer_email: profile.email,
      customer_phone: phone,
      shipping_city: shippingCity,
      shipping_address: shippingAddress,
      payment_method: paymentMethod,
      items,
      subtotal: totals.subtotal,
      discount_amount: totals.discountAmount,
      shipping_fee: totals.shippingFee,
      vat_amount: totals.vatAmount,
      total_amount: totals.totalAmount,
      status: "pending_review",
      tracking_number: "",
      admin_notes: "",
      created_at: getIsoTimestamp(),
    };

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from("orders").insert([orderRecord]);
        if (error) throw new Error(error.message);
      } else {
        const existingOrders = JSON.parse(
          localStorage.getItem("dar_alnakheel_demo_orders") || "[]",
        );
        localStorage.setItem(
          "dar_alnakheel_demo_orders",
          JSON.stringify([
            { id: generateDemoOrderId(), ...orderRecord },
            ...existingOrders,
          ]),
        );
      }

      const emailCfg = getInitialEmailConfig();
      if (emailCfg.serviceId && emailCfg.templateId && emailCfg.publicKey) {
        sendCommissionEmail({
          config: emailCfg,
          formData: {
            name: profile.full_name,
            email: profile.email,
            phone,
            projectType: `طلب متجر رقم ${orderNumber} (${items.length} عناصر)`,
            font: items.map((i) => i.font).join(" + "),
            paper: items.map((i) => i.paperLabel || "مختارة").join(" + "),
            customText: items
              .map((i) => `${i.title}: ${i.customText || ""}`)
              .join("\n"),
            notes: `الإجمالي شامل الضريبة: ${formatPrice(totals.totalAmount)} | المدينة: ${shippingCity}`,
          },
        }).catch(() => {});
      }

      setCreatedOrderNumber(orderNumber);
      clearCart();
      setStep("done");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#14261E]/70 backdrop-blur-xs"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-s border-[#14261E] bg-[#FBF9F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#14261E]/15 px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#9E2A2B]" />
            <h3 className="font-amiri text-xl font-bold">
              {step === "cart" && t("cartTitle")}
              {step === "checkout" && t("checkoutTitle")}
              {step === "done" && t("orderDoneTitle")}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setStep("cart");
            }}
            className="border border-[#14261E]/20 p-1.5 hover:bg-[#14261E] hover:text-[#FBF9F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === "done" ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-700" />
              <h4 className="font-amiri mt-4 text-2xl font-bold">
                {lang === "en"
                  ? "Thank you for choosing Dar Al-Nakheel"
                  : "شكراً لثقتك بدار النخيل"}
              </h4>
              <p className="mt-2 text-sm text-[#14261E]/75">
                {lang === "en"
                  ? "Reference order number:"
                  : "رقم طلبك المرجعي هو:"}{" "}
                <strong className="font-mono text-[#9E2A2B]">
                  {createdOrderNumber}
                </strong>
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setStep("cart");
                  onOrderSuccess();
                }}
                className="mt-6 bg-[#14261E] px-6 py-3 text-xs font-semibold text-[#FBF9F5] hover:bg-[#9E2A2B]"
              >
                {t("dashTabOrders")}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#14261E]/65">
              {t("cartEmpty")}
            </div>
          ) : step === "cart" ? (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="border border-[#14261E]/20 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-amiri text-lg font-bold">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#14261E]/70">
                        {item.font} • {item.sizeLabel}
                      </p>
                      {item.frameLabel && (
                        <p className="text-xs text-[#14261E]/60">
                          {item.frameLabel}
                        </p>
                      )}
                      {item.customText && (
                        <p
                          dir="rtl"
                          className="font-amiri mt-1.5 border-s-2 border-[#9E2A2B] ps-2 text-sm text-[#14261E]"
                        >
                          «{item.customText}»
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-[#14261E]/45 hover:text-[#9E2A2B]"
                      aria-label={lang === "en" ? "Remove item" : "حذف العنصر"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#14261E]/10 pt-3">
                    <div className="flex items-center border border-[#14261E]/25">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="px-2.5 py-1 hover:bg-[#14261E] hover:text-[#FBF9F5]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-3 text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="px-2.5 py-1 hover:bg-[#14261E] hover:text-[#FBF9F5]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#14261E]">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}

              <div className="border border-[#14261E]/20 bg-white p-4">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                  <Tag className="h-3.5 w-3.5 text-[#9E2A2B]" />
                  <span>
                    {lang === "en"
                      ? "Promo Code (try NAKHEEL10 or VIP20)"
                      : "كود الخصم (جرّب NAKHEEL10 أو VIP20)"}
                  </span>
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="NAKHEEL10"
                  className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-2 text-left text-xs uppercase focus:border-[#14261E] focus:outline-none"
                />
                {totals.promoLabel && (
                  <p className="mt-1 text-xs font-medium text-emerald-800">
                    ✓ {totals.promoLabel}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form
              id="checkout-form"
              onSubmit={handlePlaceOrder}
              className="space-y-4"
            >
              <button
                type="button"
                onClick={() => setStep("cart")}
                className="inline-flex items-center gap-1 text-xs text-[#9E2A2B] hover:underline"
              >
                <ArrowLeft
                  className={`h-3.5 w-3.5 ${isRTL ? "rotate-180" : ""}`}
                />
                <span>
                  {lang === "en" ? "Back to cart" : "العودة لمراجعة السلة"}
                </span>
              </button>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {t("phone")} *
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === "en" ? "City" : "المدينة"} *
                </label>
                <input
                  type="text"
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === "en"
                    ? "National Address / District & Street"
                    : "العنوان الوطني / الحي والشارع"}{" "}
                  *
                </label>
                <textarea
                  required
                  rows="2"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  {lang === "en" ? "Payment Method" : "طريقة الدفع"}
                </label>
                <div className="space-y-2 text-xs">
                  {[
                    {
                      id: "mada_applepay",
                      label:
                        lang === "en"
                          ? "Mada / Apple Pay / Credit Card"
                          : "بطاقة مدى / Apple Pay / بطاقة ائتمانية",
                    },
                    {
                      id: "bank_transfer",
                      label:
                        lang === "en"
                          ? "Bank Transfer (AlRajhi / SNB)"
                          : "تحويل بنكي لحساب الدار (مصرف الراجحي / الأهلي)",
                    },
                    {
                      id: "cod",
                      label:
                        lang === "en"
                          ? "Cash on Delivery (Dammam / Khobar / Dhahran)"
                          : "الدفع عند الاستلام (متاح في الدمام والخبر والظهران)",
                    },
                  ].map((method) => (
                    <label
                      key={method.id}
                      className="flex cursor-pointer items-center gap-2.5 border border-[#14261E]/20 bg-white p-3"
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === method.id}
                        onChange={() => setPaymentMethod(method.id)}
                        className="accent-[#9E2A2B]"
                      />
                      <span>{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {errorMsg && <p className="text-xs text-[#9E2A2B]">{errorMsg}</p>}
            </form>
          )}
        </div>

        {items.length > 0 && step !== "done" && (
          <div className="border-t border-[#14261E]/20 bg-white p-6">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#14261E]/70">{t("subtotal")}</span>
                <span>{formatPrice(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>{t("discount")}</span>
                  <span>- {formatPrice(totals.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#14261E]/70">{t("shippingFee")}</span>
                <span>
                  {totals.shippingFee === 0
                    ? t("freeShipping")
                    : formatPrice(totals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#14261E]/70">{t("vatLabel")}</span>
                <span>{formatPrice(totals.vatAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[#14261E]/15 pt-2 text-sm font-bold">
                <span>{t("grandTotal")}</span>
                <span className="text-[#9E2A2B]">
                  {formatPrice(totals.totalAmount)}
                </span>
              </div>
            </div>

            {step === "cart" ? (
              <button
                type="button"
                onClick={handleCheckoutStart}
                className="mt-4 w-full bg-[#14261E] py-3.5 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#9E2A2B]"
              >
                {user ? t("proceedToCheckout") : t("signInToCheckout")}
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="mt-4 w-full bg-[#9E2A2B] py-3.5 text-xs font-semibold text-[#FBF9F5] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {submitting
                  ? "..."
                  : `${t("confirmAndPay")} (${formatPrice(totals.totalAmount)})`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

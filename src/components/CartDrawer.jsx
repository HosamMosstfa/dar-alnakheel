import { useEffect, useRef, useState } from "react";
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
import { useToast } from "../context/ToastContext.jsx";
import { formatPrice } from "../utils/pricing.mjs";
import { supabase, isSupabaseConfigured, isDemoMode } from "../lib/supabase.mjs";
import {
  getInitialEmailConfig,
  sendCommissionEmail,
} from "../utils/emailService.mjs";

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
    itemCount,
  } = useCart();
  const { user, profile } = useAuth();
  const { t, lang, isRTL } = useLanguage();
  const { confirmAction } = useToast();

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
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setStep("cart");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, setIsOpen]);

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
    if (submittingRef.current) return;
    if (!user || !profile) {
      setErrorMsg(
        lang === "en"
          ? "Please sign in before placing an order."
          : "يرجى تسجيل الدخول قبل تأكيد الطلب.",
      );
      return;
    }
    if (totals.promoError) {
      setErrorMsg(lang === "en" ? "Remove or fix the promo code before ordering." : "احذف كود الخصم أو صححه قبل تأكيد الطلب.");
      return;
    }
    if (!/^[+0-9][0-9\s-]{7,19}$/.test(phone.trim())) {
      setErrorMsg(lang === "en" ? "Enter a valid phone number." : "أدخل رقم جوال صحيحًا.");
      return;
    }
    if (paymentMethod === "cod" && !["الدمام", "الخبر", "الظهران", "Dammam", "Khobar", "Al Khobar", "Dhahran"].some((c) => shippingCity.trim().toLowerCase().includes(c.toLowerCase()))) {
      setErrorMsg(lang === "en" ? "Cash on delivery is available in Dammam, Khobar, and Dhahran only." : "الدفع عند الاستلام متاح في الدمام والخبر والظهران فقط.");
      return;
    }
    if (!phone.trim() || !shippingCity.trim() || !shippingAddress.trim()) {
      setErrorMsg(
        lang === "en"
          ? "Please complete the phone, city, and shipping address."
          : "يرجى إدخال الجوال والمدينة وعنوان الشحن.",
      );
      return;
    }
    if (!items.length) {
      setErrorMsg(
        lang === "en"
          ? "Your cart is empty."
          : "السلة فارغة.",
      );
      return;
    }
    if (
      !(await confirmAction(
        t("confirmPlaceOrder", {
          total: formatPrice(totals.totalAmount, lang),
        }),
        { confirmLabel: t("confirmAndPay") },
      ))
    ) {
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setErrorMsg("");

    // Idempotency: reuse the same order number for retries of the same cart,
    // so a lost response cannot create a duplicate order (unique in DB).
    const cartSignature = JSON.stringify(items.map((i) => [i.productId, i.sizeId, i.frameId, i.paperId, i.customText, i.quantity, i.unitPrice]));
    let orderNumber;
    try {
      const saved = JSON.parse(sessionStorage.getItem("dar_alnakheel_pending_order") || "null");
      orderNumber = saved?.signature === cartSignature ? saved.orderNumber : generateOrderNumber();
      sessionStorage.setItem("dar_alnakheel_pending_order", JSON.stringify({ signature: cartSignature, orderNumber }));
    } catch {
      orderNumber = generateOrderNumber();
    }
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
      let savedLocally = false;
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from("orders").insert([orderRecord]);
        if (error && error.code !== "23505") {
          // Never pretend an order reached the shop when it did not.
          throw new Error(
            lang === "en"
              ? "We could not save your order. Please try again."
              : "تعذر حفظ الطلب. حاول مرة أخرى.",
          );
        }
      } else if (isDemoMode) {
        savedLocally = true;
      } else {
        throw new Error(
          lang === "en"
            ? "Ordering is not enabled yet: the database is not connected."
            : "الطلب غير مفعّل بعد لأن قاعدة البيانات غير مربوطة بالموقع.",
        );
      }

      if (savedLocally) {
        let existingOrders = [];
        try {
          const parsed = JSON.parse(
            localStorage.getItem("dar_alnakheel_demo_orders") || "[]",
          );
          existingOrders = Array.isArray(parsed) ? parsed : [];
        } catch {
          existingOrders = [];
        }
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
            notes: `الإجمالي شامل الضريبة: ${formatPrice(totals.totalAmount, lang)} | المدينة: ${shippingCity}`,
          },
        }).catch(() => {});
      }

      try { sessionStorage.removeItem("dar_alnakheel_pending_order"); } catch { /* ignore */ }
      setCreatedOrderNumber(orderNumber);
      clearCart();
      setStep("done");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#14261E]/70 backdrop-blur-xs"
      onClick={() => { setIsOpen(false); setStep("cart"); }}
    >
      <div
        className="cart-drawer animate-drawer-in flex h-full w-full max-w-[520px] flex-col border-s border-[#14261E]/20 bg-[#FBF9F5] shadow-[-24px_0_60px_rgba(20,38,30,.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#14261E]/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border border-[#C59B27]/35 bg-[#C59B27]/10">
              <ShoppingBag className="h-5 w-5 text-[#9E2A2B]" />
            </span>
            <div>
              <h3 className="font-amiri text-xl font-bold leading-none">
              {step === "cart" && t("cartTitle")}
              {step === "checkout" && t("checkoutTitle")}
              {step === "done" && t("orderDoneTitle")}
              </h3>
              <p className="mt-1.5 text-[11px] text-[#14261E]/55">
                {itemCount > 0
                  ? `${itemCount} ${lang === "en" ? "items" : "عناصر"}`
                  : lang === "en" ? "0 items" : "0 عناصر"}
              </p>
            </div>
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

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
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
            <div className="premium-card mx-auto mt-8 max-w-sm border border-[#14261E]/15 px-6 py-12 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center border border-[#C59B27]/30 bg-[#C59B27]/10">
                <ShoppingBag className="h-6 w-6 text-[#9E2A2B]" />
              </span>
              <h4 className="font-amiri mt-4 text-xl font-bold">
                {t("cartEmpty")}
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-[#14261E]/60">
                {lang === "en"
                  ? "Browse the archive or create a print in the live lab."
                  : "تصفح الأرشيف أو أنشئ لوحة مخصصة في مختبر الخط."}
              </p>
            </div>
          ) : step === "cart" ? (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="premium-card overflow-hidden border border-[#14261E]/15 bg-white p-0"
                >
                  <div className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <h4 className="font-amiri truncate text-lg font-bold">
                        {item.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#14261E]/65">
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
                      onClick={async () => {
                        if (
                          await confirmAction(
                            t("confirmRemoveCartItem", { title: item.title }),
                            {
                              confirmLabel: t("remove"),
                              variant: "danger",
                            },
                          )
                        ) {
                          removeItem(item.id);
                        }
                      }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#14261E]/10 text-[#14261E]/45 hover:border-[#9E2A2B]/30 hover:bg-[#9E2A2B]/5 hover:text-[#9E2A2B]"
                      aria-label={lang === "en" ? "Remove item" : "حذف العنصر"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#14261E]/10 bg-[#FBF9F5]/55 px-4 py-3">
                    <div className="flex h-9 items-center overflow-hidden border border-[#14261E]/15 bg-white">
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
                      {formatPrice(item.unitPrice * item.quantity, lang)}
                    </span>
                  </div>
                </div>
              ))}

              <div className="premium-card border border-[#C59B27]/25 bg-white p-4">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                  <Tag className="h-3.5 w-3.5 text-[#9E2A2B]" />
                  <span>
                    {lang === "en"
                      ? "Promo Code"
                      : "كود الخصم"}
                  </span>
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder=""
                  className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-2 text-left text-xs uppercase focus:border-[#14261E] focus:outline-none"
                />
                {totals.promoLabel && (
                  <p className="mt-1 text-xs font-medium text-emerald-800">
                    ✓ {totals.promoLabel}
                  </p>
                )}
                {totals.promoError && (
                  <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                    {totals.promoError}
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
                          ? "Card payment link (sent after we confirm your order)"
                          : "رابط دفع بالبطاقة (يُرسل بعد تأكيد الطلب)",
                    },
                    {
                      id: "bank_transfer",
                      label:
                        lang === "en"
                          ? "Bank transfer (details sent after confirmation)"
                          : "تحويل بنكي (تُرسل البيانات بعد تأكيد الطلب)",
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
          <div className="border-t border-[#14261E]/10 bg-white/95 p-4 shadow-[0_-12px_30px_rgba(20,38,30,.06)] backdrop-blur-md sm:p-5">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#14261E]/70">{t("subtotal")}</span>
                <span>{formatPrice(totals.subtotal, lang)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>{t("discount")}</span>
                  <span>- {formatPrice(totals.discountAmount, lang)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#14261E]/70">{t("shippingFee")}</span>
                <span>
                  {totals.shippingFee === 0
                    ? t("freeShipping")
                    : formatPrice(totals.shippingFee, lang)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#14261E]/70">{t("vatLabel")}</span>
                <span>{formatPrice(totals.vatAmount, lang)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-[#14261E]/15 pt-3 text-sm font-bold">
                <span>{t("grandTotal")}</span>
                <span className="text-[#9E2A2B]">
                  {formatPrice(totals.totalAmount, lang)}
                </span>
              </div>
            </div>

            {step === "cart" ? (
              <button
                type="button"
                onClick={handleCheckoutStart}
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 bg-[#14261E] text-xs font-bold text-[#FBF9F5] shadow-[4px_4px_0_#9E2A2B] transition-all hover:-translate-y-0.5 hover:bg-[#263F35]"
              >
                {user ? t("proceedToCheckout") : t("signInToCheckout")}
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="mt-4 flex h-12 w-full items-center justify-center bg-[#9E2A2B] text-xs font-bold text-[#FFFFFF] shadow-[4px_4px_0_#C59B27] transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "..."
                  : `${t("confirmAndPay")} (${formatPrice(totals.totalAmount, lang)})`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

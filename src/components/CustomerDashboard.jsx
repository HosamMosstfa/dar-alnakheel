import { useState, useEffect } from "react";
import {
  Package,
  Bookmark,
  User,
  ArrowRight,
  FileText,
  Trash2,
  ExternalLink,
  Save,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import { ORDER_STATUS_META } from "../data/catalog.js";
import { formatPrice } from "../utils/pricing.js";
import { resolveCalligraphyFont } from "../utils/fontHelper.js";
import InvoiceModal from "./InvoiceModal.jsx";

const DEMO_SPECIMENS_KEY = "dar_alnakheel_demo_specimens";

function sortOrdersNewestFirst(orders) {
  return [...orders].sort(
    (a, b) =>
      (Date.parse(b.created_at || "") || 0) -
      (Date.parse(a.created_at || "") || 0),
  );
}

const TIMELINE_STEPS = [
  { key: "pending_review", step: 1, ar: "مراجعة النص", en: "Review" },
  { key: "in_production", step: 2, ar: "التخطيط والطباعة", en: "Calligraphy" },
  { key: "shipped", step: 3, ar: "الشحن المؤمّن", en: "Shipped" },
  { key: "completed", step: 4, ar: "تم التسليم", en: "Delivered" },
];

export default function CustomerDashboard({
  onBackToStore,
  onLoadSpecimenToLab,
}) {
  const { user, profile, updateProfile, deleteAccount } = useAuth();
  const { t, lang, isRTL } = useLanguage();
  const { showToast, confirmAction } = useToast();

  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [specimens, setSpecimens] = useState([]);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);

  const [fullName, setFullName] = useState(() => profile?.full_name || "");
  const [phone, setPhone] = useState(() => profile?.phone || "");
  const [city, setCity] = useState(() => profile?.city || "الدمام");
  const [address, setAddress] = useState(() => profile?.address || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadData() {
      if (!user) {
        setLoadingData(false);
        return;
      }
      setLoadingData(true);
      setLoadError("");
      try {
      if (isSupabaseConfigured && supabase) {
        const [ordersRes, specimensRes] = await Promise.all([
          supabase
            .from("orders")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("saved_specimens")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
        ]);
        if (ordersRes.error) throw new Error(ordersRes.error.message);
        if (active && specimensRes.error) {
          showToast(specimensRes.error.message, "error");
        }
        if (active) {
          let localOrders = [];
          try {
            const parsed = JSON.parse(
              localStorage.getItem("dar_alnakheel_demo_orders") || "[]",
            );
            localOrders = Array.isArray(parsed)
              ? parsed.filter(
                  (order) =>
                    order.user_id === user.id ||
                    order.customer_email === user.email,
                )
              : [];
          } catch {
            localOrders = [];
          }
          const remoteOrders = ordersRes.data || [];
          const remoteKeys = new Set(
            remoteOrders.map((order) => order.order_number),
          );
          setOrders(sortOrdersNewestFirst([
            ...remoteOrders,
            ...localOrders.filter(
              (order) => !remoteKeys.has(order.order_number),
            ),
          ]));
          setSpecimens(specimensRes.error ? [] : specimensRes.data || []);
        }
      } else {
        let allOrders = [];
        let allSpecs = [];
        try {
          const parsedOrders = JSON.parse(
            localStorage.getItem("dar_alnakheel_demo_orders") || "[]",
          );
          allOrders = Array.isArray(parsedOrders) ? parsedOrders : [];
        } catch {
          allOrders = [];
        }
        try {
          const parsedSpecs = JSON.parse(
            localStorage.getItem(DEMO_SPECIMENS_KEY) || "[]",
          );
          allSpecs = Array.isArray(parsedSpecs) ? parsedSpecs : [];
        } catch {
          allSpecs = [];
        }
        if (active) {
          setOrders(sortOrdersNewestFirst(
            allOrders.filter(
              (o) => o.user_id === user.id || o.customer_email === user.email,
            ),
          ));
          setSpecimens(
            allSpecs.filter((s) => !s.user_id || s.user_id === user.id),
          );
        }
      }
      } catch (error) {
        if (active) {
          setLoadError(error?.message || "account-load-failed");
        }
      } finally {
        if (active) setLoadingData(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [user, showToast]);

  const handleDeleteSpecimen = async (id) => {
    if (
      !(await confirmAction(t("confirmDeleteDraft"), {
        confirmLabel: t("delete"),
        variant: "danger",
      }))
    ) {
      return;
    }
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from("saved_specimens").delete().eq("id", id);
        if (error) throw new Error(error.message);
      } else {
        let stored = [];
        try {
          const parsed = JSON.parse(
            localStorage.getItem(DEMO_SPECIMENS_KEY) || "[]",
          );
          stored = Array.isArray(parsed) ? parsed : [];
        } catch {
          stored = [];
        }
        localStorage.setItem(
          DEMO_SPECIMENS_KEY,
          JSON.stringify(stored.filter((s) => s.id !== id)),
        );
      }
      setSpecimens((prev) => prev.filter((s) => s.id !== id));
      showToast(lang === "en" ? "Draft removed" : "تم حذف المسودة", "info");
    } catch (error) {
      showToast(error.message || (lang === "en" ? "Could not delete draft" : "تعذر حذف المسودة"), "error");
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updatedProfile = await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
      });
      if (updatedProfile) {
        const orderProfile = {
          customer_name: updatedProfile.full_name,
          customer_email: updatedProfile.email,
          customer_phone: updatedProfile.phone,
          shipping_city: updatedProfile.city,
          shipping_address: updatedProfile.address,
        };
        setOrders((previous) =>
          previous.map((order) => ({ ...order, ...orderProfile })),
        );
        setSelectedInvoiceOrder((previous) =>
          previous ? { ...previous, ...orderProfile } : previous,
        );
      }
      showToast(lang === "en" ? "Profile updated" : "تم حفظ التعديلات بنجاح");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !(await confirmAction(t("deleteAccountConfirm"), {
        confirmLabel: t("deleteAccount"),
        variant: "danger",
      }))
    ) {
      return;
    }
    setDeletingAccount(true);
    try {
      await deleteAccount();
      showToast(t("accountDeleted"));
      onBackToStore();
    } catch (error) {
      showToast(error.message || t("deleteAccountError"), "error");
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <section className="animate-fade-up mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14261E]/15 pb-6">
        <div>
          <h1 className="font-amiri text-2xl font-bold sm:text-3xl">
            {t("dashTitle")}
          </h1>
          <p className="mt-1 text-xs text-[#14261E]/70">{t("dashSubtitle")}</p>
        </div>
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 border border-[#14261E] px-4 py-2 text-xs font-medium transition-colors hover:bg-[#14261E] hover:text-[#FBF9F5]"
        >
          <ArrowRight className={`h-4 w-4 ${isRTL ? "" : "rotate-180"}`} />
          <span>{t("backToStore")}</span>
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#14261E]/15 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === "orders"
              ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
              : "border-[#14261E]/25 bg-white text-[#14261E]"
          }`}
        >
          <Package className="h-4 w-4" />
          <span>
            {t("dashTabOrders")} ({orders.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("specimens")}
          className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === "specimens"
              ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
              : "border-[#14261E]/25 bg-white text-[#14261E]"
          }`}
        >
          <Bookmark className="h-4 w-4" />
          <span>
            {t("dashTabDrafts")} ({specimens.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === "profile"
              ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
              : "border-[#14261E]/25 bg-white text-[#14261E]"
          }`}
        >
          <User className="h-4 w-4" />
          <span>{t("dashTabProfile")}</span>
        </button>
      </div>

      {activeTab === "orders" && (
        <div className="mt-6 space-y-4">
          {loadingData ? (
            <div className="h-36 animate-pulse border border-[#14261E]/15 bg-white/60" />
          ) : loadError ? (
            <div className="border border-[#9E2A2B]/25 bg-[#9E2A2B]/5 p-8 text-center text-sm text-[#9E2A2B]">
              {loadError === "account-load-failed"
                ? lang === "en"
                  ? "Could not load account data."
                  : "تعذر تحميل بيانات الحساب."
                : loadError}
            </div>
          ) : orders.length === 0 ? (
            <div className="border border-[#14261E]/20 bg-white p-10 text-center text-sm text-[#14261E]/65">
              {t("noOrdersYet")}
            </div>
          ) : (
            orders.map((order) => {
              const meta = ORDER_STATUS_META[order.status] || {
                step: 1,
                label: order.status,
                labelEn: order.status,
                badgeClass: "bg-stone-100 text-stone-800",
              };
              return (
                <div
                  key={order.id}
                  className="border border-[#14261E]/25 bg-white p-5 transition-shadow hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14261E]/10 pb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm font-bold text-[#9E2A2B]">
                        {order.order_number}
                      </span>
                      <span
                        className={`px-2.5 py-1 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {lang === "en" ? meta.labelEn : meta.label}
                      </span>
                      {order.tracking_number && (
                        <span className="border border-[#14261E]/20 bg-[#FBF9F5] px-2 py-0.5 font-mono text-xs">
                          #{order.tracking_number}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <strong className="font-amiri text-lg">
                        {formatPrice(order.total_amount, lang)}
                      </strong>
                      <button
                        type="button"
                        onClick={() => setSelectedInvoiceOrder(order)}
                        className="inline-flex items-center gap-1.5 border border-[#14261E] px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[#14261E] hover:text-[#FBF9F5]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>{t("taxInvoice")}</span>
                      </button>
                    </div>
                  </div>

                  {meta.step > 0 && (
                    <div className="my-4 grid grid-cols-4 gap-2">
                      {TIMELINE_STEPS.map((st) => {
                        const done = meta.step >= st.step;
                        return (
                          <div key={st.key} className="space-y-1">
                            <div
                              className={`h-1.5 w-full transition-all ${
                                done ? "bg-[#9E2A2B]" : "bg-[#14261E]/15"
                              }`}
                            />
                            <span
                              className={`block text-[10px] font-semibold ${
                                done ? "text-[#9E2A2B]" : "opacity-50"
                              }`}
                            >
                              {lang === "en" ? st.en : st.ar}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-2 space-y-1 text-xs">
                    {(order.items || []).map((item, idx) => (
                      <div key={idx}>
                        • {item.title} × {item.quantity} ({item.sizeLabel})
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "specimens" && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {specimens.map((spec) => {
            const fObj = resolveCalligraphyFont(spec.fontClass || spec.font);
            const textContent =
              spec.custom_text ||
              spec.text_content ||
              spec.text ||
              "";
            return (
              <div
                key={spec.id}
                className="letterpress-card border border-[#14261E]/25 bg-white p-5"
              >
                <span className="text-xs font-semibold text-[#9E2A2B]">
                  {lang === "en" ? fObj.labelEn : fObj.labelAr}
                </span>
                <div
                  dir="rtl"
                  className="my-4 border border-[#14261E]/10 bg-[#FBF9F5] p-4 text-center"
                >
                  <p
                    style={{ fontFamily: fObj.fontFamily }}
                    className={`${fObj.className} text-2xl`}
                  >
                    {textContent}
                  </p>
                </div>
                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      onLoadSpecimenToLab({
                        ...spec,
                        font_id: fObj.id,
                        text_content: textContent,
                      })
                    }
                    className="inline-flex items-center gap-1.5 bg-[#14261E] px-3.5 py-2 text-xs font-semibold text-[#FBF9F5] hover:bg-[#9E2A2B]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{t("openInLab")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSpecimen(spec.id)}
                    className="border border-rose-200 p-2 text-rose-700 hover:bg-rose-700 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-6 max-w-2xl space-y-4 border border-[#14261E]/25 bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {t("fullName")}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {t("phone")}
              </label>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-2 text-left text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {t("city")}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {t("email")}
              </label>
              <input
                type="email"
                disabled
                dir="ltr"
                value={profile?.email || ""}
                className="w-full border border-[#14261E]/20 bg-[#FBF9F5] px-3 py-2 text-left text-sm opacity-65"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {t("address")}
            </label>
            <textarea
              rows="2"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#14261E]/10 pt-4">
            <button
              type="submit"
              disabled={savingProfile || deletingAccount}
              className="inline-flex items-center gap-2 bg-[#14261E] px-6 py-3 text-xs font-semibold text-[#FBF9F5] hover:bg-[#9E2A2B] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{savingProfile ? "..." : t("saveChanges")}</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={savingProfile || deletingAccount}
              className="inline-flex items-center gap-2 border border-rose-700 px-4 py-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-700 hover:text-white disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              <span>
                {deletingAccount ? t("deletingAccount") : t("deleteAccount")}
              </span>
            </button>
          </div>
        </form>
      )}

      {selectedInvoiceOrder && (
        <InvoiceModal
          order={selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}
    </section>
  );
}

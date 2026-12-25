import { useState, useEffect } from "react";
import {
  BarChart3,
  ArrowRight,
  Save,
  Truck,
  Package,
  Layers,
  Plus,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
  User,
  MapPin,
  Phone,
  Calendar,
  ChevronDown,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase.mjs";
import { ORDER_STATUS_META } from "../data/catalog.mjs";
import { formatPrice } from "../utils/pricing.mjs";
import { nowIsoString } from "../utils/idGenerator.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../utils/productsService.mjs";
import {
  CALLIGRAPHY_FONTS,
  resolveCalligraphyFont,
} from "../utils/fontHelper.mjs";

const EMPTY_PRODUCT = {
  title: "",
  category: "معلقات شعرية",
  script: "النسخ الأميري المشكول",
  year: "2026",
  basePrice: 280,
  dimensions: "50 × 70 سم",
  paper: "ورق قطني فاخر 320 جم",
  ink: "حبر كربوني أسود",
  edition: "نسخة مفتوحة",
  excerpt: "",
  fontClass: "font-amiri",
  description: "",
  isActive: true,
};

const STATUS_BADGE_STYLES = {
  pending: "border-[#C59B27]/40 bg-[#C59B27]/12 text-[#7A5A11]",
  processing: "border-sky-700/30 bg-sky-50 text-sky-900",
  shipped: "border-indigo-700/30 bg-indigo-50 text-indigo-900",
  completed: "border-[#14261E]/30 bg-[#14261E]/10 text-[#14261E]",
  cancelled: "border-[#9E2A2B]/35 bg-[#9E2A2B]/10 text-[#9E2A2B]",
};

const INPUT_LABEL_CLASS =
  "mb-1.5 flex items-center justify-between text-[11px] font-bold tracking-wide text-[#14261E]/75";

const INPUT_SHELL_BASE =
  "flex h-11 w-full items-center overflow-hidden border bg-white shadow-[inset_0_1px_2px_rgba(20,38,30,0.04)] transition-all duration-150 focus-within:ring-2";

const INPUT_SHELL_DEFAULT =
  "border-[#14261E]/22 hover:border-[#14261E]/45 focus-within:border-[#14261E] focus-within:ring-[#14261E]/10";

const INPUT_SHELL_DIRTY =
  "border-[#C59B27] bg-[#C59B27]/[0.03] focus-within:border-[#C59B27] focus-within:ring-[#C59B27]/15";

async function getOrdersList() {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    // Real mode shows database orders only; demo orders never mix in.
    return data || [];
  }
  try {
    const parsed = JSON.parse(
      localStorage.getItem("dar_alnakheel_demo_orders") || "[]",
    );
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AdminDashboard({ onBackToStore }) {
  const { t, lang, isRTL } = useLanguage();
  const { showToast, confirmAction } = useToast();

  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [savingId, setSavingId] = useState(null);

  const [products, setProducts] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [initialProductForm, setInitialProductForm] = useState(EMPTY_PRODUCT);
  const [showProductModal, setShowProductModal] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getOrdersList(), fetchProducts({ includeInactive: true })])
      .then(([ordersData, productsData]) => {
        if (active) {
          setOrders(ordersData);
          setProducts(productsData);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error?.message || "تعذر تحميل بيانات لوحة الإدارة.");
        }
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateOrder = async (orderId, updates) => {
    setSavingId(orderId);
    try {
      const targetOrder = orders.find((order) => order.id === orderId);
      const isLocalOrder =
        !targetOrder || String(targetOrder.id || "").startsWith("ord-");

      if (isSupabaseConfigured && supabase && !isLocalOrder) {
        const { error } = await supabase
          .from("orders")
          .update({ ...updates, updated_at: nowIsoString() })
          .eq("id", orderId);
        if (error) throw new Error(error.message);
        setOrders(await getOrdersList());
      } else {
        let storedLocal = [];
        try {
          const parsed = JSON.parse(
            localStorage.getItem("dar_alnakheel_demo_orders") || "[]",
          );
          storedLocal = Array.isArray(parsed) ? parsed : [];
        } catch {
          storedLocal = [];
        }
        const updated = storedLocal.map((order) =>
          order.id === orderId ? { ...order, ...updates } : order,
        );
        localStorage.setItem(
          "dar_alnakheel_demo_orders",
          JSON.stringify(updated),
        );
        setOrders(await getOrdersList());
      }
      showToast(lang === "en" ? "Order updated" : "تم تحديث الطلب بنجاح");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSavingId(null);
    }
  };

  const openEditProduct = (product) => {
    const resolved = resolveCalligraphyFont(
      product.fontClass || product.script,
    );
    const nextProductForm = { ...product, fontClass: resolved.className };
    setEditingProduct(product);
    setProductForm(nextProductForm);
    setInitialProductForm(nextProductForm);
    setShowProductModal(true);
  };

  const closeProductModal = async () => {
    if (
      JSON.stringify(productForm) !== JSON.stringify(initialProductForm) &&
      !(await confirmAction(t("confirmDiscardProduct"), {
        confirmLabel: t("discardChanges"),
        variant: "danger",
      }))
    ) {
      return;
    }
    setShowProductModal(false);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, productForm);
      } else {
        await createProduct(productForm);
      }
      setProducts(await fetchProducts({ includeInactive: true }));
      setShowProductModal(false);
      showToast(lang === "en" ? "Product saved" : "تم حفظ المنتج");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSavingProduct(false);
    }
  };

  const activeModalFont = resolveCalligraphyFont(productForm.fontClass);

  // Revenue counts fulfilled orders only, not pending or cancelled ones.
  const totalRevenue = orders
    .filter((o) => ["shipped", "completed"].includes(o.status))
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const activeCount = orders.filter(
    (o) => !["completed", "cancelled"].includes(o.status),
  ).length;
  const totalVat = orders
    .filter((o) => ["shipped", "completed"].includes(o.status))
    .reduce((sum, o) => sum + Number(o.vat_amount || 0), 0);

  const visibleOrders =
    filterStatus === "all"
      ? orders
      : orders.filter((o) => o.status === filterStatus);

  return (
    <section
      id="admin-dashboard"
      className="admin-dashboard animate-fade-up mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14261E]/15 pb-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="h-7 w-7 text-[#9E2A2B]" />
          <div>
            <h1 className="font-amiri text-2xl font-bold sm:text-3xl">
              {t("adminTitle")}
            </h1>
            <p className="text-xs text-[#14261E]/70">{t("adminSubtitle")}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 border border-[#14261E] px-4 py-2 text-xs font-medium hover:bg-[#14261E] hover:text-[#FBF9F5]"
        >
          <ArrowRight className={`h-4 w-4 ${isRTL ? "" : "rotate-180"}`} />
          <span>{t("backToStore")}</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="admin-stat admin-stat-primary border border-[#14261E] bg-[#14261E] p-5 text-[#FBF9F5] shadow-[4px_4px_0px_0px_#9E2A2B] sm:p-6">
          <span className="text-xs opacity-75">{t("totalRevenue")}</span>
          <p className="font-amiri mt-2 text-3xl font-bold">
            {formatPrice(totalRevenue, lang)}
          </p>
        </div>
        <div className="admin-stat border border-[#14261E]/25 bg-white p-5 sm:p-6">
          <span className="text-xs text-[#14261E]/65">{t("activeOrders")}</span>
          <p className="font-amiri mt-2 text-3xl font-bold text-[#9E2A2B]">
            {activeCount}
          </p>
        </div>
        <div className="admin-stat border border-[#14261E]/25 bg-white p-5 sm:p-6">
          <span className="text-xs text-[#14261E]/65">{t("collectedVat")}</span>
          <p className="font-amiri mt-2 text-3xl font-bold">
            {formatPrice(totalVat, lang)}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#14261E]/15 pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-semibold ${
              activeTab === "orders"
                ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
                : "border-[#14261E]/25 bg-white text-[#14261E]"
            }`}
          >
            <Package className="h-4 w-4" />
            <span>
              {t("adminTabOrders")} ({orders.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-semibold ${
              activeTab === "products"
                ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
                : "border-[#14261E]/25 bg-white text-[#14261E]"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>
              {t("adminTabProducts")} ({products.length})
            </span>
          </button>
        </div>

        {activeTab === "products" && (
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setProductForm(EMPTY_PRODUCT);
              setInitialProductForm(EMPTY_PRODUCT);
              setShowProductModal(true);
            }}
            className="inline-flex items-center gap-1.5 bg-[#9E2A2B] px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>{t("addNewProduct")}</span>
          </button>
        )}
      </div>

      {activeTab === "orders" ? (
        <>
          {loadingData && (
            <div className="mt-6 grid gap-4">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="h-48 animate-pulse border border-[#14261E]/15 bg-white/60"
                />
              ))}
            </div>
          )}
          {loadError && (
            <div className="mt-6 border border-[#9E2A2B]/30 bg-[#9E2A2B]/5 p-5 text-sm text-[#9E2A2B]">
              {loadError}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterStatus("all")}
              className={`border px-3 py-1.5 text-xs ${
                filterStatus === "all"
                  ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
                  : "border-[#14261E]/25 bg-white"
              }`}
            >
              {t("catAll")} ({orders.length})
            </button>
            {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterStatus(key)}
                className={`border px-3 py-1.5 text-xs ${
                  filterStatus === key
                    ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
                    : "border-[#14261E]/25 bg-white"
                }`}
              >
                {lang === "en" ? meta.labelEn : meta.label}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-5">
            {visibleOrders.length === 0 ? (
              loadingData ? null : loadError ? null : (
                <div className="border border-[#14261E]/20 bg-white p-8 text-center text-sm text-[#14261E]/65">
                  {t("noOrdersYet")}
                </div>
              )
            ) : (
              visibleOrders.map((order) => (
                <AdminOrderRow
                  key={`${order.id}:${order.status}:${order.tracking_number || ""}:${order.total_amount}`}
                  order={order}
                  saving={savingId === order.id}
                  lang={lang}
                  t={t}
                  confirmAction={confirmAction}
                  onSave={(updates) => handleUpdateOrder(order.id, updates)}
                />
              ))
            )}
          </div>
        </>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {loadingData
            ? [1, 2].map((item) => (
                <div
                  key={item}
                  className="h-56 animate-pulse border border-[#14261E]/15 bg-white/60"
                />
              ))
            : products.map((product) => {
                const cardFont = resolveCalligraphyFont(
                  product.fontClass || product.script,
                );
                return (
                  <div
                    key={product.id}
                    className="letterpress-card border border-[#14261E]/25 bg-white p-5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs font-semibold text-[#9E2A2B]">
                          {product.category}
                        </span>
                        <h3 className="font-amiri mt-1 text-xl font-bold">
                          {product.title}
                        </h3>
                      </div>
                      <strong className="font-amiri text-lg">
                        {formatPrice(product.basePrice, lang)}
                      </strong>
                    </div>

                    <div
                      dir="rtl"
                      className="my-3 border border-[#14261E]/10 bg-[#FBF9F5] p-3 text-center"
                    >
                      <p
                        style={{ fontFamily: cardFont.fontFamily }}
                        className={`${cardFont.className} text-xl`}
                      >
                        {product.excerpt}
                      </p>
                    </div>

                    <div className="mt-4 flex justify-end gap-2 border-t border-[#14261E]/10 pt-3">
                      <button
                        type="button"
                        onClick={async () => {
                          const action = product.isActive ? "hide" : "show";
                          if (
                            !(await confirmAction(
                              t("confirmProductVisibility", {
                                action: t(action),
                                title: product.title,
                              }),
                              { confirmLabel: t(action) },
                            ))
                          ) {
                            return;
                          }
                          try {
                            await updateProduct(product.id, {
                              ...product,
                              isActive: !product.isActive,
                            });
                            setProducts(
                              await fetchProducts({ includeInactive: true }),
                            );
                            showToast(
                              lang === "en"
                                ? "Product visibility updated"
                                : "تم تحديث ظهور المنتج",
                            );
                          } catch (error) {
                            showToast(error.message, "error");
                          }
                        }}
                        className="inline-flex items-center gap-1 border border-[#14261E]/25 px-2.5 py-1.5 text-xs"
                      >
                        {product.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        <span>{product.isActive ? t("hide") : t("show")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditProduct(product)}
                        className="inline-flex items-center gap-1 bg-[#14261E] px-3 py-1.5 text-xs text-[#FBF9F5]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{t("edit")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (
                            !(await confirmAction(
                              t("confirmDeleteProduct", {
                                title: product.title,
                              }),
                              {
                                confirmLabel: t("delete"),
                                variant: "danger",
                              },
                            ))
                          ) {
                            return;
                          }
                          try {
                            await deleteProduct(product.id);
                            setProducts(
                              await fetchProducts({ includeInactive: true }),
                            );
                            showToast(
                              lang === "en"
                                ? "Product deleted"
                                : "تم حذف المنتج",
                            );
                          } catch (error) {
                            showToast(error.message, "error");
                          }
                        }}
                        className="border border-rose-200 p-1.5 text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
        </div>
      )}

      {showProductModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14261E]/75 p-4"
          onClick={closeProductModal}
        >
          <div
            className="animate-modal-pop my-4 max-h-[92vh] w-full max-w-xl overflow-y-auto border border-[#14261E] bg-[#FBF9F5] p-5 shadow-2xl sm:my-8 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#14261E]/15 pb-3.5">
              <h3 className="font-amiri text-xl font-bold">
                {editingProduct ? t("edit") : t("addNewProduct")}
              </h3>
              <button
                type="button"
                onClick={closeProductModal}
                className="flex h-8 w-8 items-center justify-center border border-[#14261E]/15 bg-white text-[#14261E]/70 hover:border-[#14261E] hover:text-[#14261E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              className="mt-5 space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.5fr_1fr]">
                <label className="block">
                  <span className={INPUT_LABEL_CLASS}>
                    <span>{lang === "en" ? "Title" : "العنوان"} *</span>
                  </span>
                  <div className={`${INPUT_SHELL_BASE} ${INPUT_SHELL_DEFAULT}`}>
                    <input
                      type="text"
                      required
                      value={productForm.title}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          title: e.target.value,
                        })
                      }
                      className="h-full w-full bg-transparent px-3.5 text-xs font-medium text-[#14261E] placeholder:text-[#14261E]/35 focus:outline-none"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className={INPUT_LABEL_CLASS}>
                    <span>
                      {lang === "en" ? "Price (SAR)" : "السعر الأساسي"} *
                    </span>
                  </span>
                  <div className={`${INPUT_SHELL_BASE} ${INPUT_SHELL_DEFAULT}`}>
                    <input
                      type="number"
                      dir="ltr"
                      required
                      min="0"
                      value={productForm.basePrice}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          basePrice: Number(e.target.value),
                        })
                      }
                      className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-left font-mono text-sm font-bold tabular-nums text-[#14261E] focus:outline-none"
                    />
                    <span className="flex h-full shrink-0 items-center border-s border-[#14261E]/12 bg-[#FBF9F5] px-3 text-[11px] font-bold text-[#14261E]/65">
                      {lang === "en" ? "SAR" : "ر.س"}
                    </span>
                  </div>
                </label>
              </div>

              <label className="block">
                <span className={INPUT_LABEL_CLASS}>
                  <span>{t("labFontLabel")}</span>
                </span>
                <div
                  className={`relative ${INPUT_SHELL_BASE} ${INPUT_SHELL_DEFAULT}`}
                >
                  <select
                    value={activeModalFont.className}
                    onChange={(e) => {
                      const chosen = resolveCalligraphyFont(e.target.value);
                      setProductForm({
                        ...productForm,
                        fontClass: chosen.className,
                        script: chosen.labelAr,
                      });
                    }}
                    className="h-full w-full appearance-none bg-transparent ps-3.5 pe-10 text-xs font-semibold text-[#14261E] focus:outline-none"
                  >
                    {CALLIGRAPHY_FONTS.map((f) => (
                      <option key={f.id} value={f.className}>
                        {lang === "en" ? f.labelEn : f.labelAr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute end-3 h-4 w-4 text-[#14261E]/60" />
                </div>
              </label>

              <label className="block">
                <span className={INPUT_LABEL_CLASS}>
                  <span>
                    {lang === "en" ? "Arabic Calligraphic Text" : "النص الخطي"}{" "}
                    *
                  </span>
                </span>
                <div className="border border-[#14261E]/22 bg-white shadow-[inset_0_1px_2px_rgba(20,38,30,0.04)] transition-all focus-within:border-[#14261E] focus-within:ring-2 focus-within:ring-[#14261E]/10">
                  <input
                    type="text"
                    dir="rtl"
                    required
                    value={productForm.excerpt}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        excerpt: e.target.value,
                      })
                    }
                    style={{ fontFamily: activeModalFont.fontFamily }}
                    className={`${activeModalFont.className} h-14 w-full bg-transparent px-4 text-xl text-[#14261E] focus:outline-none`}
                  />
                </div>
              </label>

              <div className="flex justify-end gap-2.5 border-t border-[#14261E]/12 pt-4">
                <button
                  type="button"
                  onClick={closeProductModal}
                  className="h-10 border border-[#14261E]/25 bg-white px-5 text-xs font-medium text-[#14261E] hover:border-[#14261E]"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="h-10 bg-[#14261E] px-6 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#9E2A2B] disabled:opacity-60"
                >
                  {t("saveProduct")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

function AdminOrderRow({ order, saving, lang, t, confirmAction, onSave }) {
  const [status, setStatus] = useState(order.status);
  const [trackingNumber, setTrackingNumber] = useState(
    order.tracking_number || "",
  );
  const [rowError, setRowError] = useState("");

  const isStatusDirty = status !== order.status;
  const isTrackingDirty =
    trackingNumber.trim() !== (order.tracking_number || "").trim();
  const hasUnsavedChanges = isStatusDirty || isTrackingDirty;

  const parsedDate = order.created_at ? new Date(order.created_at) : null;
  const formattedDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString(lang === "en" ? "en-SA" : "ar-SA", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : null;

  const statusLabel =
    lang === "en"
      ? ORDER_STATUS_META[status]?.labelEn || status
      : ORDER_STATUS_META[status]?.label || status;

  const badgeStyle =
    STATUS_BADGE_STYLES[status] ||
    "border-[#C59B27]/35 bg-[#C59B27]/10 text-[#7A5A11]";

  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <article className="admin-order-row overflow-hidden border border-[#14261E]/20 bg-white shadow-[0_1px_3px_rgba(20,38,30,0.05)]">
      {/* 1. رأس البطاقة: رقم الطلب + التاريخ + شارة الحالة */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14261E]/10 bg-[#FBF9F5]/85 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-bold tracking-wide text-[#9E2A2B]">
            #{order.order_number}
          </span>
          {formattedDate && (
            <span className="inline-flex items-center gap-1.5 border-s border-[#14261E]/15 ps-3 text-xs text-[#14261E]/60">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{formattedDate}</span>
            </span>
          )}
        </div>

        <span
          className={`inline-flex items-center border px-2.5 py-1 text-xs font-bold ${badgeStyle}`}
        >
          {statusLabel}
        </span>
      </div>

      {/* 2. المحتوى الرئيسي: بيانات العميل + لوحة إدارة الطلب */}
      <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-12 lg:items-start">
        {/* بيانات العميل والتوصيل */}
        <div className="space-y-3 lg:col-span-4">
          <div className="text-[11px] font-bold tracking-wide text-[#14261E]/55">
            {lang === "en" ? "Customer & Shipping" : "بيانات العميل والتوصيل"}
          </div>

          <div className="space-y-2.5 text-xs text-[#14261E]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#14261E]/12 bg-[#FBF9F5] text-[#9E2A2B]">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm font-bold">
                {order.customer_name || "—"}
              </span>
            </div>

            {order.customer_phone && (
              <div className="flex items-center gap-2.5 text-[#14261E]/85">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#14261E]/12 bg-[#FBF9F5] text-[#14261E]/65">
                  <Phone className="h-3.5 w-3.5" />
                </span>
                <span dir="ltr" className="font-mono text-xs">
                  {order.customer_phone}
                </span>
              </div>
            )}

            <div className="flex items-start gap-2.5 text-[#14261E]/85">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#14261E]/12 bg-[#FBF9F5] text-[#14261E]/65">
                <MapPin className="h-3.5 w-3.5" />
              </span>
              <span className="pt-1 leading-relaxed">
                {[order.shipping_city, order.shipping_address]
                  .filter(Boolean)
                  .join(" — ") || "—"}
              </span>
            </div>
          </div>
        </div>

        {/* لوحة تحديث حالة الطلب والشحن */}
        <div className="border border-[#14261E]/15 bg-[#FBF9F5]/75 p-4 sm:p-5 lg:col-span-8">
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-[#14261E]/10 pb-2.5">
            <span className="text-[11px] font-bold tracking-wide text-[#14261E]/65">
              {lang === "en" ? "Order Controls" : "تحديث حالة الطلب والشحن"}
            </span>
            {hasUnsavedChanges && (
              <span className="border border-[#C59B27]/50 bg-[#C59B27]/15 px-2 py-0.5 text-[10px] font-bold text-[#7A5A11]">
                {lang === "en" ? "Unsaved changes" : "تعديلات غير محفوظة"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12 xl:grid-cols-[minmax(175px,1.05fr)_minmax(240px,1.65fr)_minmax(150px,0.85fr)_auto] xl:items-end">
            {/* 1. حالة الطلب — عرض متوسط متناسب مع نص الحالة */}
            <label className="block sm:col-span-5 xl:col-auto">
              <span className={INPUT_LABEL_CLASS}>
                <span>{lang === "en" ? "Order Status" : "حالة الطلب"}</span>
              </span>
              <div
                className={`relative ${INPUT_SHELL_BASE} ${
                  isStatusDirty ? INPUT_SHELL_DIRTY : INPUT_SHELL_DEFAULT
                }`}
              >
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-full w-full cursor-pointer appearance-none bg-transparent ps-3.5 pe-10 text-xs font-semibold text-[#14261E] focus:outline-none"
                >
                  {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {lang === "en" ? meta.labelEn : meta.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-3 h-4 w-4 text-[#14261E]/60" />
              </div>
            </label>

            {/* 2. رقم تتبع الشحنة — المساحة الأكبر لاستيعاب أرقام البوليصات الطويلة */}
            <label className="block sm:col-span-7 xl:col-auto">
              <span className={INPUT_LABEL_CLASS}>
                <span>
                  {lang === "en" ? "Tracking Number" : "رقم تتبع الشحنة"}
                </span>
              </span>
              <div
                className={`${INPUT_SHELL_BASE} ${
                  isTrackingDirty ? INPUT_SHELL_DIRTY : INPUT_SHELL_DEFAULT
                }`}
              >
                <span className="flex h-full shrink-0 items-center border-e border-[#14261E]/12 bg-[#FBF9F5] px-3 text-[#14261E]/60">
                  <Truck className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  maxLength={80}
                  placeholder={t("trackingNumber") || "e.g. SMSA-948201"}
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-left font-mono text-xs font-medium text-[#14261E] placeholder:font-sans placeholder:text-[#14261E]/35 focus:outline-none"
                />
                {trackingNumber && (
                  <button
                    type="button"
                    onClick={() => setTrackingNumber("")}
                    aria-label={lang === "en" ? "Clear tracking" : "مسح الرقم"}
                    className="me-1.5 flex h-6 w-6 shrink-0 items-center justify-center text-[#14261E]/40 hover:bg-[#14261E]/5 hover:text-[#9E2A2B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </label>

            {/* 3. المبلغ الإجمالي — عرض رقمي مدمج وموزون */}
            <label className="block sm:col-span-5 xl:col-auto">
              <span className={INPUT_LABEL_CLASS}>
                <span>
                  {lang === "en" ? "Total Amount" : "المبلغ الإجمالي"}
                </span>
              </span>
              <div
                className={`${INPUT_SHELL_BASE} ${
                  INPUT_SHELL_DEFAULT
                }`}
              >
                <input
                  type="text"
                  dir="ltr"
                  readOnly
                  aria-readonly="true"
                  title={lang === "en" ? "Order totals are fixed at checkout" : "إجمالي الطلب ثابت من وقت إنشاء الطلب"}
                  value={Number(order.total_amount || 0).toFixed(2)}
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-left font-mono text-sm font-bold tabular-nums text-[#14261E] focus:outline-none"
                />
                <span className="flex h-full shrink-0 items-center border-s border-[#14261E]/12 bg-[#FBF9F5] px-3 text-[11px] font-bold text-[#14261E]/70">
                  {lang === "en" ? "SAR" : "ر.س"}
                </span>
              </div>
            </label>

            {/* 4. زر الحفظ — بحجمه الطبيعي في نهاية الصف */}
            <div className="flex sm:col-span-7 sm:items-end sm:justify-end xl:col-auto">
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  if (!hasUnsavedChanges) return;
                  if (status === "shipped" && !trackingNumber.trim()) {
                    setRowError(lang === "en" ? "Enter a tracking number before marking the order as shipped." : "أدخل رقم التتبع قبل تعليم الطلب كمشحون.");
                    return;
                  }
                  setRowError("");
                  if (
                    !(await confirmAction(
                      t("confirmOrderUpdate", {
                        orderNumber: order.order_number,
                      }),
                      { confirmLabel: t("save") },
                    ))
                  ) {
                    return;
                  }
                  onSave({
                    status,
                    tracking_number: trackingNumber.trim(),
                  });
                }}
                className={`inline-flex h-11 w-full items-center justify-center gap-2 px-5 text-xs font-bold tracking-wide text-[#FBF9F5] transition-all duration-150 disabled:opacity-60 sm:w-auto sm:min-w-[132px] ${
                  hasUnsavedChanges
                    ? "bg-[#9E2A2B] shadow-[0_2px_6px_rgba(158,42,43,0.28)] hover:bg-[#14261E]"
                    : "bg-[#14261E] hover:bg-[#9E2A2B]"
                }`}
              >
                <Save className="h-4 w-4 shrink-0" />
                <span>{saving ? "..." : t("save")}</span>
              </button>
            </div>
          </div>
          {rowError && (
            <p role="alert" className="mt-3 text-xs font-semibold text-[#9E2A2B]">{rowError}</p>
          )}
        </div>
      </div>

      {/* 3. تفاصيل المنتجات المطلوبة */}
      <div className="border-t border-[#14261E]/10 bg-[#FBF9F5]/45 px-4 py-3.5 sm:px-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#14261E]/65">
          <span>
            {lang === "en"
              ? `Order Items (${items.length})`
              : `المنتجات المطلوبة (${items.length})`}
          </span>
          {Number(order.vat_amount) > 0 && (
            <span>
              {lang === "en" ? "Includes VAT: " : "شامل الضريبة: "}
              {formatPrice(order.vat_amount, lang)}
            </span>
          )}
        </div>

        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => (
              <div
                key={`${item.title || "item"}-${idx}`}
                className="flex items-center justify-between gap-3 border border-[#14261E]/12 bg-white px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#14261E]">
                    {item.title || "—"}
                  </p>
                  {item.sizeLabel && (
                    <p className="mt-0.5 text-[11px] text-[#14261E]/60">
                      {item.sizeLabel}
                    </p>
                  )}
                </div>
                <span className="shrink-0 border border-[#14261E]/15 bg-[#FBF9F5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#14261E]">
                  × {item.quantity || 1}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#14261E]/50">
            {lang === "en"
              ? "No item details recorded."
              : "لا توجد تفاصيل منتجات مسجلة."}
          </p>
        )}
      </div>
    </article>
  );
}

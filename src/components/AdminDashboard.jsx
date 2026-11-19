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
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import { ORDER_STATUS_META } from "../data/catalog.js";
import { formatPrice } from "../utils/pricing.js";
import { nowIsoString } from "../utils/idGenerator.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../utils/productsService.js";
import {
  CALLIGRAPHY_FONTS,
  resolveCalligraphyFont,
} from "../utils/fontHelper.js";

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

async function getOrdersList() {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    return data || [];
  }
  return JSON.parse(localStorage.getItem("dar_alnakheel_demo_orders") || "[]");
}

export default function AdminDashboard({ onBackToStore }) {
  const { t, lang, isRTL } = useLanguage();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [savingId, setSavingId] = useState(null);

  const [products, setProducts] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [showProductModal, setShowProductModal] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getOrdersList(),
      fetchProducts({ includeInactive: true }),
    ]).then(([ordersData, productsData]) => {
      if (active) {
        setOrders(ordersData);
        setProducts(productsData);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateOrder = async (orderId, updates) => {
    setSavingId(orderId);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from("orders")
          .update({ ...updates, updated_at: nowIsoString() })
          .eq("id", orderId);
        if (error) throw new Error(error.message);
        setOrders(await getOrdersList());
      } else {
        const updated = orders.map((o) =>
          o.id === orderId ? { ...o, ...updates } : o,
        );
        localStorage.setItem(
          "dar_alnakheel_demo_orders",
          JSON.stringify(updated),
        );
        setOrders(updated);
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
    setEditingProduct(product);
    setProductForm({ ...product, fontClass: resolved.className });
    setShowProductModal(true);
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

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const activeCount = orders.filter(
    (o) => !["completed", "cancelled"].includes(o.status),
  ).length;
  const totalVat = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.vat_amount || 0), 0);

  const visibleOrders =
    filterStatus === "all"
      ? orders
      : orders.filter((o) => o.status === filterStatus);

  return (
    <section className="animate-fade-up mx-auto max-w-6xl px-4 py-10 sm:px-6">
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

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-[#14261E] bg-[#14261E] p-6 text-[#FBF9F5] shadow-[4px_4px_0px_0px_#9E2A2B]">
          <span className="text-xs opacity-75">{t("totalRevenue")}</span>
          <p className="font-amiri mt-2 text-3xl font-bold">
            {formatPrice(totalRevenue, lang)}
          </p>
        </div>
        <div className="border border-[#14261E]/25 bg-white p-6">
          <span className="text-xs text-[#14261E]/65">{t("activeOrders")}</span>
          <p className="font-amiri mt-2 text-3xl font-bold text-[#9E2A2B]">
            {activeCount}
          </p>
        </div>
        <div className="border border-[#14261E]/25 bg-white p-6">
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

          <div className="mt-6 space-y-4">
            {visibleOrders.length === 0 ? (
              <div className="border border-[#14261E]/20 bg-white p-10 text-center text-sm">
                {t("noOrdersYet")}
              </div>
            ) : (
              visibleOrders.map((order) => (
                <AdminOrderRow
                  key={order.id}
                  order={order}
                  saving={savingId === order.id}
                  lang={lang}
                  t={t}
                  onSave={(updates) => handleUpdateOrder(order.id, updates)}
                />
              ))
            )}
          </div>
        </>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {products.map((product) => {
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
                      await updateProduct(product.id, {
                        ...product,
                        isActive: !product.isActive,
                      });
                      setProducts(
                        await fetchProducts({ includeInactive: true }),
                      );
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
                      await deleteProduct(product.id);
                      setProducts(
                        await fetchProducts({ includeInactive: true }),
                      );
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
          onClick={() => setShowProductModal(false)}
        >
          <div
            className="animate-modal-pop my-8 w-full max-w-xl border border-[#14261E] bg-[#FBF9F5] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#14261E]/15 pb-3">
              <h3 className="font-amiri text-xl font-bold">
                {t("addNewProduct")}
              </h3>
              <button type="button" onClick={() => setShowProductModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              className="mt-4 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold">
                    {lang === "en" ? "Title" : "العنوان"} *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.title}
                    onChange={(e) =>
                      setProductForm({ ...productForm, title: e.target.value })
                    }
                    className="w-full border border-[#14261E]/25 bg-white p-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">
                    {lang === "en" ? "Price (SAR)" : "السعر (ر.س)"} *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.basePrice}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        basePrice: Number(e.target.value),
                      })
                    }
                    className="w-full border border-[#14261E]/25 bg-white p-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  {t("labFontLabel")}
                </label>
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
                  className="w-full border border-[#14261E]/25 bg-white p-2"
                >
                  {CALLIGRAPHY_FONTS.map((f) => (
                    <option key={f.id} value={f.className}>
                      {lang === "en" ? f.labelEn : f.labelAr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  {lang === "en" ? "Arabic Calligraphic Text" : "النص الخطي"} *
                </label>
                <input
                  type="text"
                  dir="rtl"
                  required
                  value={productForm.excerpt}
                  onChange={(e) =>
                    setProductForm({ ...productForm, excerpt: e.target.value })
                  }
                  style={{ fontFamily: activeModalFont.fontFamily }}
                  className={`${activeModalFont.className} w-full border border-[#14261E]/25 bg-white p-2.5 text-xl`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="border border-[#14261E]/25 px-4 py-2"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="bg-[#14261E] px-5 py-2 font-semibold text-[#FBF9F5]"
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

function AdminOrderRow({ order, saving, lang, t, onSave }) {
  const [status, setStatus] = useState(order.status);
  const [trackingNumber, setTrackingNumber] = useState(
    order.tracking_number || "",
  );
  const [totalAmount, setTotalAmount] = useState(order.total_amount);

  return (
    <div className="border border-[#14261E]/25 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14261E]/10 pb-3">
        <div>
          <span className="font-mono text-sm font-bold text-[#9E2A2B]">
            {order.order_number}
          </span>
          <span className="mx-2 font-bold">{order.customer_name}</span>
          <span className="text-xs opacity-70">{order.shipping_city}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border border-[#14261E]/25 bg-[#FBF9F5] px-2.5 py-1.5 text-xs"
          >
            {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {lang === "en" ? meta.labelEn : meta.label}
              </option>
            ))}
          </select>

          <div className="flex items-center border border-[#14261E]/25 bg-[#FBF9F5] px-2">
            <Truck className="h-3.5 w-3.5 opacity-60" />
            <input
              type="text"
              dir="ltr"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder={t("trackingNumber")}
              className="w-24 bg-transparent px-1.5 py-1.5 text-left text-xs focus:outline-none"
            />
          </div>

          <input
            type="number"
            dir="ltr"
            value={totalAmount}
            onChange={(e) => setTotalAmount(Number(e.target.value))}
            className="w-20 border border-[#14261E]/25 bg-[#FBF9F5] px-2 py-1.5 text-left text-xs font-bold"
          />

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              onSave({
                status,
                tracking_number: trackingNumber,
                total_amount: totalAmount,
              })
            }
            className="inline-flex items-center gap-1 bg-[#14261E] px-3 py-1.5 text-xs font-semibold text-[#FBF9F5] hover:bg-[#9E2A2B]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "..." : t("save")}</span>
          </button>
        </div>
      </div>

      <div className="mt-2.5 space-y-1 text-xs">
        {(order.items || []).map((item, idx) => (
          <div key={idx}>
            • {item.title} × {item.quantity} ({item.sizeLabel})
          </div>
        ))}
      </div>
    </div>
  );
}

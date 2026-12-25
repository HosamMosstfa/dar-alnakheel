/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { calculateCartTotals } from "../utils/pricing.mjs";
import { generateId } from "../utils/idGenerator.js";
import { useLanguage } from "./LanguageContext.jsx";

const CartContext = createContext(null);
const CART_STORAGE_KEY = "dar_alnakheel_cart_v1";
const PROMO_STORAGE_KEY = "dar_alnakheel_promo_v1";

function sanitizeCartItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const quantity = Number(raw.quantity);
  const unitPrice = Number(raw.unitPrice);
  return {
    id: raw.id || generateId("cart"),
    title: String(raw.title || "مقتنى خطي"),
    font: String(raw.font || ""),
    sizeLabel: String(raw.sizeLabel || ""),
    frameLabel: String(raw.frameLabel || ""),
    paperLabel: String(raw.paperLabel || ""),
    customText: String(raw.customText || ""),
    productId: raw.productId ? String(raw.productId) : "",
    sizeId: String(raw.sizeId || ""),
    frameId: String(raw.frameId || ""),
    paperId: String(raw.paperId || ""),
    tahmir: Boolean(raw.tahmir),
    fontId: String(raw.fontId || ""),
    inkColor: String(raw.inkColor || ""),
    darkPaper: Boolean(raw.darkPaper),
    alignment: String(raw.alignment || ""),
    fontSize: Number.isFinite(Number(raw.fontSize)) ? Number(raw.fontSize) : 0,
    lineHeight: Number.isFinite(Number(raw.lineHeight)) ? Number(raw.lineHeight) : 0,
    unitPrice: Number.isFinite(unitPrice) ? Math.max(0, unitPrice) : 0,
    quantity: Number.isFinite(quantity)
      ? Math.max(1, Math.min(20, Math.trunc(quantity)))
      : 1,
  };
}

export function CartProvider({ children }) {
  const { lang } = useLanguage();
  const [items, setItems] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
      return Array.isArray(parsed)
        ? parsed.map(sanitizeCartItem).filter(Boolean)
        : [];
    } catch {
      return [];
    }
  });
  const [promoCode, setPromoCode] = useState(() => {
    try {
      return localStorage.getItem(PROMO_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // تجاهل
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(PROMO_STORAGE_KEY, promoCode);
    } catch {
      // تجاهل
    }
  }, [promoCode]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === CART_STORAGE_KEY) {
        try {
          const parsed = JSON.parse(e.newValue || "[]");
          if (Array.isArray(parsed)) setItems(parsed.map(sanitizeCartItem).filter(Boolean));
        } catch { /* ignore */ }
      }
      if (e.key === PROMO_STORAGE_KEY) setPromoCode(e.newValue || "");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addItem = useCallback((newItem) => {
    const sanitized = sanitizeCartItem({
      ...newItem,
      quantity: newItem?.quantity || 1,
    });
    if (!sanitized) return;

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.productId === sanitized.productId &&
          item.sizeId === sanitized.sizeId &&
          item.frameId === sanitized.frameId &&
          item.paperId === sanitized.paperId &&
          item.tahmir === sanitized.tahmir &&
          item.fontId === sanitized.fontId &&
          item.inkColor === sanitized.inkColor &&
          item.darkPaper === sanitized.darkPaper &&
          item.alignment === sanitized.alignment &&
          item.fontSize === sanitized.fontSize &&
          item.customText === sanitized.customText &&
          item.unitPrice === sanitized.unitPrice,
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: Math.min(
            20,
            updated[existingIndex].quantity + sanitized.quantity,
          ),
        };
        return updated;
      }
      return [...prev, sanitized];
    });
  }, []);

  const updateQuantity = useCallback((id, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const step = Number(delta);
          if (!Number.isFinite(step)) return item;
          const nextQty = item.quantity + Math.trunc(step);
          return nextQty <= 0
            ? null
            : { ...item, quantity: Math.min(20, nextQty) };
        })
        .filter(Boolean),
    );
  }, []);

  const removeItem = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setPromoCode("");
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const totals = useMemo(
    () => calculateCartTotals(items, promoCode, lang),
    [items, promoCode, lang],
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      isOpen,
      setIsOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      promoCode,
      setPromoCode,
      totals,
    }),
    [
      items,
      itemCount,
      isOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      promoCode,
      totals,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}

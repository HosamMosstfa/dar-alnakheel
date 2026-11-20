/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { calculateCartTotals } from "../utils/pricing.js";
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
    unitPrice: Number.isFinite(unitPrice) ? Math.max(0, unitPrice) : 0,
    quantity: Number.isFinite(quantity)
      ? Math.max(1, Math.min(99, Math.trunc(quantity)))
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

  const addItem = useCallback((newItem) => {
    const sanitized = sanitizeCartItem({
      ...newItem,
      quantity: newItem?.quantity || 1,
    });
    if (!sanitized) return;

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.title === sanitized.title &&
          item.font === sanitized.font &&
          item.sizeLabel === sanitized.sizeLabel &&
          item.frameLabel === sanitized.frameLabel &&
          item.paperLabel === sanitized.paperLabel &&
          item.customText === sanitized.customText &&
          item.unitPrice === sanitized.unitPrice,
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: Math.min(
            99,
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
          const nextQty = item.quantity + Number(delta || 0);
          return nextQty <= 0
            ? null
            : { ...item, quantity: Math.min(99, nextQty) };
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

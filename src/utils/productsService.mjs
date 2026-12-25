import { INITIAL_PRODUCTS } from "../data/catalog.mjs";
import { supabase, isSupabaseConfigured } from "../lib/supabase.mjs";
import { generateId } from "./idGenerator.js";

const DEMO_PRODUCTS_KEY = "dar_alnakheel_demo_products_v1";

function getLocalProducts() {
  try {
    const raw = localStorage.getItem(DEMO_PRODUCTS_KEY);
    if (raw === null) {
      localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(INITIAL_PRODUCTS));
      return INITIAL_PRODUCTS;
    }
    const parsed = JSON.parse(raw);
    // An empty list is a real state (everything deleted); never resurrect
    // the seed catalog over it.
    return Array.isArray(parsed) ? parsed : INITIAL_PRODUCTS;
  } catch {
    return INITIAL_PRODUCTS;
  }
}

function normalizeRow(row) {
  return {
    ...row,
    titleEn: row.title_en ?? row.titleEn ?? "",
    basePrice: Number(row.base_price ?? row.basePrice ?? 0),
    fontClass: row.font_class ?? row.fontClass ?? "font-amiri",
    descriptionEn: row.description_en ?? row.descriptionEn ?? "",
    isActive: row.is_active ?? row.isActive ?? true,
  };
}

function toRow(item) {
  return {
    title: item.title,
    title_en: item.titleEn || "",
    category: item.category || "",
    script: item.script || "",
    year: item.year || "",
    base_price: item.basePrice,
    dimensions: item.dimensions || "",
    paper: item.paper || "",
    ink: item.ink || "",
    edition: item.edition || "نسخة مفتوحة",
    excerpt: item.excerpt || "",
    font_class: item.fontClass || "font-amiri",
    description: item.description || "",
    description_en: item.descriptionEn || "",
    is_active: item.isActive !== false,
  };
}

function validatePayload(payload) {
  const title = String(payload?.title || "").trim();
  if (!title) throw new Error("عنوان المنتج مطلوب.");
  const basePrice = Number(payload?.basePrice);
  if (!Number.isFinite(basePrice) || basePrice < 0) {
    throw new Error("سعر المنتج يجب أن يكون رقمًا غير سالب.");
  }
  return { ...payload, title, basePrice };
}

export async function fetchProducts({ includeInactive = false } = {}) {
  let list;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    list = (data || []).map(normalizeRow);
  } else {
    list = getLocalProducts();
  }

  return includeInactive ? list : list.filter((p) => p.isActive !== false);
}

export async function createProduct(payload) {
  const item = {
    ...validatePayload(payload),
    id: generateId("prod"),
    isActive: payload.isActive !== false,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("products")
      .insert([toRow(item)])
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalizeRow(data);
  }

  const current = getLocalProducts();
  localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify([item, ...current]));
  return item;
}

export async function updateProduct(id, payload) {
  const item = validatePayload(payload);
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("products")
      .update(toRow(item))
      .eq("id", id)
      .select();
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      throw new Error("لم يُحدَّث أي منتج. ربما حُذف أو لا تملك صلاحية تعديله.");
    }
    return normalizeRow(data[0]);
  }

  let found = false;
  const updated = getLocalProducts().map((p) => {
    if (p.id !== id) return p;
    found = true;
    return { ...p, ...item };
  });
  if (!found) throw new Error("المنتج غير موجود.");
  localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(updated));
  return updated.find((p) => p.id === id);
}

export async function deleteProduct(id) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .select();
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      throw new Error("لم يُحذف أي منتج. ربما حُذف مسبقًا أو لا تملك الصلاحية.");
    }
    return;
  }
  const current = getLocalProducts();
  const filtered = current.filter((p) => p.id !== id);
  if (filtered.length === current.length) throw new Error("المنتج غير موجود.");
  localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(filtered));
}

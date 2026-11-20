import { INITIAL_PRODUCTS } from "../data/catalog.js";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import { generateId } from "./idGenerator.js";

const DEMO_PRODUCTS_KEY = "dar_alnakheel_demo_products_v1";

function getLocalProducts() {
  try {
    const raw = localStorage.getItem(DEMO_PRODUCTS_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(INITIAL_PRODUCTS));
      return INITIAL_PRODUCTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_PRODUCTS;
  } catch {
    return INITIAL_PRODUCTS;
  }
}

export async function fetchProducts({ includeInactive = false } = {}) {
  let list;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data) && data.length > 0) {
      list = data.map((row) => ({
        ...row,
        basePrice: Number(row.base_price ?? row.basePrice ?? 280),
        fontClass: row.font_class ?? row.fontClass ?? "font-amiri",
        isActive: row.is_active ?? row.isActive ?? true,
      }));
    } else {
      list = getLocalProducts();
    }
  } else {
    list = getLocalProducts();
  }

  return includeInactive ? list : list.filter((p) => p.isActive !== false);
}

export async function createProduct(payload) {
  const item = {
    ...payload,
    id: generateId("prod"),
    basePrice: Number(payload.basePrice || 280),
    isActive: payload.isActive !== false,
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("products").insert([
      {
        title: item.title,
        category: item.category,
        script: item.script,
        base_price: item.basePrice,
        excerpt: item.excerpt,
        font_class: item.fontClass,
        description: item.description || "",
        edition: item.edition || "نسخة مفتوحة",
        is_active: item.isActive,
      },
    ]);
    if (error) throw new Error(error.message);
    return item;
  }

  const current = getLocalProducts();
  localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify([item, ...current]));
  return item;
}

export async function updateProduct(id, payload) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("products")
      .update({
        title: payload.title,
        category: payload.category,
        script: payload.script,
        base_price: Number(payload.basePrice || 280),
        excerpt: payload.excerpt,
        font_class: payload.fontClass,
        description: payload.description || "",
        is_active: payload.isActive !== false,
      })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }

  const updated = getLocalProducts().map((p) =>
    p.id === id
      ? { ...p, ...payload, basePrice: Number(payload.basePrice || 280) }
      : p,
  );
  localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(updated));
}

export async function deleteProduct(id) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const filtered = getLocalProducts().filter((p) => p.id !== id);
  localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(filtered));
}

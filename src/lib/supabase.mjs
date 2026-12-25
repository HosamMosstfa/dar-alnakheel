import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

// Demo mode is opt-in only. Without Supabase keys AND without this flag the
// storefront still browses, but accounts/checkout stay disabled instead of
// silently pretending localStorage data reached the shop.
export const isDemoMode = import.meta.env.VITE_DEMO_MODE === "1";

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith("https://"),
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

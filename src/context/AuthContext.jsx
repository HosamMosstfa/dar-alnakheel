import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { supabase, isSupabaseConfigured, isDemoMode } from "../lib/supabase.mjs";
import { useToast } from "./ToastContext.jsx";

const AuthContext = createContext(null);
const DEMO_SESSION_KEY = "dar_alnakheel_demo_session_v1";
const DEMO_USERS_KEY = "dar_alnakheel_demo_users_v1";
const DEMO_ORDERS_KEY = "dar_alnakheel_demo_orders";
const DEMO_SPECIMENS_KEY = "dar_alnakheel_demo_specimens";

function buildFallbackProfile(authUser, extra = {}) {
  const email = String(authUser?.email || extra.email || "").trim();
  return {
    id: authUser?.id || `demo-${Math.random().toString(36).slice(2, 10)}`,
    email,
    full_name:
      extra.fullName ||
      extra.full_name ||
      authUser?.user_metadata?.full_name ||
      email.split("@")[0] ||
      "عميل دار النخيل",
    phone: extra.phone || authUser?.user_metadata?.phone || "",
    city: extra.city || authUser?.user_metadata?.city || "الدمام",
    address: extra.address || authUser?.user_metadata?.address || "",
    // Admin is assigned in the database only. The explicit role is honored
    // solely for the local demo workspace, never for a real account.
    role: isDemoMode && extra.role === "admin" ? "admin" : "customer",
  };
}

function getDemoUsers() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DEMO_USERS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const profileLoadSeq = useRef(0);

  const loadUserProfile = useCallback(async (authUser) => {
    const seq = ++profileLoadSeq.current;
    if (!authUser) {
      setProfile(null);
      return null;
    }
    if (!isSupabaseConfigured || !supabase) {
      const demoProf = buildFallbackProfile(authUser);
      setProfile(demoProf);
      return demoProf;
    }
    try {
      const { data: existingProfile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (seq !== profileLoadSeq.current) return null;
      if (existingProfile) {
        setProfile(existingProfile);
        return existingProfile;
      }

      const fallbackProfile = buildFallbackProfile(authUser);
      const { data: createdProfile, error: createError } = await supabase
        .from("profiles")
        .upsert([fallbackProfile])
        .select()
        .maybeSingle();
      if (createError) throw new Error(createError.message);
      if (!createdProfile) {
        throw new Error("Could not load or create the account profile.");
      }
      if (seq !== profileLoadSeq.current) return null;
      setProfile(createdProfile);
      return createdProfile;
    } catch (error) {
      if (seq !== profileLoadSeq.current) return null;
      const fallback = buildFallbackProfile(authUser);
      setProfile(fallback);
      showToast(error?.message || "تعذر تحميل بيانات الحساب.", "error");
      return fallback;
    }
  }, [showToast]);

  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      if (!isSupabaseConfigured || !supabase) {
        if (!isDemoMode) {
          if (isMounted) setLoading(false);
          return;
        }
        try {
          const savedSession = JSON.parse(
            localStorage.getItem(DEMO_SESSION_KEY) || "null",
          );
          if (savedSession?.user && savedSession?.profile && isMounted) {
            setUser(savedSession.user);
            setProfile(savedSession.profile);
          }
        } catch {
          // تجاهل
        } finally {
          if (isMounted) setLoading(false);
        }
        return;
      }

      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw new Error(error.message);
        const session = data?.session;
        if (!isMounted) return;
        const currentUser = session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          await loadUserProfile(currentUser);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    initAuth().catch((error) => {
      if (isMounted) {
        showToast(error?.message || "تعذر استعادة جلسة تسجيل الدخول.", "error");
      }
    });

    if (!isSupabaseConfigured || !supabase) {
      return () => {
        isMounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        loadUserProfile(nextUser);
      } else {
        setProfile(null);
      }
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [loadUserProfile, showToast]);

  const signIn = useCallback(
    async (emailOrPayload, passwordArg) => {
      const isDemoPayload =
        typeof emailOrPayload === "object" && emailOrPayload.demo === true;
      const email =
        typeof emailOrPayload === "object"
          ? String(emailOrPayload.email || "").trim()
          : String(emailOrPayload || "").trim();
      const password =
        typeof emailOrPayload === "object"
          ? String(emailOrPayload.password || "")
          : String(passwordArg || "");

      if (!email || !password) {
        throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      }

      if (!isSupabaseConfigured || !supabase) {
        if (!isDemoMode) {
          throw new Error(
            "تسجيل الدخول غير مفعّل بعد. لم تُربط قاعدة البيانات بالموقع.",
          );
        }
        const users = getDemoUsers();
        const existing = users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase(),
        );
        if (!existing && !isDemoPayload) {
          throw new Error("هذا الحساب غير مسجّل. أنشئ حساباً جديداً أولاً.");
        }
        const uid = `demo-${Math.random().toString(36).slice(2, 10)}`;
        const demoUser = existing
          ? { id: existing.id, email: existing.email }
          : { id: uid, email };
        const demoProfile = existing
          ? buildFallbackProfile(demoUser, existing)
          : buildFallbackProfile(demoUser, {
              role:
                typeof emailOrPayload === "object"
                  ? emailOrPayload.role
                  : undefined,
            });

        if (!existing) {
          localStorage.setItem(
            DEMO_USERS_KEY,
            JSON.stringify([demoProfile, ...users]),
          );
        }
        setUser(demoUser);
        setProfile(demoProfile);
        localStorage.setItem(
          DEMO_SESSION_KEY,
          JSON.stringify({ user: demoUser, profile: demoProfile }),
        );
        return { user: demoUser, profile: demoProfile };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw new Error(error.message);
      const loadedProfile = await loadUserProfile(data.user);
      return { user: data.user, profile: loadedProfile };
    },
    [loadUserProfile],
  );

  const signUp = useCallback(async (payload) => {
    const email = String(payload.email || "").trim();
    const password = String(payload.password || "");
    const fullName = String(payload.fullName || payload.full_name || "").trim();
    const phone = String(payload.phone || "").trim();
    const city = String(payload.city || "الدمام").trim();
    const address = String(payload.address || "").trim();

    if (!email || !password) {
      throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
    }

    if (!isSupabaseConfigured || !supabase) {
      if (!isDemoMode) {
        throw new Error(
          "إنشاء الحسابات غير مفعّل بعد. لم تُربط قاعدة البيانات بالموقع.",
        );
      }
      const users = getDemoUsers();
      if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error("هذا البريد الإلكتروني مسجّل مسبقاً.");
      }
      const demoUser = {
        id: `demo-${Math.random().toString(36).slice(2, 10)}`,
        email,
      };
      const demoProfile = buildFallbackProfile(demoUser, {
        fullName,
        phone,
        city,
        address,
      });
      localStorage.setItem(
        DEMO_USERS_KEY,
        JSON.stringify([demoProfile, ...users]),
      );
      setUser(demoUser);
      setProfile(demoProfile);
      localStorage.setItem(
        DEMO_SESSION_KEY,
        JSON.stringify({ user: demoUser, profile: demoProfile }),
      );
      return { user: demoUser, profile: demoProfile };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone, city, address } },
    });
    if (error) throw new Error(error.message);

    if (data?.user && !data?.session) {
      // Email confirmation is required; there is no session yet, so do not
      // pretend the account is signed in.
      return { ...data, needsEmailConfirmation: true };
    }
    if (data?.user) {
      const newProfile = buildFallbackProfile(data.user, {
        fullName,
        phone,
        city,
        address,
      });
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert([newProfile]);
      if (profileError) throw new Error(profileError.message);
      setUser(data.user);
      setProfile(newProfile);
    }
    return data;
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      if (!user) return null;
      const editableUpdates = {};
      ["full_name", "phone", "city", "address"].forEach((field) => {
        if (Object.hasOwn(updates, field)) {
          editableUpdates[field] = updates[field];
        }
      });
      const merged = {
        ...(profile || buildFallbackProfile(user)),
        ...editableUpdates,
        id: user.id,
        email: user.email,
      };

      if (!isSupabaseConfigured || !supabase) {
        setProfile(merged);
        localStorage.setItem(
          DEMO_SESSION_KEY,
          JSON.stringify({ user, profile: merged }),
        );
        const users = getDemoUsers().map((u) =>
          u.id === user.id ? { ...u, ...merged } : u,
        );
        localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
        const savedOrders = JSON.parse(
          localStorage.getItem(DEMO_ORDERS_KEY) || "[]",
        );
        if (Array.isArray(savedOrders)) {
          localStorage.setItem(
            DEMO_ORDERS_KEY,
            JSON.stringify(
              savedOrders.map((order) =>
                order.user_id === user.id
                  ? {
                      ...order,
                      customer_name: merged.full_name,
                      customer_email: user.email,
                      customer_phone: merged.phone,
                      shipping_city: merged.city,
                      shipping_address: merged.address,
                    }
                  : order,
              ),
            ),
          );
        }
        return merged;
      }

      const { data, error } = await supabase
        .rpc("update_own_profile_and_orders", {
          p_full_name: merged.full_name,
          p_phone: merged.phone,
          p_city: merged.city,
          p_address: merged.address,
        })
        .single();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Profile update returned no data.");
      setProfile(data);
      return data;
    },
    [user, profile],
  );

  const deleteAccount = useCallback(async () => {
    if (!user) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc("delete_own_account");
      if (error) throw new Error(error.message);
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      if (signOutError) throw new Error(signOutError.message);
    } else {
      localStorage.setItem(
        DEMO_USERS_KEY,
        JSON.stringify(
          getDemoUsers().filter((savedUser) => savedUser.id !== user.id),
        ),
      );
      [DEMO_ORDERS_KEY, DEMO_SPECIMENS_KEY].forEach((key) => {
        try {
          const records = JSON.parse(localStorage.getItem(key) || "[]");
          if (Array.isArray(records)) {
            localStorage.setItem(
              key,
              JSON.stringify(
                records.filter(
                  (record) =>
                    record.user_id !== user.id &&
                    record.customer_email !== user.email,
                ),
              ),
            );
          }
        } catch {
          localStorage.removeItem(key);
        }
      });
    }

    localStorage.removeItem(DEMO_SESSION_KEY);
    setUser(null);
    setProfile(null);
  }, [user]);

  const resetPassword = useCallback(async (emailValue) => {
    const email = String(emailValue || "").trim();
    if (!email) throw new Error("يرجى إدخال البريد الإلكتروني أولاً.");
    if (!isSupabaseConfigured || !supabase) {
      throw new Error("استعادة كلمة المرور غير مفعّلة بعد لأن قاعدة البيانات غير مربوطة.");
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) throw new Error(error.message);
  }, []);

  const signOut = useCallback(async () => {
    profileLoadSeq.current += 1;
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) throw new Error(error.message);
      }
    } finally {
      localStorage.removeItem(DEMO_SESSION_KEY);
      setUser(null);
      setProfile(null);
    }
  }, []);

  const isAdmin = profile?.role === "admin";

  const value = useMemo(
    () => ({
      user,
      profile,
      isAdmin,
      loading,
      signIn,
      signUp,
      updateProfile,
      deleteAccount,
      resetPassword,
      signOut,
    }),
    [
      user,
      profile,
      isAdmin,
      loading,
      signIn,
      signUp,
      updateProfile,
      deleteAccount,
      resetPassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// AuthProvider and useAuth intentionally live together to keep the context implementation colocated.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

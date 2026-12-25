import { useEffect, useState } from "react";
import { X, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { isDemoMode, isSupabaseConfigured } from "../lib/supabase.mjs";

export default function AuthModal({ initialMode = "login", onClose }) {
  const { signIn, signUp, resetPassword } = useAuth();
  const { t, lang } = useLanguage();
  const { showToast } = useToast();

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("الدمام");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleForgotPassword = async () => {
    setSubmitting(true); setErrorMsg("");
    try {
      await resetPassword(email);
      showToast(lang === "en" ? "If this email has an account, a reset link is on its way." : "إن كان لهذا البريد حساب، فسيصلك رابط استعادة كلمة المرور.");
    } catch (err) { setErrorMsg(err.message); }
    finally { setSubmitting(false); }
  };

  const handleQuickDemo = async (demoEmail, role) => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      await signIn({
        email: demoEmail,
        password: "demo",
        role,
        demo: true,
      });
      showToast(
        lang === "en"
          ? "Signed in to demo workspace"
          : "تم الدخول بحساب العرض التجريبي",
      );
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    if (mode === "signup" && password !== confirmPassword) {
      setErrorMsg(lang === "en" ? "Passwords do not match." : "كلمتا المرور غير متطابقتين.");
      return;
    }
    try {
      if (mode === "login") {
        await signIn({ email, password });
        showToast(lang === "en" ? "Welcome back!" : "تم تسجيل الدخول بنجاح");
      } else {
        const result = await signUp({ email, password, fullName, phone, city });
        showToast(
          result?.needsEmailConfirmation
            ? lang === "en"
              ? "Check your email to confirm your account, then sign in."
              : "راجع بريدك الإلكتروني لتأكيد الحساب، ثم سجّل الدخول."
            : lang === "en"
              ? "Account created!"
              : "تم إنشاء حسابك بنجاح",
        );
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14261E]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "login" ? t("login") : t("signup")}
        className="animate-modal-pop max-h-[92vh] w-full max-w-md overflow-y-auto border border-[#14261E] bg-[#FBF9F5] p-5 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#14261E]/15 pb-4">
          <h3 className="font-amiri text-2xl font-bold">
            {mode === "login" ? t("login") : t("signup")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "en" ? "Close" : "إغلاق"}
            className="border border-[#14261E]/20 p-1.5 hover:bg-[#14261E] hover:text-[#FBF9F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isSupabaseConfigured && !isDemoMode && (
          <p className="mt-4 border border-[#C59B27]/50 bg-[#C59B27]/10 px-3 py-2.5 text-xs leading-relaxed">
            {lang === "en"
              ? "Accounts are not enabled yet: the database is not connected. You can still browse the archive and use the type lab."
              : "الحسابات غير مفعّلة بعد لأن قاعدة البيانات غير مربوطة بالموقع. يمكنك تصفح الأرشيف واستخدام مختبر الخط."}
          </p>
        )}
        {isDemoMode && (
        <div className="mt-4 grid grid-cols-2 gap-2 border-b border-[#14261E]/15 pb-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleQuickDemo("admin@dar.sa", "admin")}
            className="flex items-center justify-center gap-1.5 border border-[#9E2A2B] bg-[#9E2A2B]/10 py-2 text-[11px] font-bold text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B] hover:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {lang === "en" ? "1-Click Admin Demo" : "دخول تجريبي: إدارة"}
            </span>
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleQuickDemo("collector@dar.sa", "customer")}
            className="flex items-center justify-center gap-1.5 border border-[#14261E] bg-white py-2 text-[11px] font-bold text-[#14261E] transition-colors hover:bg-[#14261E] hover:text-white"
          >
            <User className="h-3.5 w-3.5" />
            <span>
              {lang === "en" ? "1-Click Client Demo" : "دخول تجريبي: عميل"}
            </span>
          </button>
        </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {mode === "signup" && (
            <>
              <div>
                <label htmlFor="auth-full-name" className="mb-1 block font-semibold">
                  {t("fullName")} *
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-phone" className="mb-1 block font-semibold">
                    {t("phone")} *
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    pattern="[+0-9][0-9\s\-]{7,19}"
                    title={lang === "en" ? "Enter a valid phone number" : "أدخل رقم جوال صحيحًا"}
                    autoComplete="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="auth-city" className="mb-1 block font-semibold">
                    {t("city")}
                  </label>
                  <input
                    id="auth-city"
                    type="text"
                    maxLength={80}
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block font-semibold">{t("email")} *</label>
            <input
              id="auth-email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block font-semibold">
              {t("password")} *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
            />
          </div>

          {mode === "signup" && (
            <div>
              <label htmlFor="auth-confirm-password" className="mb-1 block font-semibold">
                {lang === "en" ? "Confirm password" : "تأكيد كلمة المرور"} *
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
              />
            </div>
          )}

          {mode === "login" && isSupabaseConfigured && (
            <button type="button" disabled={submitting} onClick={handleForgotPassword} className="font-semibold text-[#9E2A2B] hover:underline">
              {lang === "en" ? "Forgot your password?" : "نسيت كلمة المرور؟"}
            </button>
          )}

          {errorMsg && <p role="alert" className="font-medium text-[#9E2A2B]">{errorMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#14261E] py-3 font-semibold text-[#FBF9F5] transition-colors hover:bg-[#9E2A2B]"
          >
            {submitting ? "..." : mode === "login" ? t("login") : t("signup")}
          </button>
        </form>

        <div className="mt-4 border-t border-[#14261E]/10 pt-3 text-center text-xs">
          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="font-semibold text-[#9E2A2B] hover:underline"
          >
            {mode === "login"
              ? lang === "en"
                ? "Need an account? Register here"
                : "ليس لديك حساب؟ أنشئ حساباً جديداً"
              : lang === "en"
                ? "Already have an account? Sign In"
                : "لديك حساب بالفعل؟ سجّل الدخول"}
          </button>
        </div>
      </div>
    </div>
  );
}

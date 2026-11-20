import { useState } from "react";
import { X, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function AuthModal({ initialMode = "login", onClose }) {
  const { signIn, signUp } = useAuth();
  const { t, lang } = useLanguage();
  const { showToast } = useToast();

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("الدمام");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleQuickDemo = async (demoEmail) => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      await signIn({
        email: demoEmail,
        password: "DemoPassword123!",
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
    try {
      if (mode === "login") {
        await signIn({ email, password });
        showToast(lang === "en" ? "Welcome back!" : "تم تسجيل الدخول بنجاح");
      } else {
        await signUp({ email, password, fullName, phone, city });
        showToast(lang === "en" ? "Account created!" : "تم إنشاء حسابك بنجاح");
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
            className="border border-[#14261E]/20 p-1.5 hover:bg-[#14261E] hover:text-[#FBF9F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-b border-[#14261E]/15 pb-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleQuickDemo("admin@dar.sa")}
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
            onClick={() => handleQuickDemo("collector@dar.sa")}
            className="flex items-center justify-center gap-1.5 border border-[#14261E] bg-white py-2 text-[11px] font-bold text-[#14261E] transition-colors hover:bg-[#14261E] hover:text-white"
          >
            <User className="h-3.5 w-3.5" />
            <span>
              {lang === "en" ? "1-Click Client Demo" : "دخول تجريبي: عميل"}
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {mode === "signup" && (
            <>
              <div>
                <label className="mb-1 block font-semibold">
                  {t("fullName")} *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold">
                    {t("phone")} *
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">
                    {t("city")}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block font-semibold">{t("email")} *</label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@dar.sa / user@dar.sa"
              className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              {t("password")} *
            </label>
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#14261E]/25 bg-white px-3 py-2 text-left text-sm"
            />
          </div>

          {errorMsg && <p className="font-medium text-[#9E2A2B]">{errorMsg}</p>}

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

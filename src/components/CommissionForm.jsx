import { useState } from "react";
import {
  Send,
  Mail,
  Settings,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { FONTS, PAPER_TYPES } from "../data/catalog.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import {
  getInitialEmailConfig,
  saveEmailConfig,
  sendCommissionEmail,
  buildMailtoLink,
} from "../utils/emailService.js";

const PROJECT_TYPES = [
  "طباعة معلقة شعرية خاصة",
  "تصميم هوية بصرية وخط مخصص",
  "طلب حزمة عينات ورقية (Sample Kit)",
  "تخطيط وطباعة كتاب أو ديوان",
];

export default function CommissionForm({ prefillData = null }) {
  const { t, lang } = useLanguage();

  const [formData, setFormData] = useState(() => ({
    name: "",
    email: "",
    phone: "",
    projectType: prefillData?.projectType || PROJECT_TYPES[0],
    font: prefillData?.font || FONTS[0].name,
    paper: PAPER_TYPES[0].label,
    customText: prefillData?.customText || "",
    notes: "",
  }));

  const [emailConfig, setEmailConfig] = useState(getInitialEmailConfig);
  const [showConfig, setShowConfig] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [status, setStatus] = useState({ type: "idle", message: "" });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleConfigChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...emailConfig, [name]: value };
    setEmailConfig(updated);
    saveEmailConfig(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({
      type: "loading",
      message:
        lang === "en"
          ? "Sending your request via email..."
          : "جاري إرسال طلبك إلى بريد الدار...",
    });

    try {
      await sendCommissionEmail({ formData, config: emailConfig });
      setStatus({
        type: "success",
        message:
          lang === "en"
            ? "Your request was sent successfully. Our team will reach out within 24 hours."
            : "تم إرسال طلبك بنجاح عبر البريد الإلكتروني. سيتواصل معك فريق الدار خلال ٢٤ ساعة.",
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message,
      });
    }
  };

  return (
    <section id="commission" className="py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-amiri text-3xl font-bold text-[#14261E] sm:text-4xl">
              {t("commissionTitle")}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#14261E]/80 sm:text-base">
              {t("commissionDesc")}
            </p>

            <div className="mt-8 border border-[#14261E]/20 bg-white/70 p-5 text-xs leading-relaxed">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#14261E]">
                  {lang === "en"
                    ? "EmailJS Delivery Setup"
                    : "ربط الإرسال البريدي (EmailJS)"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowConfig((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[#9E2A2B] underline"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>
                    {showConfig
                      ? lang === "en"
                        ? "Hide Settings"
                        : "إخفاء الإعدادات"
                      : lang === "en"
                        ? "Configure Keys"
                        : "إعداد المفاتيح"}
                  </span>
                </button>
              </div>
              <p className="mt-2 text-[#14261E]/70">
                {lang === "en"
                  ? "Connect your free EmailJS keys to send requests directly from the browser or use your default mail client."
                  : "يمكنك ربط حسابك المجاني على EmailJS لإرسال الطلبات مباشرة من المتصفح دون الحاجة لخادم خلفي، أو استخدام زر الإرسال عبر تطبيق البريد الافتراضي."}
              </p>

              {showConfig && (
                <div className="mt-4 space-y-3 border-t border-[#14261E]/15 pt-4">
                  <div>
                    <label className="mb-1 block font-medium">Service ID</label>
                    <input
                      type="text"
                      name="serviceId"
                      value={emailConfig.serviceId}
                      onChange={handleConfigChange}
                      placeholder="service_xxxxxxx"
                      className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-1.5 text-left"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">
                      Template ID
                    </label>
                    <input
                      type="text"
                      name="templateId"
                      value={emailConfig.templateId}
                      onChange={handleConfigChange}
                      placeholder="template_xxxxxxx"
                      className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-1.5 text-left"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Public Key</label>
                    <input
                      type="text"
                      name="publicKey"
                      value={emailConfig.publicKey}
                      onChange={handleConfigChange}
                      placeholder="user_xxxxxxxxxxxxxx"
                      className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3 py-1.5 text-left"
                      dir="ltr"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="border border-[#14261E] bg-white/85 p-6 shadow-[8px_8px_0px_0px_#14261E] sm:p-8"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t("fullName")} *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-sm focus:border-[#14261E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t("email")} *
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    dir="ltr"
                    className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-left text-sm focus:border-[#14261E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t("phone")}
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+966 5X XXX XXXX"
                    dir="ltr"
                    className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-left text-sm focus:border-[#14261E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t("projectType")}
                  </label>
                  <select
                    name="projectType"
                    value={formData.projectType}
                    onChange={handleChange}
                    className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-sm focus:border-[#14261E] focus:outline-none"
                  >
                    {PROJECT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t("preferredFont")}
                  </label>
                  <select
                    name="font"
                    value={formData.font}
                    onChange={handleChange}
                    className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-sm focus:border-[#14261E] focus:outline-none"
                  >
                    {FONTS.map((f) => (
                      <option key={f.id} value={f.name}>
                        {f.name} ({f.latinName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t("suggestedPaper")}
                  </label>
                  <select
                    name="paper"
                    value={formData.paper}
                    onChange={handleChange}
                    className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-sm focus:border-[#14261E] focus:outline-none"
                  >
                    {PAPER_TYPES.map((paper) => (
                      <option key={paper.id} value={paper.label}>
                        {paper.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-1.5 block text-xs font-semibold">
                  {t("customTextLabel")}
                </label>
                <textarea
                  name="customText"
                  dir="rtl"
                  rows="3"
                  value={formData.customText}
                  onChange={handleChange}
                  className="font-amiri w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-lg focus:border-[#14261E] focus:outline-none"
                />
              </div>

              <div className="mt-5">
                <label className="mb-1.5 block text-xs font-semibold">
                  {t("notesLabel")}
                </label>
                <textarea
                  name="notes"
                  rows="2"
                  value={formData.notes}
                  onChange={handleChange}
                  className="w-full border border-[#14261E]/25 bg-[#FBF9F5] px-3.5 py-2.5 text-sm focus:border-[#14261E] focus:outline-none"
                />
              </div>

              {status.type !== "idle" && (
                <div
                  className={`mt-5 flex items-start gap-2.5 border p-3.5 text-xs ${
                    status.type === "success"
                      ? "border-emerald-800 bg-emerald-50 text-emerald-900"
                      : status.type === "error"
                        ? "border-[#9E2A2B] bg-[#9E2A2B]/10 text-[#9E2A2B]"
                        : "border-[#14261E]/30 bg-[#14261E]/5 text-[#14261E]"
                  }`}
                >
                  {status.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{status.message}</span>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#14261E]/15 pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={status.type === "loading"}
                    className="inline-flex items-center gap-2 bg-[#14261E] px-5 py-3 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#9E2A2B] disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {status.type === "loading"
                        ? t("sending")
                        : t("sendViaEmailJs")}
                    </span>
                  </button>

                  <a
                    href={buildMailtoLink(formData)}
                    className="inline-flex items-center gap-1.5 border border-[#14261E]/30 px-4 py-3 text-xs font-medium text-[#14261E] transition-colors hover:border-[#14261E]"
                  >
                    <Mail className="h-4 w-4" />
                    <span>{t("openInMail")}</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14261E]/75 hover:text-[#9E2A2B]"
                >
                  <Eye className="h-4 w-4" />
                  <span>{t("previewMessage")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {showPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14261E]/75 p-4"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="w-full max-w-lg border border-[#14261E] bg-[#FBF9F5] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#14261E]/15 pb-3">
              <h3 className="font-amiri text-xl font-bold">
                {t("previewMessage")}
              </h3>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="p-1 hover:bg-[#14261E] hover:text-[#FBF9F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="mt-4 whitespace-pre-wrap border border-[#14261E]/15 bg-white p-4 font-sans-ar text-xs leading-relaxed">
              {`${t("fullName")}: ${formData.name || "—"} (${formData.email || "—"})\n${t("phone")}: ${formData.phone || "—"}\n${t("projectType")}: ${formData.projectType}\n${t("preferredFont")}: ${formData.font}\n${t("suggestedPaper")}: ${formData.paper}\n\n${t("customTextLabel")}:\n${formData.customText || "—"}\n\n${t("notesLabel")}:\n${formData.notes || "—"}`}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}

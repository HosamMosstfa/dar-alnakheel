import { useState } from "react";
import {
  Send,
  Mail,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Palette,
  FileText,
  Bookmark,
} from "lucide-react";
import { FONTS, PAPER_TYPES } from "../data/catalog.mjs";
import { useLanguage } from "../context/LanguageContext.jsx";
import {
  getInitialEmailConfig,
  sendCommissionEmail,
  buildMailtoLink,
} from "../utils/emailService.mjs";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { supabase, isSupabaseConfigured } from "../lib/supabase.mjs";

const PROJECT_TYPES = [
  "طباعة معلقة شعرية خاصة",
  "تصميم هوية بصرية وخط مخصص",
  "طلب حزمة عينات ورقية (Sample Kit)",
  "تخطيط وطباعة كتاب أو ديوان",
];

const SIZE_OPTIONS = [
  { id: "small", ar: "صغير — حتى 40 سم", en: "Small — up to 40 cm" },
  { id: "medium", ar: "متوسط — 50 × 70 سم", en: "Medium — 50 × 70 cm" },
  { id: "large", ar: "كبير — 70 × 100 سم", en: "Large — 70 × 100 cm" },
  { id: "custom", ar: "مقاس مخصص", en: "Custom size" },
];

export default function CommissionForm({ prefillData = null }) {
  const { t, lang } = useLanguage();
  const { user, profile } = useAuth();
  const { showToast, confirmAction } = useToast();

  const [formData, setFormData] = useState(() => {
    let draft = null;
    if (!prefillData) {
      try {
        const parsed = JSON.parse(
          localStorage.getItem("dar_alnakheel_commission_draft") || "null",
        );
        draft = parsed && typeof parsed === "object" ? parsed : null;
      } catch {
        draft = null;
      }
    }
    return {
      name: draft?.name || profile?.full_name || "",
      email: draft?.email || profile?.email || "",
      phone: draft?.phone || profile?.phone || "",
      projectType:
        prefillData?.projectType || draft?.projectType || PROJECT_TYPES[0],
      font: prefillData?.font || draft?.font || FONTS[0].name,
      paper: draft?.paper || PAPER_TYPES[0].label,
      customText:
        prefillData?.customText || draft?.customText || "",
      notes: draft?.notes || "",
      size: draft?.size || "medium",
      customSize: draft?.customSize || "",
      deadline: draft?.deadline || "",
    };
  });

  const [emailConfig] = useState(getInitialEmailConfig);
  const [showPreview, setShowPreview] = useState(false);
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [step, setStep] = useState(1);
  const [draftSaved, setDraftSaved] = useState(false);


  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (status.type !== "idle") {
      setStatus({ type: "idle", message: "" });
    }
  };

  const handleReset = async () => {
    if (
      !(await confirmAction(t("confirmResetCommission"), {
        confirmLabel: t("reset"),
        variant: "danger",
      }))
    ) {
      return;
    }
    setFormData({
      name: profile?.full_name || "",
      email: profile?.email || "",
      phone: profile?.phone || "",
      projectType: PROJECT_TYPES[0],
      font: FONTS[0].name,
      paper: PAPER_TYPES[0].label,
      customText: "",
      notes: "",
      size: "medium",
      customSize: "",
      deadline: "",
    });
    setStatus({ type: "idle", message: "" });
    setStep(1);
    setDraftSaved(false);
    try { localStorage.removeItem("dar_alnakheel_commission_draft"); } catch { /* ignore */ }
  };

  const saveDraft = () => {
    try {
      localStorage.setItem(
        "dar_alnakheel_commission_draft",
        JSON.stringify({ ...formData, savedAt: new Date().toISOString() }),
      );
      setDraftSaved(true);
      showToast(
        lang === "en"
          ? "Commission draft saved"
          : "تم حفظ مسودة التكليف",
      );
      setTimeout(() => setDraftSaved(false), 2500);
    } catch {
      showToast(
        lang === "en"
          ? "Could not save the draft"
          : "تعذر حفظ المسودة",
        "error",
      );
    }
  };

  const contactError = () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      return lang === "en" ? "Complete your name, email, and phone before continuing." : "أكمل الاسم والبريد ورقم الجوال قبل المتابعة.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      return lang === "en" ? "Enter a valid email address." : "أدخل بريدًا إلكترونيًا صحيحًا.";
    }
    if (!/^[+0-9][0-9\s-]{7,19}$/.test(formData.phone.trim())) {
      return lang === "en" ? "Enter a valid phone number." : "أدخل رقم جوال صحيحًا.";
    }
    if (formData.name.trim().length > 120 || formData.customText.length > 4000 || formData.notes.length > 4000) {
      return lang === "en" ? "One of the fields is too long." : "أحد الحقول أطول من المسموح.";
    }
    return "";
  };

  const validateStep = (nextStep) => {
    if (nextStep === 2) {
      const err = contactError();
      if (err) { setStatus({ type: "error", message: err }); return false; }
    }
    if (nextStep === 3 && !formData.customText.trim()) {
      setStatus({
        type: "error",
        message:
          lang === "en"
            ? "Enter the text or project details before review."
            : "أدخل النص أو تفاصيل المشروع قبل مراجعة الطلب.",
      });
      return false;
    }
    setStatus({ type: "idle", message: "" });
    return true;
  };

  const validateNavigation = (targetStep) => {
    if (targetStep >= 2) {
      const err = contactError();
      if (err) { setStatus({ type: "error", message: err }); return false; }
    }
    if (targetStep >= 3 && !formData.customText.trim()) {
      setStatus({
        type: "error",
        message:
          lang === "en"
            ? "Enter the text or project details before review."
            : "أدخل النص أو تفاصيل المشروع قبل المراجعة.",
      });
      return false;
    }
    if (
      targetStep >= 3 &&
      formData.size === "custom" &&
      !formData.customSize.trim()
    ) {
      setStatus({
        type: "error",
        message:
          lang === "en"
            ? "Enter custom dimensions before review."
            : "أدخل المقاس المخصص قبل المراجعة.",
      });
      return false;
    }
    setStatus({ type: "idle", message: "" });
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step !== 3) {
      const nextStep = step + 1;
      if (validateNavigation(nextStep)) setStep(nextStep);
      return;
    }
    const contactErr = contactError();
    if (contactErr) {
      setStatus({ type: "error", message: contactErr });
      return;
    }
    if (!formData.customText.trim()) {
      setStatus({
        type: "error",
        message:
          lang === "en"
            ? "Please enter the text or details you want us to create."
            : "يرجى إدخال النص أو تفاصيل التصميم المطلوب.",
      });
      return;
    }
    if (formData.size === "custom" && !formData.customSize.trim()) {
      setStatus({
        type: "error",
        message:
          lang === "en"
            ? "Please enter the custom dimensions."
            : "يرجى إدخال المقاسات المخصصة.",
      });
      return;
    }
    if (formData.deadline) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const deadline = new Date(`${formData.deadline}T00:00:00`);
      if (Number.isNaN(deadline.getTime()) || deadline < today) {
        setStatus({
          type: "error",
          message:
            lang === "en"
              ? "The preferred deadline cannot be in the past."
              : "لا يمكن أن يكون الموعد المطلوب في الماضي.",
        });
        return;
      }
    }

    if (
      !(await confirmAction(t("confirmCommissionSubmit"), {
        confirmLabel: t("sendViaEmailJs"),
      }))
    ) {
      return;
    }

    setStatus({
      type: "loading",
      message:
        lang === "en"
          ? "Sending your request via email..."
          : "جاري إرسال طلبك إلى بريد الدار...",
    });

    try {
      const requestRecord = {
        user_id: user?.id || null,
        customer_name: formData.name.trim(),
        customer_email: formData.email.trim(),
        customer_phone: formData.phone.trim(),
        project_type: formData.projectType,
        preferred_font: formData.font,
        suggested_paper: formData.paper,
        artwork_size: formData.size === "custom" ? formData.customSize : formData.size,
        deadline: formData.deadline,
        custom_text: formData.customText.trim(),
        notes: formData.notes.trim(),
        status: "new",
        created_at: new Date().toISOString(),
      };

      let savedToDatabase = false;
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from("commission_requests")
          .insert([requestRecord]);
        if (error) {
          throw new Error(
            lang === "en"
              ? "We could not save your request. Please try again or use the email button."
              : "تعذر حفظ طلبك. حاول مرة أخرى أو استخدم زر البريد.",
          );
        }
        savedToDatabase = true;
      }

      localStorage.setItem(
        "dar_alnakheel_last_commission",
        JSON.stringify(requestRecord),
      );

      const result = await sendCommissionEmail({ formData, config: emailConfig });
      if (result.skipped) {
        setStatus({
          type: "info",
          message:
            lang === "en"
              ? "Request saved. Opening your mail app to complete delivery."
              : "تم حفظ الطلب. سنفتح تطبيق البريد لإكمال الإرسال.",
        });
        window.location.href = buildMailtoLink(formData);
        showToast(
          lang === "en"
            ? "Commission prepared for email"
            : "تم تجهيز طلب التكليف للبريد",
          "info",
        );
        return;
      }
      setStatus({
        type: "success",
        message:
          lang === "en"
            ? savedToDatabase
              ? "Your request was saved and emailed to the studio."
              : "Your request was emailed to the studio."
            : savedToDatabase
              ? "تم حفظ طلبك وإرساله إلى بريد الدار."
              : "تم إرسال طلبك إلى بريد الدار.",
      });
      try { localStorage.removeItem("dar_alnakheel_commission_draft"); } catch { /* ignore */ }
      showToast(
        lang === "en"
          ? "Commission request sent"
          : "تم إرسال طلب التكليف بنجاح",
      );
      try {
        localStorage.setItem(
          "dar_alnakheel_last_commission",
          JSON.stringify({
            ...formData,
            submittedAt: new Date().toISOString(),
          }),
        );
      } catch {
        // Keep submission successful even if browser storage is unavailable.
      }
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message,
      });
    }
  };

  return (
    <section id="commission" className="py-12 sm:py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-amiri text-3xl font-bold text-[#14261E] sm:text-4xl">
              {t("commissionTitle")}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#14261E]/80 sm:text-base">
              {t("commissionDesc")}
            </p>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {[
                [1, lang === "en" ? "Share your details" : "شارك بياناتك"],
                [2, lang === "en" ? "Choose the visual direction" : "حدد التوجيه الفني"],
                [3, lang === "en" ? "We review and confirm" : "نراجع ونؤكد التنفيذ"],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="premium-card flex items-center gap-3 p-4 text-xs"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#C59B27]/40 bg-[#C59B27]/10 font-bold text-[#9E2A2B]">
                    {number}
                  </span>
                  <span className="font-semibold">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="premium-card overflow-hidden border border-[#14261E] bg-white/90 p-0 shadow-[10px_10px_0px_0px_#14261E]"
            >
              <div className="grid grid-cols-3 border-b border-[#14261E]/15">
                {[
                  [1, lang === "en" ? "Your details" : "بياناتك", FileText],
                  [2, lang === "en" ? "Art direction" : "التوجيه الفني", Palette],
                  [3, lang === "en" ? "Review" : "المراجعة", CheckCircle2],
                ].map(([number, label, Icon]) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => {
                      if (number > step && !validateNavigation(number)) return;
                      setStep(number);
                    }}
                    className={`flex h-16 items-center justify-center gap-2 border-e border-[#14261E]/10 px-2 text-xs font-semibold last:border-e-0 ${
                      step === number
                        ? "bg-[#14261E] text-[#FBF9F5]"
                        : step > number
                          ? "text-[#9E2A2B]"
                          : "text-[#14261E]/55"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{label}</span>
                    <span className="sm:hidden">{number}</span>
                  </button>
                ))}
              </div>

              <div className="min-h-[430px] p-5 sm:p-7">
                {step === 1 && (
                  <div className="animate-fade-up grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <span className="section-kicker">
                        {lang === "en" ? "Customer details" : "بيانات التواصل"}
                      </span>
                    </div>
                    {[
                      ["name", t("fullName"), "text", "", ""],
                      ["email", t("email"), "email", "ltr", "name@example.com"],
                      ["phone", t("phone"), "tel", "ltr", "+966 5X XXX XXXX"],
                    ].map(([name, label, type, dir, placeholder]) => (
                      <div key={name} className={name === "name" ? "sm:col-span-2" : ""}>
                        <label className="mb-2 block text-xs font-bold">{label} *</label>
                        <input
                          type={type}
                          name={name}
                          required
                          dir={dir || undefined}
                          value={formData[name]}
                          onChange={handleChange}
                          placeholder={placeholder}
                          className="field-control"
                        />
                      </div>
                    ))}
                    <div className="sm:col-span-2">
                      <label className="mb-2 block text-xs font-bold">{t("projectType")}</label>
                      <select name="projectType" value={formData.projectType} onChange={handleChange} className="field-control">
                        {PROJECT_TYPES.map((type) => <option key={type} value={type}>{lang === "en" ? ({ "طباعة معلقة شعرية خاصة": "Bespoke poetry broadside", "تصميم هوية بصرية وخط مخصص": "Brand identity & custom lettering", "طلب حزمة عينات ورقية (Sample Kit)": "Paper sample kit", "تخطيط وطباعة كتاب أو ديوان": "Book / diwan design & print" }[type] || type) : type}</option>)}
                      </select>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="animate-fade-up space-y-5">
                    <span className="section-kicker">
                      {lang === "en" ? "Creative direction" : "التوجيه الإبداعي"}
                    </span>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-xs font-bold">{t("preferredFont")}</label>
                        <select name="font" value={formData.font} onChange={handleChange} className="field-control">
                          {FONTS.map((font) => (
                            <option key={font.id} value={font.name}>{font.name} ({font.latinName})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-2 block text-xs font-bold">{t("suggestedPaper")}</label>
                        <select name="paper" value={formData.paper} onChange={handleChange} className="field-control">
                          {PAPER_TYPES.map((paper) => (
                            <option key={paper.id} value={lang === "en" ? paper.labelEn || paper.label : paper.label}>{lang === "en" ? paper.labelEn || paper.label : paper.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-2 block text-xs font-bold">
                          {lang === "en" ? "Artwork size" : "مقاس العمل"}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {SIZE_OPTIONS.map((size) => (
                            <button
                              key={size.id}
                              type="button"
                              onClick={() => setFormData((previous) => ({ ...previous, size: size.id }))}
                              className={`flex h-14 items-center justify-center border px-3 py-2 text-center text-xs font-semibold leading-snug transition-all ${
                                formData.size === size.id
                                  ? "border-[#9E2A2B] bg-[#9E2A2B] text-[#FBF9F5]"
                                  : "border-[#14261E]/20 bg-white/70 text-[#14261E] hover:border-[#14261E]"
                              }`}
                            >
                              {lang === "en" ? size.en : size.ar}
                            </button>
                          ))}
                        </div>
                      </div>
                      {formData.size === "custom" && (
                        <div>
                          <label className="mb-2 block text-xs font-bold">
                            {lang === "en" ? "Custom dimensions" : "المقاس المخصص"}
                          </label>
                          <input
                            type="text"
                            name="customSize"
                            dir="ltr"
                            value={formData.customSize}
                            onChange={handleChange}
                            placeholder="80 × 120 cm"
                            className="field-control"
                          />
                        </div>
                      )}
                      <div>
                        <label className="mb-2 block text-xs font-bold">
                          {lang === "en" ? "Preferred deadline" : "الموعد المطلوب"}
                        </label>
                        <input
                          type="date"
                          name="deadline"
                          min={new Date().toISOString().slice(0, 10)}
                          value={formData.deadline}
                          onChange={handleChange}
                          className="field-control"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-xs font-bold">{t("customTextLabel")} *</label>
                      <textarea name="customText" dir="rtl" rows="5" required maxLength={4000} value={formData.customText} onChange={handleChange} className="field-control font-amiri text-xl leading-loose" />
                    </div>
                    <div>
                      <label className="mb-2 block text-xs font-bold">{t("notesLabel")}</label>
                      <textarea name="notes" rows="3" maxLength={4000} value={formData.notes} onChange={handleChange} className="field-control" />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="animate-fade-up space-y-5">
                    <span className="section-kicker">
                      {lang === "en" ? "Final review" : "المراجعة النهائية"}
                    </span>
                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                      {[
                        [t("fullName"), formData.name],
                        [t("email"), formData.email],
                        [t("phone"), formData.phone],
                        [t("projectType"), formData.projectType],
                        [t("preferredFont"), formData.font],
                        [t("suggestedPaper"), formData.paper],
                        [
                          lang === "en" ? "Artwork size" : "مقاس العمل",
                          formData.size === "custom"
                            ? formData.customSize || (lang === "en" ? "Custom size" : "مقاس مخصص")
                            : SIZE_OPTIONS.find((size) => size.id === formData.size)
                              ? (lang === "en"
                                ? SIZE_OPTIONS.find((size) => size.id === formData.size).en
                                : SIZE_OPTIONS.find((size) => size.id === formData.size).ar)
                              : "—",
                        ],
                        [
                          lang === "en" ? "Preferred deadline" : "الموعد المطلوب",
                          formData.deadline || "—",
                        ],
                      ].map(([label, value]) => (
                        <div key={label} className="border border-[#14261E]/15 bg-white/70 p-3">
                          <span className="block text-[11px] text-[#14261E]/55">{label}</span>
                          <strong className="mt-1 block text-xs">{value || "—"}</strong>
                        </div>
                      ))}
                    </div>
                    <div className="border border-[#C59B27]/35 bg-[#FBF9F5] p-5">
                      <span className="text-[11px] text-[#14261E]/55">{t("customTextLabel")}</span>
                      <p dir="rtl" className="font-amiri mt-2 text-xl leading-loose">{formData.customText || "—"}</p>
                    </div>
                  </div>
                )}
              </div>

              {status.type !== "idle" && (
                <div
                  className={`mx-5 flex items-start gap-2.5 border p-3.5 text-xs sm:mx-7 ${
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

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#14261E]/15 px-5 py-5 sm:px-7">
                <div className="flex flex-wrap items-center gap-2">
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={() => setStep((current) => Math.max(1, current - 1))}
                      className="inline-flex items-center gap-1.5 border border-[#14261E]/25 px-4 py-3 text-xs font-semibold"
                    >
                      <ArrowRight className={`h-4 w-4 ${lang === "en" ? "rotate-180" : ""}`} />
                      <span>{lang === "en" ? "Back" : "السابق"}</span>
                    </button>
                  )}
                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() => {
                        const next = step + 1;
                        if (validateStep(next)) setStep(next);
                      }}
                      className="inline-flex items-center gap-1.5 bg-[#14261E] px-5 py-3 text-xs font-semibold text-[#FBF9F5] hover:bg-[#9E2A2B]"
                    >
                      <span>{lang === "en" ? "Continue" : "متابعة"}</span>
                      <ArrowLeft className={`h-4 w-4 ${lang === "en" ? "rotate-180" : ""}`} />
                    </button>
                  ) : (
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
                  )}

                  <a
                    href={buildMailtoLink(formData)}
                    className="inline-flex items-center gap-1.5 border border-[#14261E]/30 px-4 py-3 text-xs font-medium text-[#14261E] transition-colors hover:border-[#14261E]"
                  >
                    <Mail className="h-4 w-4" />
                    <span>{t("openInMail")}</span>
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={saveDraft}
                    className="inline-flex items-center gap-1.5 border border-[#C59B27]/40 px-3 py-2.5 text-xs font-medium hover:border-[#C59B27]"
                  >
                    {draftSaved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                    <span>{draftSaved ? (lang === "en" ? "Saved" : "تم الحفظ") : (lang === "en" ? "Save draft" : "حفظ المسودة")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 border border-[#14261E]/20 px-3 py-2.5 text-xs font-medium hover:border-[#14261E]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t("reset")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPreview(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14261E]/75 hover:text-[#9E2A2B]"
                  >
                    <Eye className="h-4 w-4" />
                    <span>{t("previewMessage")}</span>
                  </button>
                </div>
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
            className="animate-modal-pop w-full max-w-lg border border-[#14261E] bg-[#FBF9F5] p-6"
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
              {`${t("fullName")}: ${formData.name || "—"} (${formData.email || "—"})\n${t("phone")}: ${formData.phone || "—"}\n${t("projectType")}: ${formData.projectType}\n${t("preferredFont")}: ${formData.font}\n${t("suggestedPaper")}: ${formData.paper}\n${lang === "en" ? "Artwork size" : "مقاس العمل"}: ${formData.size === "custom" ? formData.customSize || "—" : (SIZE_OPTIONS.find((size) => size.id === formData.size)?.[lang] || "—")}\n${lang === "en" ? "Preferred deadline" : "الموعد المطلوب"}: ${formData.deadline || "—"}\n\n${t("customTextLabel")}:\n${formData.customText || "—"}\n\n${t("notesLabel")}:\n${formData.notes || "—"}`}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}

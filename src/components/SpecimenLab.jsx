import { useState } from "react";
import {
  Type,
  Palette,
  RotateCcw,
  Send,
  Bookmark,
  ShoppingBag,
  Check,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Minus,
  Plus,
  Copy,
} from "lucide-react";
import { FONTS, PRESET_TEXTS } from "../data/catalog.mjs";
import { renderWithTahmir } from "../utils/diacritics.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { supabase, isSupabaseConfigured, isDemoMode } from "../lib/supabase.mjs";
import { calculateCustomItemPrice, formatPrice } from "../utils/pricing.mjs";

function generateSpecimenId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `sp-${crypto.randomUUID()}`;
  }
  return `sp-${Math.random().toString(36).slice(2, 10)}`;
}

function getCurrentTimestamp() {
  return new Date().toISOString();
}

export default function SpecimenLab({
  onSendToCommission = () => {},
  onRequireAuth = () => {},
  loadedSpecimen = null,
}) {
  const { user } = useAuth();
  const { addItem, setIsOpen } = useCart();
  const { t, lang } = useLanguage();
  const { showToast, confirmAction } = useToast();

  const [selectedFontId, setSelectedFontId] = useState(
    () => loadedSpecimen?.font_id || "amiri",
  );
  const [text, setText] = useState(
    () => loadedSpecimen?.text_content || PRESET_TEXTS[0].text,
  );
  const [fontSize, setFontSize] = useState(
    () => loadedSpecimen?.font_size || 44,
  );
  const [tahmirEnabled, setTahmirEnabled] = useState(
    () => loadedSpecimen?.tahmir_enabled ?? true,
  );
  const [darkPaper, setDarkPaper] = useState(() =>
    Boolean(loadedSpecimen?.dark_paper),
  );
  const [alignment, setAlignment] = useState(
    () => loadedSpecimen?.alignment || "center",
  );
  const [lineHeight, setLineHeight] = useState(
    () => loadedSpecimen?.line_height || 1.85,
  );
  const [letterSpacing, setLetterSpacing] = useState(
    () => loadedSpecimen?.letter_spacing || 0,
  );
  const [inkColor, setInkColor] = useState(
    () => loadedSpecimen?.ink_color || "#14261E",
  );

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");

  const activeFont = FONTS.find((f) => f.id === selectedFontId) || FONTS[0];

  const labItemPrice = calculateCustomItemPrice({
    basePrice: 260,
    sizeId: "50x70",
    frameId: "walnut",
    paperId: "cotton",
    tahmir: tahmirEnabled,
  });

  const handleReset = async () => {
    if (
      !(await confirmAction(t("confirmResetLab"), {
        confirmLabel: t("reset"),
        variant: "danger",
      }))
    ) {
      return;
    }
    setSelectedFontId("amiri");
    setText(PRESET_TEXTS[0].text);
    setFontSize(44);
    setTahmirEnabled(true);
    setDarkPaper(false);
    setAlignment("center");
    setLineHeight(1.85);
    setLetterSpacing(0);
    setInkColor("#14261E");
    setSaveError("");
  };

  const handleSaveToAccount = async () => {
    if (!user) {
      onRequireAuth("login");
      return;
    }

    const cleanText = text.trim();
    if (!cleanText) {
      setSaveError(
        lang === "en"
          ? "Please enter text before saving."
          : "يرجى كتابة نص أولاً قبل الحفظ.",
      );
      return;
    }

    setSaving(true);
    setSaveError("");

    const record = {
      user_id: user.id,
      title: cleanText.slice(0, 30),
      font_id: activeFont.id,
      font_name: activeFont.name,
      text_content: cleanText,
      font_size: fontSize,
      tahmir_enabled: tahmirEnabled,
      dark_paper: darkPaper,
      alignment,
      line_height: lineHeight,
      letter_spacing: letterSpacing,
      ink_color: inkColor,
      created_at: getCurrentTimestamp(),
    };

    try {
      let savedRemotely = false;
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from("saved_specimens")
          .insert([
            {
              user_id: record.user_id,
              title: record.title,
              font_id: record.font_id,
              font_name: record.font_name,
              text_content: record.text_content,
              font_size: record.font_size,
              tahmir_enabled: record.tahmir_enabled,
              dark_paper: record.dark_paper,
              alignment: record.alignment,
              line_height: record.line_height,
              letter_spacing: record.letter_spacing,
              ink_color: record.ink_color,
              created_at: record.created_at,
            },
          ]);
        if (error) {
          throw new Error(
            lang === "en"
              ? "Could not save the design to your account. Please try again."
              : "تعذر حفظ التصميم في حسابك، حاول مرة أخرى.",
          );
        }
        savedRemotely = true;
      } else if (!isDemoMode) {
        throw new Error(
          lang === "en"
            ? "Accounts are not enabled yet, so designs cannot be saved."
            : "الحسابات غير مفعّلة بعد، فلا يمكن حفظ التصاميم.",
        );
      }

      if (!savedRemotely) {
        let existing = [];
        try {
          const parsed = JSON.parse(
            localStorage.getItem("dar_alnakheel_demo_specimens") || "[]",
          );
          existing = Array.isArray(parsed) ? parsed : [];
        } catch {
          existing = [];
        }
        localStorage.setItem(
          "dar_alnakheel_demo_specimens",
          JSON.stringify([
            { id: generateSpecimenId(), ...record },
            ...existing,
          ]),
        );
      }

      setSavedSuccess(true);
      showToast(
        lang === "en"
          ? savedRemotely
            ? "Design saved to your account"
            : "Design saved on this device (demo mode)"
          : savedRemotely
            ? "تم حفظ التصميم في حسابك"
            : "تم حفظ التصميم على هذا الجهاز (وضع تجريبي)",
      );
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setSaveError(
        err.message ||
          (lang === "en"
            ? "Failed to save design, please try again."
            : "تعذر حفظ التصميم، حاول مرة أخرى."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOrderFromLab = () => {
    const cleanText = text.trim();
    if (!cleanText) {
      setSaveError(
        lang === "en"
          ? "Please enter text before adding to cart."
          : "يرجى كتابة النص المطلوب طباعته قبل الإضافة للسلة.",
      );
      return;
    }
    setSaveError("");

    addItem({
      title:
        lang === "en"
          ? "Custom Calligraphic Print from Lab"
          : "لوحة خطية مخصصة من المختبر",
      font: lang === "en" ? activeFont.latinName : activeFont.name,
      sizeLabel: lang === "en" ? "Medium (50 × 70 cm)" : "متوسط (50 × 70 سم)",
      frameLabel: lang === "en" ? "Natural Walnut Frame" : "إطار خشب جوز طبيعي",
      paperLabel: darkPaper
        ? lang === "en" ? "Dark paper" : "ورق داكن"
        : lang === "en" ? "Ivory Cotton 320gsm" : "ورق قطني عاجي 320 جم",
      productId: "lab-custom",
      sizeId: "50x70",
      frameId: "walnut",
      paperId: darkPaper ? "obsidian" : "cotton",
      tahmir: tahmirEnabled,
      fontId: activeFont.id,
      inkColor,
      darkPaper,
      alignment,
      fontSize,
      lineHeight,
      customText: cleanText,
      unitPrice: labItemPrice,
    });
    showToast(
      lang === "en"
        ? "Custom print added to your cart"
        : "تمت إضافة اللوحة المخصصة إلى السلة",
    );
    setIsOpen(true);
  };
  const handleAdoptInCommission = () => {
    const cleanText = text.trim();
    if (!cleanText) {
      setSaveError(
        lang === "en"
          ? "Please enter text before using the commission form."
          : "يرجى كتابة النص قبل اعتماده في نموذج التكليف.",
      );
      return;
    }
    setSaveError("");
    onSendToCommission({
      customText: cleanText,
      font: activeFont.name,
    });
  };

  const handleCopyText = async () => {
    const cleanText = text.trim();
    if (!cleanText) return;
    try {
      await navigator.clipboard.writeText(cleanText);
      setSaveError(
        lang === "en"
          ? "Text copied to clipboard."
          : "تم نسخ النص إلى الحافظة.",
      );
      setTimeout(() => setSaveError(""), 1800);
    } catch {
      setSaveError(
        lang === "en"
          ? "Copying is not supported in this browser."
          : "المتصفح لا يدعم النسخ التلقائي.",
      );
    }
  };

  return (
    <section id="lab" className="border-b border-[#14261E]/15 py-12 sm:py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#14261E]/15 pb-8 md:flex-row md:items-end">
          <div>
            <h2 className="font-amiri text-3xl font-bold text-[#14261E] sm:text-4xl">
              {t("labTitle")}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#14261E]/75 sm:text-base">
              {t("labDesc")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 self-start border border-[#14261E]/25 px-3.5 py-2 text-xs font-medium transition-colors hover:border-[#14261E]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t("reset")}</span>
          </button>
        </div>

        {/* شريط اختيار الخطوط */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {FONTS.map((font) => {
            const isSelected = font.id === selectedFontId;
            return (
              <button
                key={font.id}
                type="button"
                onClick={() => setSelectedFontId(font.id)}
                className={`border p-5 text-start transition-all ${
                  isSelected
                    ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
                    : "border-[#14261E]/20 bg-white/60 text-[#14261E] hover:border-[#14261E]"
                }`}
              >
                <div className="flex items-center justify-between text-xs opacity-75">
                  <span>
                    {font.category ||
                      (lang === "en" ? "Arabic Script" : "خط عربي")}
                  </span>
                  <span>{font.latinName}</span>
                </div>
                <div className={`${font.className} mt-2 text-2xl font-bold`}>
                  {lang === "en" ? font.latinName : font.name}
                </div>
                <p className="mt-2 text-xs leading-relaxed opacity-80">
                  {font.description ||
                    (lang === "en"
                      ? "Balanced traditional letterforms for refined editorial compositions."
                      : "حروف تقليدية متوازنة لتكوينات تحريرية راقية.")}
                </p>
              </button>
            );
          })}
        </div>

        {/* أدوات التحكم في المختبر */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#14261E]/20 bg-white/70 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#14261E]/70">
              {t("presetsLabel")}
            </span>
            {PRESET_TEXTS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setText(preset.text);
                  setSaveError("");
                }}
                className="border border-[#14261E]/20 px-2.5 py-1 text-xs transition-colors hover:bg-[#14261E] hover:text-[#FBF9F5]"
              >
                {lang === "en" ? preset.labelEn || preset.label : preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <label className="flex items-center gap-2 text-xs font-medium">
              <Type className="h-4 w-4 text-[#9E2A2B]" />
              <span>
                {t("sizeLabel")}: {fontSize}px
              </span>
              <input
                type="range"
                min="24"
                max="72"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-24 accent-[#9E2A2B]"
              />
            </label>

            <button
              type="button"
              onClick={() => setTahmirEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors ${
                tahmirEnabled
                  ? "border-[#9E2A2B] bg-[#9E2A2B] text-[#FBF9F5]"
                  : "border-[#14261E]/25 text-[#14261E]"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />
              <span>{t("tahmirBtn")}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkPaper((prev) => !prev)}
              className="inline-flex items-center gap-1.5 border border-[#14261E]/25 px-3 py-1.5 text-xs font-medium transition-colors hover:border-[#14261E]"
            >
              <Palette className="h-3.5 w-3.5" />
              <span>{darkPaper ? t("lightPaperBtn") : t("darkPaperBtn")}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border border-[#14261E]/15 bg-white/75 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="mb-2 block text-[11px] font-semibold text-[#14261E]/70">
              {lang === "en" ? "Alignment" : "محاذاة النص"}
            </span>
            <div className="grid grid-cols-3 border border-[#14261E]/20">
              {[
                ["right", AlignRight],
                ["center", AlignCenter],
                ["left", AlignLeft],
              ].map(([value, Icon]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAlignment(value)}
                  className={`flex min-h-10 items-center justify-center border-e border-[#14261E]/10 last:border-e-0 ${
                    alignment === value
                      ? "bg-[#14261E] text-[#FBF9F5]"
                      : "text-[#14261E] hover:bg-[#14261E]/5"
                  }`}
                  aria-label={value}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#14261E]/70">
              <span>{lang === "en" ? "Line height" : "تباعد الأسطر"}</span>
              <span>{lineHeight.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min="1.2"
              max="2.4"
              step="0.05"
              value={lineHeight}
              onChange={(e) => setLineHeight(Number(e.target.value))}
              className="h-10 w-full accent-[#9E2A2B]"
            />
          </label>

          <label className="block">
            <span className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#14261E]/70">
              <span>{lang === "en" ? "Letter spacing" : "تباعد الحروف"}</span>
              <span>{letterSpacing}px</span>
            </span>
            <input
              type="range"
              min="-2"
              max="0"
              step="0.5"
              value={letterSpacing}
              onChange={(e) => setLetterSpacing(Number(e.target.value))}
              className="h-10 w-full accent-[#9E2A2B]"
            />
          </label>

          <div>
            <span className="mb-2 block text-[11px] font-semibold text-[#14261E]/70">
              {lang === "en" ? "Ink tone" : "لون الحبر"}
            </span>
            <div className="grid grid-cols-5 gap-2">
              {["#14261E", "#F4EFE6", "#9E2A2B", "#C59B27", "#263F35"].map(
                (color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setInkColor(color)}
                    className={`h-10 border border-[#14261E]/20 transition-transform hover:scale-95 ${
                      inkColor === color ? "ring-2 ring-[#C59B27] ring-offset-2" : ""
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={color}
                  />
                ),
              )}
            </div>
          </div>
        </div>

        {/* منصة المعاينة الحية */}
        <div
          className={`mt-4 border border-[#14261E] p-8 transition-colors sm:p-12 ${
            darkPaper
              ? "bg-[#14261E] text-[#FBF9F5]"
              : "bg-[#FBF9F5] text-[#14261E]"
          }`}
        >
          <div className="mb-4 flex items-center justify-between text-xs opacity-60">
            <span>
              {t("activeFontLabel")}:{" "}
              {lang === "en" ? activeFont.latinName : activeFont.name}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFontSize((size) => Math.max(24, size - 2))}
                className="icon-button h-8 w-8"
                aria-label={lang === "en" ? "Decrease size" : "تصغير الحجم"}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFontSize((size) => Math.min(72, size + 2))}
                className="icon-button h-8 w-8"
                aria-label={lang === "en" ? "Increase size" : "تكبير الحجم"}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <span className="hidden sm:inline">{t("labHint")}</span>
            </div>
          </div>

          <div
            dir="rtl"
            style={{
              fontSize: `${fontSize}px`,
              lineHeight,
              letterSpacing: `${letterSpacing}px`,
              textAlign: alignment,
              color:
                darkPaper && inkColor === "#14261E"
                  ? "#FBF9F5"
                  : inkColor,
            }}
            className={`${activeFont.className} min-h-[180px] break-words transition-all duration-300 sm:min-h-[220px]`}
          >
            {renderWithTahmir(text, tahmirEnabled)}
          </div>

          <div className="mt-8 border-t border-current/15 pt-4">
            <div className="relative">
              <label htmlFor="specimen-input" className="sr-only">
                {t("labPlaceholder")}
              </label>
              <textarea
                id="specimen-input"
                dir="rtl"
                rows="2"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (saveError) setSaveError("");
                }}
                placeholder={t("labPlaceholder")}
                className={`w-full resize-none border px-4 py-3 pe-12 text-sm focus:outline-none ${
                  darkPaper
                    ? "border-[#FBF9F5]/25 bg-[#FBF9F5]/5 text-[#FBF9F5] placeholder:text-[#FBF9F5]/40 focus:border-[#FBF9F5]"
                    : "border-[#14261E]/25 bg-white text-[#14261E] placeholder:text-[#14261E]/40 focus:border-[#14261E]"
                }`}
              />
              <button
                type="button"
                onClick={handleCopyText}
                className="absolute end-2 top-2 flex h-9 w-9 items-center justify-center border border-current/15 opacity-70 transition-opacity hover:opacity-100"
                aria-label={lang === "en" ? "Copy text" : "نسخ النص"}
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>

          {saveError && (
            <p className="mt-3 text-xs font-semibold text-[#FF9D9E]">{saveError}</p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleSaveToAccount}
              disabled={saving}
              className={`inline-flex items-center gap-1.5 border px-4 py-2.5 text-xs font-medium transition-colors ${
                darkPaper
                  ? "border-[#FBF9F5]/30 text-[#FBF9F5] hover:bg-[#FBF9F5] hover:text-[#14261E]"
                  : "border-[#14261E]/30 text-[#14261E] hover:bg-[#14261E] hover:text-[#FBF9F5]"
              }`}
            >
              {savedSuccess ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{t("savedToAccount")}</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>{saving ? t("saving") : t("saveToAccount")}</span>
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleOrderFromLab}
                className="inline-flex items-center gap-2 border border-[#FBF9F5]/20 bg-[#14261E] px-4 py-2.5 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#9E2A2B]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>
                  {t("addToCart")} ({formatPrice(labItemPrice, lang)})
                </span>
              </button>

              <button
                type="button"
                onClick={handleAdoptInCommission}
                className="inline-flex items-center gap-2 bg-[#9E2A2B] px-4 py-2.5 text-xs font-semibold text-[#FBF9F5] transition-opacity hover:opacity-90"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t("adoptInCommission")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

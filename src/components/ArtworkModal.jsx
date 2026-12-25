import { useEffect, useState } from "react";
import { ShoppingBag, X } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { resolveCalligraphyFont } from "../utils/fontHelper.mjs";
import {
  calculateCustomItemPrice,
  formatPrice,
  FRAME_OPTIONS,
  PAPER_OPTIONS,
  SIZE_OPTIONS,
} from "../utils/pricing.mjs";

export default function ArtworkModal({ artwork, onClose }) {
  const { lang, t } = useLanguage();
  const { addItem, setIsOpen } = useCart();
  const { showToast } = useToast();
  const isIdentity = artwork?.category === "هويات بصرية";
  const defaultSize = artwork?.dimensions?.includes("70 × 100") ? "70x100" : artwork?.dimensions?.includes("40 × 50") || artwork?.dimensions?.includes("30 × 40") ? "30x40" : "50x70";
  const defaultPaper = artwork?.paper?.includes("أسود") ? "obsidian" : artwork?.paper?.includes("يدوي") ? "handmade" : "cotton";
  const [sizeId, setSizeId] = useState(defaultSize);
  const [frameId, setFrameId] = useState(isIdentity ? "unframed" : "walnut");
  const [paperId, setPaperId] = useState(defaultPaper);
  const [tahmir, setTahmir] = useState(!isIdentity && Boolean(artwork?.ink?.includes("تحمير")));

  useEffect(() => {
    if (!artwork) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [artwork, onClose]);

  if (!artwork) return null;

  const font = resolveCalligraphyFont(artwork.fontClass || artwork.script);
  const price = calculateCustomItemPrice({
    basePrice: artwork.basePrice,
    sizeId,
    frameId,
    paperId,
    tahmir,
  });
  const size = SIZE_OPTIONS.find((item) => item.id === sizeId);
  const frame = FRAME_OPTIONS.find((item) => item.id === frameId);
  const paper = PAPER_OPTIONS.find((item) => item.id === paperId);

  const handleAdd = () => {
    addItem({
      productId: artwork.id,
      sizeId: isIdentity ? "" : sizeId,
      frameId: isIdentity ? "" : frameId,
      paperId: isIdentity ? "" : paperId,
      tahmir: isIdentity ? false : tahmir,
      title: lang === "en" && artwork.titleEn ? artwork.titleEn : artwork.title,
      font: lang === "en" ? font.labelEn : font.labelAr,
      sizeLabel: isIdentity ? artwork.dimensions : lang === "en" ? size.labelEn : size.label,
      frameLabel: isIdentity ? (lang === "en" ? "Digital files + founding board" : "ملفات رقمية + لوحة تأسيسية") : lang === "en" ? frame.labelEn : frame.label,
      paperLabel: isIdentity ? artwork.paper : lang === "en" ? paper.labelEn : paper.label,
      customText: artwork.excerpt,
      unitPrice: price,
      quantity: 1,
    });
    showToast(
      lang === "en"
        ? "Your customized artwork was added"
        : "تمت إضافة العمل المخصص إلى السلة",
    );
    onClose();
    setIsOpen(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14261E]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop my-8 w-full max-w-4xl border border-[#14261E] bg-[#FBF9F5] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b border-[#14261E]/15 px-5 py-4">
          <h3 className="font-amiri text-xl font-bold text-[#14261E]">
            {lang === "en" && artwork.titleEn ? artwork.titleEn : artwork.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#14261E]/20 p-2 hover:bg-[#14261E] hover:text-[#FBF9F5]"
            aria-label={lang === "en" ? "Close" : "إغلاق"}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1.05fr_.95fr]">
          <div className="border-b border-[#14261E]/15 p-5 md:border-b-0 md:border-e">
            <div
              dir="rtl"
              className="flex min-h-72 items-center justify-center border border-[#C59B27]/40 bg-white p-8 text-center"
            >
              <p
                style={{ fontFamily: font.fontFamily }}
                className={`${font.className} text-2xl leading-loose text-[#14261E] sm:text-3xl`}
              >
                {artwork.excerpt}
              </p>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#14261E]/70">
              {lang === "en" ? artwork.descriptionEn : artwork.description}
            </p>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                {lang === "en" ? "Size" : "المقاس"}
              </label>
              <select disabled={isIdentity} value={sizeId} onChange={(e) => setSizeId(e.target.value)} className="w-full border border-[#14261E]/25 bg-white px-3 py-2.5 text-sm">
                {SIZE_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>{lang === "en" ? item.labelEn : item.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                {lang === "en" ? "Frame" : "الإطار"}
              </label>
              <select disabled={isIdentity} value={frameId} onChange={(e) => setFrameId(e.target.value)} className="w-full border border-[#14261E]/25 bg-white px-3 py-2.5 text-sm">
                {FRAME_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>{lang === "en" ? item.labelEn : item.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                {lang === "en" ? "Paper" : "الورق"}
              </label>
              <select disabled={isIdentity} value={paperId} onChange={(e) => setPaperId(e.target.value)} className="w-full border border-[#14261E]/25 bg-white px-3 py-2.5 text-sm">
                {PAPER_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>{lang === "en" ? item.labelEn : item.label}</option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between border border-[#14261E]/20 bg-white p-3 text-xs">
              <span>{lang === "en" ? "Vermilion diacritic treatment" : "تحمير التشكيل بالزنجفر"}</span>
              <input type="checkbox" disabled={isIdentity} checked={tahmir} onChange={(e) => setTahmir(e.target.checked)} className="accent-[#9E2A2B]" />
            </label>

            <div className="border-t border-[#14261E]/15 pt-5">
              <div className="flex items-end justify-between">
                <span className="text-xs text-[#14261E]/65">{lang === "en" ? "Piece price before VAT & shipping" : "سعر القطعة قبل الضريبة والشحن"}</span>
                <strong className="font-amiri text-2xl text-[#9E2A2B]">{formatPrice(price, lang)}</strong>
              </div>
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 flex w-full items-center justify-center gap-2 bg-[#14261E] px-5 py-3 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#9E2A2B]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{t("addToCart")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

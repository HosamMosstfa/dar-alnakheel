import { useState, useEffect } from "react";
import { Eye } from "lucide-react";
import { fetchProducts } from "../utils/productsService.js";
import { resolveCalligraphyFont } from "../utils/fontHelper.js";
import { formatPrice } from "../utils/pricing.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function ArchiveSection({ onSelectArtwork }) {
  const { t, lang } = useLanguage();
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    let active = true;
    fetchProducts().then((data) => {
      if (active) setProducts(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const categories = [
    { id: "all", label: t("catAll") },
    {
      id: "معلقات شعرية",
      label: lang === "en" ? "Poetry Wall Art" : "معلقات شعرية",
    },
    {
      id: "هويات بصرية",
      label: lang === "en" ? "Brand Identities" : "هويات بصرية",
    },
    {
      id: "إصدارات محدودة",
      label: lang === "en" ? "Limited Editions" : "إصدارات محدودة",
    },
  ];

  const visibleProducts =
    selectedCategory === "all"
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <section
      id="archive"
      className="border-b border-[#14261E]/15 py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#14261E]/15 pb-6">
          <div>
            <h2 className="font-amiri text-2xl font-bold text-[#14261E] sm:text-4xl">
              {t("archiveTitle")}
            </h2>
            <p className="mt-2 text-sm text-[#14261E]/75">
              {t("archiveSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                  selectedCategory === cat.id
                    ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
                    : "border-[#14261E]/25 bg-white text-[#14261E] hover:border-[#14261E]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {visibleProducts.map((art) => {
            const resolvedFont = resolveCalligraphyFont(
              art.fontClass || art.script,
            );
            return (
              <article
                key={art.id}
                className="letterpress-card group flex flex-col justify-between border border-[#14261E]/20 bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#9E2A2B]">
                      {art.category}
                    </span>
                    <span className="text-[#14261E]/60">{art.edition}</span>
                  </div>

                  <h3 className="font-amiri mt-2 text-xl font-bold text-[#14261E] transition-colors group-hover:text-[#9E2A2B]">
                    {lang === "en" && art.titleEn ? art.titleEn : art.title}
                  </h3>

                  <div
                    dir="rtl"
                    className="my-5 border border-[#14261E]/15 bg-[#FBF9F5] p-6 text-center transition-colors group-hover:border-[#C59B27]/60"
                  >
                    <p
                      style={{ fontFamily: resolvedFont.fontFamily }}
                      className={`${resolvedFont.className} text-xl leading-loose text-[#14261E] transition-transform duration-300 group-hover:scale-[1.02] sm:text-2xl`}
                    >
                      {art.excerpt}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-[#14261E]/75">
                    {lang === "en" && art.descriptionEn
                      ? art.descriptionEn
                      : art.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#14261E]/10 pt-4">
                  <div>
                    <span className="block text-[10px] text-[#14261E]/60">
                      {lang === "en" ? "Starting from" : "يبدأ من"}
                    </span>
                    <strong className="font-amiri text-xl font-bold text-[#9E2A2B]">
                      {formatPrice(art.basePrice, lang)}
                    </strong>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectArtwork(art)}
                    className="inline-flex items-center gap-2 bg-[#14261E] px-4 py-2.5 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#9E2A2B]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{t("customizeAndOrder")}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

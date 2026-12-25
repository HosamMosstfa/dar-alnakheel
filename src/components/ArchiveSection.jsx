import { useState, useEffect } from "react";
import { Eye } from "lucide-react";
import { fetchProducts } from "../utils/productsService.mjs";
import { calculateCustomItemPrice, formatPrice } from "../utils/pricing.mjs";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function ArchiveSection({ onSelectArtwork }) {
  const { t, lang } = useLanguage();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeCategory, setActiveCategory] = useState("الكل");

  const categories = [
    { key: "الكل", label: t("catAll") },
    { key: "معلقات شعرية", label: t("catPoetry") },
    { key: "هويات بصرية", label: t("catIdentity") },
    { key: "إصدارات محدودة", label: t("catLimited") },
  ];

  useEffect(() => {
    let active = true;
    fetchProducts({ includeInactive: false })
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((error) => {
        if (active) {
          setLoadError(error?.message || "collection-load-failed");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredArtworks =
    activeCategory === "الكل"
      ? products
      : products.filter((item) => item.category === activeCategory);

  return (
    <section
      id="archive"
      className="border-b border-[#14261E]/15 bg-white/20 py-12 sm:py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 border-b border-[#14261E]/15 pb-8 md:flex-row md:items-end">
          <div>
            <h2 className="font-amiri text-3xl font-bold text-[#14261E] sm:text-4xl">
              {t("archiveTitle")}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#14261E]/75 sm:text-base">
              {t("archiveDesc")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                aria-pressed={activeCategory === cat.key}
                className={`border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeCategory === cat.key
                    ? "border-[#14261E] bg-[#14261E] text-[#FBF9F5]"
                    : "border-[#14261E]/25 text-[#14261E] hover:border-[#14261E]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse border border-[#14261E]/15 bg-white/50 p-6"
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="mt-10 border border-[#9E2A2B]/25 bg-[#9E2A2B]/5 p-8 text-center text-sm text-[#9E2A2B]">
            {loadError === "collection-load-failed"
              ? lang === "en"
                ? "Unable to load the collection."
                : "تعذر تحميل الأعمال."
              : loadError}
          </div>
        ) : filteredArtworks.length === 0 ? (
          <div className="mt-10 border border-[#14261E]/15 bg-white/70 p-10 text-center text-sm text-[#14261E]/65">
            {lang === "en"
              ? "No artworks are available in this category."
              : "لا توجد أعمال متاحة في هذه الفئة حالياً."}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
            {filteredArtworks.map((artwork, index) => (
              <article
                key={artwork.id}
                onClick={() => onSelectArtwork(artwork)}
                role="button"
                tabIndex={0}
                aria-label={lang === "en" && artwork.titleEn ? artwork.titleEn : artwork.title}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelectArtwork(artwork); } }}
                style={{
                  animationDelay: `${Math.min(index * 70, 280)}ms`,
                }}
                className="stagger-card letterpress-card group cursor-pointer border border-[#14261E]/20 bg-white p-5 sm:p-7"
              >
                <div className="flex items-center justify-between text-xs text-[#14261E]/65">
                  <span>{lang === "en" ? ({ "معلقات شعرية": "Poetry broadsides", "هويات بصرية": "Brand identities", "إصدارات محدودة": "Limited editions" }[artwork.category] || artwork.category) : artwork.category}</span>
                  <span className="font-bold text-[#9E2A2B]">
                    {t("startsFrom")} {formatPrice(artwork.category === "هويات بصرية" ? artwork.basePrice : calculateCustomItemPrice({ basePrice: artwork.basePrice, sizeId: "30x40", frameId: "unframed", paperId: "cotton", tahmir: false }), lang)}
                  </span>
                </div>

                <div
                  dir="rtl"
                  className="my-6 flex min-h-[140px] items-center justify-center border border-[#14261E]/15 bg-[#FBF9F5] p-6 text-center"
                >
                  <p
                    className={`${artwork.fontClass} text-2xl leading-relaxed text-[#14261E] sm:text-3xl`}
                  >
                    {artwork.excerpt}
                  </p>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-amiri text-xl font-bold text-[#14261E] group-hover:text-[#9E2A2B]">
                      {lang === "en" && artwork.titleEn ? artwork.titleEn : artwork.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#14261E]/70">
                      {[artwork.paper, artwork.dimensions].filter(Boolean).join(" • ")}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 border border-[#14261E]/20 px-2.5 py-1 text-xs font-medium group-hover:bg-[#14261E] group-hover:text-[#FBF9F5]">
                    <Eye className="h-3.5 w-3.5" />
                    <span>{t("customizeAndBuy")}</span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

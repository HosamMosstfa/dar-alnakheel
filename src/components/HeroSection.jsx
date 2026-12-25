import {
  Sparkles,
  ArrowDownLeft,
  BookOpen,
  Award,
  ShieldCheck,
  Feather,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext.jsx";
import { renderWithTahmir } from "../utils/diacritics.jsx";

export default function HeroSection() {
  const { t, lang } = useLanguage();

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="bg-heritage-pattern relative isolate overflow-hidden border-b border-[#14261E]/15 py-14 sm:py-20 lg:py-24">
      <div className="absolute -inset-y-24 end-[8%] -z-10 h-[430px] w-[430px] rotate-12 rounded-full border border-[#C59B27]/15" />
      <div className="absolute -inset-y-16 end-[12%] -z-10 h-[320px] w-[320px] -rotate-12 rounded-full border border-[#9E2A2B]/10" />
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div className="animate-fade-up lg:col-span-7">
          <div className="inline-flex items-center gap-2 border border-[#C59B27]/35 bg-white/90 px-3.5 py-2 text-xs font-semibold text-[#9E2A2B] shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-[#C59B27]" />
            <span>{t("heroBadge")}</span>
          </div>

          <h1 className="font-amiri mt-6 max-w-3xl text-4xl font-bold leading-[1.22] text-[#14261E] sm:text-5xl sm:leading-[1.12] lg:text-6xl">
            {t("heroTitle")}
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#14261E]/75 sm:text-base">
            {t("heroSubtitle")}
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <button
              type="button"
              onClick={() => scrollTo("lab")}
              className="inline-flex items-center gap-2 bg-[#14261E] px-6 py-3.5 text-xs font-semibold text-[#FBF9F5] shadow-[4px_4px_0px_0px_#9E2A2B] transition-all hover:-translate-y-0.5 hover:bg-[#9E2A2B] active:translate-y-0"
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>{t("heroCtaLab")}</span>
            </button>

            <button
              type="button"
              onClick={() => scrollTo("archive")}
              className="inline-flex items-center gap-2 border border-[#14261E] bg-white px-6 py-3.5 text-xs font-semibold text-[#14261E] transition-all hover:-translate-y-0.5 hover:bg-[#14261E] hover:text-[#FBF9F5]"
            >
              <BookOpen className="h-4 w-4 text-[#9E2A2B]" />
              <span>{t("heroCtaArchive")}</span>
            </button>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#14261E]/15 pt-6 text-xs">
            <div className="flex items-center gap-2">
              <Feather className="h-4 w-4 shrink-0 text-[#9E2A2B]" />
              <span className="font-medium">
                {lang === "en" ? "320gsm Cotton" : "ورق قطني فاخر ٣٢٠ جم"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 shrink-0 text-[#C59B27]" />
              <span className="font-medium">
                {lang === "en" ? "Signed Editions" : "إصدارات مرقّمة وموقّعة"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#9E2A2B]" />
              <span className="font-medium">
                {lang === "en" ? "Insured Delivery" : "تغليف متحفي مؤمّن"}
              </span>
            </div>
          </div>
        </div>

        <div className="animate-fade-up animate-delay-200 lg:col-span-5">
          <div className="animate-float-slow border-2 border-[#14261E] bg-white p-6 sm:p-8">
            <div className="relative border border-[#C59B27]/50 bg-[#FBF9F5] p-7 text-center sm:p-9">
              <span className="inline-block border border-[#9E2A2B]/30 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-[#9E2A2B]">
                {lang === "en"
                  ? "ROYAL EDITION • 2026"
                  : "نموذج مطبعي ملكي • ٢٠٢٦"}
              </span>
              <p
                dir="rtl"
                className="font-amiri mt-5 text-2xl leading-loose text-[#14261E] sm:text-3xl"
              >
                {renderWithTahmir("وَمَا نَيْلُ الْمَطَالِبِ بِالتَّمَنِّي")}
                <br />
                {renderWithTahmir("وَلَكِنْ تُؤْخَذُ الدُّنْيَا غِلَابَا")}
              </p>
              <div className="mt-6 border-t border-[#14261E]/15 pt-3 text-[11px] text-[#14261E]/65">
                {lang === "en"
                  ? "Hand-Rubricated Vermilion Diacritics • Dammam Press"
                  : "تحمير الزنجفر الأصيل • مطبعة دار النخيل بالدمام"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import BrandLogo from "./BrandLogo.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { BRAND_CONFIG } from "../config/brand.mjs";

export default function Footer() {
  const { t, lang } = useLanguage();
  const year = new Date().getFullYear();
  const links = [
    ["#lab", lang === "en" ? "Type Lab" : "مختبر الخط"],
    ["#archive", lang === "en" ? "Archive & Shop" : "المتجر والأرشيف"],
    ["#commission", lang === "en" ? "Bespoke Commission" : "تكليف خاص"],
  ];
  return (
    <footer className="border-t-4 border-[#C59B27] bg-[#14261E] py-12 text-[#FBF9F5]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
        <div className="flex items-start gap-3">
          <BrandLogo size="sm" />
          <div>
            <p className="font-amiri text-xl font-bold">{t("brandName")}</p>
            <p className="mt-1 text-xs text-[#E8C766]">{t("brandTagline")}</p>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#FBF9F5]/70">
              {t("footerRights")}
            </p>
          </div>
        </div>
        <nav aria-label={lang === "en" ? "Footer" : "روابط الموقع"}>
          <p className="text-xs font-bold tracking-wide text-[#E8C766]">
            {lang === "en" ? "Explore" : "تصفح"}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {links.map(([href, label]) => (
              <li key={href}>
                <a href={href} className="text-[#FBF9F5]/85 underline-offset-4 hover:text-white hover:underline">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="text-xs font-bold tracking-wide text-[#E8C766]">
            {lang === "en" ? "Contact" : "تواصل"}
          </p>
          <a
            href={`mailto:${BRAND_CONFIG.email}`}
            dir="ltr"
            className="mt-3 inline-block text-sm text-[#FBF9F5]/85 underline-offset-4 hover:text-white hover:underline"
          >
            {BRAND_CONFIG.email}
          </a>
          {BRAND_CONFIG.phone && (
            <a
              href={`tel:${BRAND_CONFIG.phone.replace(/\s/g, "")}`}
              dir="ltr"
              className="mt-2 block text-sm text-[#FBF9F5]/85 underline-offset-4 hover:text-white hover:underline"
            >
              {BRAND_CONFIG.phone}
            </a>
          )}
          <p className="mt-3 text-xs text-[#FBF9F5]/70">{t("footerHours")}</p>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-6xl border-t border-[#FBF9F5]/15 px-4 pt-5 text-xs text-[#FBF9F5]/60 sm:px-6">
        © {year} {t("brandName")}
      </div>
    </footer>
  );
}

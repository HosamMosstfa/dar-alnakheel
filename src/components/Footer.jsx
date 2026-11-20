import BrandLogo from "./BrandLogo.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-[#14261E]/15 bg-[#14261E] py-10 text-[#FBF9F5]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <div>
            <p className="font-amiri text-lg font-bold">{t("brandName")}</p>
            <p className="text-xs text-[#9E2A2B]">{t("brandTagline")}</p>
          </div>
        </div>
        <p className="text-xs text-[#FBF9F5]/65">{t("footerRights")}</p>
      </div>
    </footer>
  );
}

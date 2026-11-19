import {
  Feather,
  ShoppingBag,
  User,
  LogOut,
  LayoutDashboard,
  Shield,
  Sun,
  Moon,
  Globe,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function Navbar({ currentView, setCurrentView, onOpenAuth }) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { itemCount, setIsOpen } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const { toggleLanguage, t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 border-b border-[#14261E]/15 bg-[#FBF9F5]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <button
          type="button"
          onClick={() => setCurrentView("store")}
          className="flex items-center gap-3 text-start group"
        >
          <div className="flex h-10 w-10 items-center justify-center border border-[#14261E] bg-[#14261E] text-[#FBF9F5] transition-colors group-hover:bg-[#9E2A2B] group-hover:border-[#9E2A2B]">
            <Feather className="h-5 w-5" />
          </div>
          <div>
            <span className="font-amiri block text-xl font-bold leading-none text-[#14261E]">
              {t("brandName")}
            </span>
            <span className="mt-1 block text-xs text-[#14261E]/65">
              {t("brandSubtitle")} • {t("city")}
            </span>
          </div>
        </button>

        {currentView === "store" && (
          <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
            <a href="#lab" className="hover:text-[#9E2A2B]">
              {t("navLab")}
            </a>
            <a href="#archive" className="hover:text-[#9E2A2B]">
              {t("navArchive")}
            </a>
            <a href="#commission" className="hover:text-[#9E2A2B]">
              {t("navCommission")}
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2">
          {/* زر تبديل اللغة عربي / إنجليزي */}
          <button
            type="button"
            onClick={toggleLanguage}
            title={t("switchLangTitle")}
            aria-label={t("switchLangTitle")}
            className="inline-flex items-center gap-1 border border-[#14261E]/25 bg-white px-2.5 py-2 text-xs font-semibold text-[#14261E] transition-colors hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
          >
            <Globe className="h-3.5 w-3.5 text-[#9E2A2B]" />
            <span>{t("switchLangLabel")}</span>
          </button>

          {/* زر تبديل الوضع الليلي / النهاري */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? t("switchToLight") : t("switchToDark")}
            aria-label={isDark ? t("switchToLight") : t("switchToDark")}
            className="border border-[#14261E]/25 bg-white p-2 text-[#14261E] transition-colors hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* زر السلة */}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative inline-flex items-center gap-1.5 border border-[#14261E]/25 bg-white px-3 py-2 text-xs font-semibold hover:border-[#14261E]"
          >
            <ShoppingBag className="h-4 w-4 text-[#9E2A2B]" />
            <span className="hidden sm:inline">{t("cart")}</span>
            {itemCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#9E2A2B] text-[11px] text-white">
                {itemCount}
              </span>
            )}
          </button>

          {user ? (
            <>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentView(currentView === "admin" ? "store" : "admin")
                  }
                  className="inline-flex items-center gap-1.5 bg-[#9E2A2B] px-3 py-2 text-xs font-semibold text-[#FBF9F5]"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>
                    {currentView === "admin" ? t("store") : t("admin")}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setCurrentView(
                    currentView === "dashboard" ? "store" : "dashboard",
                  )
                }
                className="inline-flex items-center gap-1.5 border border-[#14261E] bg-[#14261E] px-3.5 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#9E2A2B]"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>{profile?.full_name?.split(" ")[0] || t("account")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  signOut();
                  setCurrentView("store");
                }}
                title={t("signOut")}
                className="border border-[#14261E]/25 p-2 text-[#14261E] hover:bg-[#14261E] hover:text-[#FBF9F5]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="inline-flex items-center gap-1.5 bg-[#14261E] px-4 py-2 text-xs font-semibold text-[#FBF9F5] hover:bg-[#9E2A2B]"
            >
              <User className="h-4 w-4" />
              <span>{t("signIn")}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

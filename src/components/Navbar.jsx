import {
  ShoppingBag,
  User,
  LogOut,
  LayoutDashboard,
  Shield,
  Sun,
  Moon,
  Globe,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import BrandLogo from "./BrandLogo.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function Navbar({ currentView, setCurrentView, onOpenAuth }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("lab");
  const { user, profile, isAdmin, signOut } = useAuth();
  const { itemCount, setIsOpen } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const { toggleLanguage, t } = useLanguage();
  const { showToast, confirmAction } = useToast();

  const handleSignOut = async () => {
    setMobileOpen(false);
    if (
      !(await confirmAction(t("confirmSignOut"), {
        confirmLabel: t("signOut"),
      }))
    ) {
      return;
    }
    try {
      await signOut();
      setCurrentView("store");
    } catch (error) {
      showToast(error.message || t("signOutError"), "error");
    }
  };

  useEffect(() => {
    if (currentView !== "store") {
      return;
    }
    const sections = ["lab", "archive", "commission"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (!visibleEntries.length) return;
        const navbarOffset = 120;
        const nearest = visibleEntries
          .map((entry) => ({
            id: entry.target.id,
            distance: Math.abs(entry.boundingClientRect.top - navbarOffset),
          }))
          .sort((a, b) => a.distance - b.distance)[0];
        if (nearest) setActiveSection(nearest.id);
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.15, 0.35] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [currentView]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="navbar-premium sticky top-0 z-40 border-b border-[#14261E]/10">
      <div className="mx-auto flex h-[64px] max-w-7xl items-center justify-between gap-2 px-3 sm:h-[68px] sm:px-5 lg:px-6">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            setCurrentView("store");
          }}
          className="group flex min-w-0 items-center gap-2.5 text-start sm:gap-3"
        >
          <BrandLogo size="md" className="group-hover:border-[#C59B27]" />
          <div className="hidden sm:block">
            <span className="font-amiri block truncate text-lg font-bold leading-none text-[#14261E] sm:text-xl">
              {t("brandName")}
            </span>
            <span className="mt-1 hidden text-xs text-[#14261E]/65 sm:block">
              {t("brandSubtitle")} • {t("city")}
            </span>
          </div>
        </button>

        {currentView === "store" && (
          <nav
            aria-label="Primary navigation"
            className="nav-links-shell hidden items-center gap-1 rounded-full border border-[#14261E]/10 bg-white/75 p-1 text-[12px] font-semibold lg:flex"
          >
            <a
              href="#lab"
              onClick={() => setActiveSection("lab")}
              aria-current={activeSection === "lab" ? "page" : undefined}
              className={`nav-link min-h-9 px-3.5 ${activeSection === "lab" ? "nav-link-active" : ""}`}
            >
              {t("navLab")}
            </a>
            <a
              href="#archive"
              onClick={() => setActiveSection("archive")}
              aria-current={activeSection === "archive" ? "page" : undefined}
              className={`nav-link min-h-9 px-3.5 ${activeSection === "archive" ? "nav-link-active" : ""}`}
            >
              {t("navArchive")}
            </a>
            <a
              href="#commission"
              onClick={() => setActiveSection("commission")}
              aria-current={activeSection === "commission" ? "page" : undefined}
              className={`nav-link min-h-9 px-3.5 ${activeSection === "commission" ? "nav-link-active" : ""}`}
            >
              {t("navCommission")}
            </a>
          </nav>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            title={t("switchLangTitle")}
            aria-label={t("switchLangTitle")}
            className="icon-button navbar-icon h-10 min-w-10 gap-2 px-2.5 sm:w-auto"
          >
            <Globe className="h-4 w-4 shrink-0 text-[#9E2A2B]" />
            <span className="text-[11px] font-bold">
              {t("switchLangLabel")}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? t("switchToLight") : t("switchToDark")}
            aria-label={isDark ? t("switchToLight") : t("switchToDark")}
            className="icon-button navbar-icon h-10 w-10 text-[#14261E]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="icon-button navbar-icon relative h-10 w-10 gap-2 px-0 text-xs font-semibold sm:w-auto sm:px-3"
          >
            <ShoppingBag className="h-4 w-4 text-[#9E2A2B]" />
            <span className="hidden sm:inline">{t("cart")}</span>
            {itemCount > 0 && (
              <span className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#9E2A2B] px-1 text-[10px] text-white shadow-md">
                {itemCount}
              </span>
            )}
          </button>

          {user ? (
            <>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setCurrentView(currentView === "admin" ? "store" : "admin");
                  }}
                  className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-[9px] border border-[#7F2021] bg-[#9E2A2B] px-0 text-[#FFFFFF] shadow-[0_5px_14px_rgba(158,42,43,.22)] transition-all hover:-translate-y-0.5 hover:bg-[#7F2021] xl:w-auto xl:px-3"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">
                    {currentView === "admin" ? t("store") : t("admin")}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setCurrentView(
                    currentView === "dashboard" ? "store" : "dashboard",
                  );
                }}
                className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-[9px] border border-[#14261E] bg-[#14261E] px-0 text-[#FFFFFF] shadow-[0_5px_14px_rgba(20,38,30,.18)] transition-all hover:-translate-y-0.5 hover:bg-[#263F35] xl:w-auto xl:px-3"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">
                  {profile?.full_name?.split(" ")[0] || t("account")}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                title={t("signOut")}
                className="icon-button navbar-icon hidden h-10 w-10 text-[#14261E] xl:inline-flex"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="icon-button navbar-icon navbar-login-btn h-10 w-10 gap-2 px-0 sm:w-auto sm:px-4"
            >
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">{t("signIn")}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="icon-button navbar-icon lg:hidden"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && currentView === "store" && (
        <nav className="navbar-mobile-menu border-t border-[#14261E]/10 px-3 py-3 lg:hidden">
          <div className="mx-auto grid max-w-7xl grid-cols-3 gap-2">
            {[
              ["lab", t("navLab")],
              ["archive", t("navArchive")],
              ["commission", t("navCommission")],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={() => {
                  setActiveSection(id);
                  setMobileOpen(false);
                }}
                className={`min-h-12 border px-2 py-3 text-center text-xs font-semibold ${
                  activeSection === id
                    ? "border-[#9E2A2B] bg-[#9E2A2B] text-[#FBF9F5]"
                    : "border-[#14261E]/15 bg-white text-[#14261E]"
                }`}
              >
                {label}
              </a>
            ))}
          </div>

          {user && (
            <div
              className={`mx-auto mt-2 grid max-w-7xl gap-2 ${isAdmin ? "grid-cols-3" : "grid-cols-2"}`}
            >
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setCurrentView("dashboard");
                }}
                className="min-h-11 border border-[#14261E] bg-[#14261E] px-3 text-xs font-semibold text-[#FBF9F5]"
              >
                {t("account")}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setCurrentView("admin");
                  }}
                  className="min-h-11 border border-[#9E2A2B] bg-[#9E2A2B] px-3 text-xs font-semibold text-white"
                >
                  {t("admin")}
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-11 border border-[#14261E]/20 bg-white px-3 text-xs font-semibold text-[#14261E]"
              >
                {t("signOut")}
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

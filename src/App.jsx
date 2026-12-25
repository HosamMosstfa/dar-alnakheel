import { lazy, Suspense, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import { generateId } from "./utils/idGenerator.js";
import Navbar from "./components/Navbar.jsx";
import HeroSection from "./components/HeroSection.jsx";
import SpecimenLab from "./components/SpecimenLab.jsx";
import ArchiveSection from "./components/ArchiveSection.jsx";
import CommissionForm from "./components/CommissionForm.jsx";
import ArtworkModal from "./components/ArtworkModal.jsx";
import CartDrawer from "./components/CartDrawer.jsx";
import AuthModal from "./components/AuthModal.jsx";
const CustomerDashboard = lazy(() => import("./components/CustomerDashboard.jsx"));
const AdminDashboard = lazy(() => import("./components/AdminDashboard.jsx"));
import Footer from "./components/Footer.jsx";
import RevealOnScroll from "./components/RevealOnScroll.jsx";
import ScrollProgress from "./components/ScrollProgress.jsx";
import { isDemoMode, isSupabaseConfigured } from "./lib/supabase.mjs";

function StoreShell() {
  const { user, profile, isAdmin, loading } = useAuth();
  const [currentView, setCurrentView] = useState("store");
  const [selectedArtwork, setSelectedArtwork] = useState(null);
  const [authModalMode, setAuthModalMode] = useState(null);
  const [commissionPrefill, setCommissionPrefill] = useState(null);
  const [loadedSpecimen, setLoadedSpecimen] = useState(null);

  useEffect(() => {
    const id = window.location.hash.replace("#", "");
    if (["lab", "archive", "commission"].includes(id)) {
      const timer = setTimeout(() => {
        document.getElementById(id)?.scrollIntoView();
      }, 120);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, []);

  const effectiveView =
    currentView === "admin" && !isAdmin
      ? "store"
      : currentView === "dashboard" && !user
        ? "store"
        : currentView;

  const handleSendToCommission = (data) => {
    setCommissionPrefill({ ...data, _key: generateId("comm-pre") });
    setCurrentView("store");
    setTimeout(() => {
      document
        .getElementById("commission")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  const handleLoadSpecimenToLab = (specimen) => {
    setLoadedSpecimen({ ...specimen, _key: generateId("spec-load") });
    setCurrentView("store");
    setTimeout(() => {
      document.getElementById("lab")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  };

  return (
    <div className="premium-shell bg-[#FBF9F5] text-[#14261E] transition-colors">
      <ScrollProgress />
      {isDemoMode && !isSupabaseConfigured && (
        <div className="bg-[#9E2A2B] px-4 py-2 text-center text-xs font-semibold text-white">
          وضع العرض التجريبي: البيانات تُحفظ على هذا الجهاز فقط ولا تصل إلى الدار.
        </div>
      )}
      <Navbar
        currentView={effectiveView}
        setCurrentView={setCurrentView}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
      />

      {loading && (
        <div className="fixed inset-x-0 top-[64px] z-30 h-1 overflow-hidden bg-[#14261E]/5 sm:top-[68px]">
          <div className="h-full w-1/3 animate-pulse bg-[#9E2A2B]" />
        </div>
      )}

      {effectiveView === "store" && (
        <main>
          <RevealOnScroll className="will-change-transform"><HeroSection /></RevealOnScroll>
          <RevealOnScroll delay={80} className="will-change-transform">
            <SpecimenLab
              key={loadedSpecimen?._key || "default-lab"}
              loadedSpecimen={loadedSpecimen}
              onSendToCommission={handleSendToCommission}
              onRequireAuth={(mode) => setAuthModalMode(mode)}
            />
          </RevealOnScroll>
          <RevealOnScroll delay={120} className="will-change-transform">
            <ArchiveSection onSelectArtwork={(art) => setSelectedArtwork(art)} />
          </RevealOnScroll>
          <RevealOnScroll delay={160} className="will-change-transform">
            <CommissionForm
              key={`${commissionPrefill?._key || "default-comm"}-${profile?.id || "guest"}`}
              prefillData={commissionPrefill}
            />
          </RevealOnScroll>
        </main>
      )}

      {effectiveView === "dashboard" && user && (
        <div className="view-enter">
          <Suspense fallback={null}>
          <CustomerDashboard
            onBackToStore={() => setCurrentView("store")}
            onLoadSpecimenToLab={handleLoadSpecimenToLab}
          />
          </Suspense>
        </div>
      )}

      {effectiveView === "admin" && isAdmin && (
        <div className="view-enter">
          <Suspense fallback={null}>
            <AdminDashboard onBackToStore={() => setCurrentView("store")} />
          </Suspense>
        </div>
      )}

      <Footer />

      <ArtworkModal
        key={selectedArtwork?.id || "closed-artwork"}
        artwork={selectedArtwork}
        onClose={() => setSelectedArtwork(null)}
      />

      <CartDrawer
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onOrderSuccess={() => setCurrentView("dashboard")}
      />

      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <StoreShell />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

import { useState } from "react";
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
import CustomerDashboard from "./components/CustomerDashboard.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import Footer from "./components/Footer.jsx";

function StoreShell() {
  const { user, isAdmin } = useAuth();
  const [currentView, setCurrentView] = useState("store");
  const [selectedArtwork, setSelectedArtwork] = useState(null);
  const [authModalMode, setAuthModalMode] = useState(null);
  const [commissionPrefill, setCommissionPrefill] = useState(null);
  const [loadedSpecimen, setLoadedSpecimen] = useState(null);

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
    <div className="min-h-screen bg-[#FBF9F5] text-[#14261E] transition-colors">
      <Navbar
        currentView={effectiveView}
        setCurrentView={setCurrentView}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
      />

      {effectiveView === "store" && (
        <main>
          <HeroSection />
          <SpecimenLab
            key={loadedSpecimen?._key || "default-lab"}
            loadedSpecimen={loadedSpecimen}
            onSendToCommission={handleSendToCommission}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
          />
          <ArchiveSection onSelectArtwork={(art) => setSelectedArtwork(art)} />
          <CommissionForm
            key={commissionPrefill?._key || "default-comm"}
            prefillData={commissionPrefill}
          />
        </main>
      )}

      {effectiveView === "dashboard" && user && (
        <CustomerDashboard
          onBackToStore={() => setCurrentView("store")}
          onLoadSpecimenToLab={handleLoadSpecimenToLab}
        />
      )}

      {effectiveView === "admin" && isAdmin && (
        <AdminDashboard onBackToStore={() => setCurrentView("store")} />
      )}

      <Footer />

      <ArtworkModal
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

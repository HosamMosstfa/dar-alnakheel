/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { TRANSLATIONS } from "../data/translations.mjs";

const LanguageContext = createContext(null);
const LANG_STORAGE_KEY = "dar_alnakheel_lang_v1";

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === "en" || saved === "ar" ? saved : "ar";
    } catch {
      return "ar";
    }
  });

  const isRTL = lang === "ar";

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = isRTL ? "rtl" : "ltr";
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, [lang, isRTL]);

  const toggleLanguage = () => {
    setLang((prev) => (prev === "ar" ? "en" : "ar"));
  };

  const t = useCallback(
    (key, vars = {}) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.ar;
      let str = dict[key] ?? TRANSLATIONS.ar[key] ?? key;
      Object.entries(vars).forEach(([k, v]) => {
        str = str.replaceAll(`{${k}}`, String(v));
      });
      return str;
    },
    [lang],
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isRTL,
        setLang,
        toggleLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}

/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  AlertTriangle,
} from "lucide-react";
import { generateId } from "../utils/idGenerator.js";
import { useLanguage } from "./LanguageContext.jsx";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  const confirmationRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const { t, isRTL } = useLanguage();

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "success") => {
      const id = generateId("toast");
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismissToast(id), 3600);
    },
    [dismissToast],
  );

  const confirmAction = useCallback((message, options = {}) => {
    if (confirmationRef.current) {
      confirmationRef.current.resolve(false);
    }
    return new Promise((resolve) => {
      const request = { message, options, resolve };
      confirmationRef.current = request;
      setConfirmation(request);
    });
  }, []);

  const resolveConfirmation = useCallback((confirmed) => {
    const request = confirmationRef.current;
    confirmationRef.current = null;
    setConfirmation(null);
    request?.resolve(confirmed);
  }, []);

  useEffect(() => {
    if (!confirmation) return undefined;
    cancelButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") resolveConfirmation(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmation, resolveConfirmation]);

  const value = useMemo(
    () => ({ showToast, confirmAction }),
    [showToast, confirmAction],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        dir={isRTL ? "rtl" : "ltr"}
        className="fixed bottom-4 start-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2.5 print:hidden sm:bottom-5 sm:start-5"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className={`app-toast app-toast-${toast.type} animate-modal-pop flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              {toast.type === "error" ? (
                <AlertCircle className="app-toast-icon mt-0.5 h-4 w-4 shrink-0" />
              ) : toast.type === "info" ? (
                <Info className="app-toast-icon mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="app-toast-icon mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span className="min-w-0 break-words">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={isRTL ? "إغلاق الإشعار" : "Dismiss notification"}
              className="app-toast-dismiss flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      {confirmation && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#07100C]/65 p-4 backdrop-blur-md print:hidden"
          onClick={() => resolveConfirmation(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
            dir={isRTL ? "rtl" : "ltr"}
            className="confirmation-dialog animate-modal-pop w-full max-w-[420px] overflow-hidden rounded-xl border shadow-[0_24px_72px_rgba(0,0,0,.24)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start gap-3.5 p-5 sm:p-6">
              <span className="confirmation-dialog-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-full border">
                <AlertTriangle className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 pt-0.5">
                <h2
                  id="confirm-dialog-title"
                  className="confirmation-dialog-title font-amiri text-lg font-bold"
                >
                  {confirmation.options.title || t("confirmTitle")}
                </h2>
                <p
                  id="confirm-dialog-message"
                  className="confirmation-dialog-message mt-1.5 text-sm leading-6"
                >
                  {confirmation.message}
                </p>
              </div>
            </div>
            <div
              className="confirmation-dialog-footer flex flex-col gap-2 border-t p-4 sm:flex-row sm:justify-end"
              dir="ltr"
            >
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={() => resolveConfirmation(false)}
                className="confirmation-dialog-cancel min-h-10 rounded-md border px-4 py-2.5 text-xs font-semibold transition-colors"
              >
                {confirmation.options.cancelLabel || t("cancel")}
              </button>
              <button
                type="button"
                onClick={() => resolveConfirmation(true)}
                className={`confirmation-dialog-primary min-h-10 rounded-md px-4 py-2.5 text-xs font-bold text-white transition-colors ${
                  confirmation.options.variant === "danger"
                    ? "confirmation-dialog-primary-danger"
                    : ""
                }`}
              >
                {confirmation.options.confirmLabel || t("confirmActionLabel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}

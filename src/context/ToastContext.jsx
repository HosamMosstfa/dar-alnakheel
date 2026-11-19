/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { generateId } from "../utils/idGenerator.js";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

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

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-5 start-5 z-50 flex max-w-sm flex-col gap-2.5 print:hidden">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="animate-modal-pop flex items-center justify-between gap-3 border border-[#14261E] bg-[#14261E] px-4 py-3 text-xs font-medium text-[#FBF9F5] shadow-[4px_4px_0px_0px_#9E2A2B]"
          >
            <div className="flex items-center gap-2">
              {toast.type === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              ) : toast.type === "info" ? (
                <Info className="h-4 w-4 shrink-0 text-amber-300" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}

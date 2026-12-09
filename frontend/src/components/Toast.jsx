import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), []);
  const push = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(t => [...t.slice(-3), { id, message, type }]);
    setTimeout(() => dismiss(id), 4000);
  }, [dismiss]);
  return <ToastCtx.Provider value={push}>
    {children}
    <div className="toast-stack" aria-live="polite">
      {toasts.map(t => { const Icon = ICONS[t.type]; return <div key={t.id} className={`toast ${t.type}`}>
        <Icon size={18}/><span>{t.message}</span><button onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={14}/></button>
      </div>; })}
    </div>
  </ToastCtx.Provider>;
}

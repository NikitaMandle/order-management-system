import { useEffect } from "react";
import { X } from "lucide-react";

// side="drawer" slides in from the right, side="modal" is centred.
export default function Overlay({ title, side = "drawer", onClose, children }) {
  useEffect(() => {
    const onKey = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <div className="overlay-backdrop" onClick={onClose}>
    <div className={`overlay ${side}`} role="dialog" aria-label={title} onClick={e => e.stopPropagation()}>
      <div className="overlay-head"><b>{title}</b><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18}/></button></div>
      {children}
    </div>
  </div>;
}

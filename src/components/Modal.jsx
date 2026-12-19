import { useEffect,useRef } from "react";
import { X } from "lucide-react";

export default function Modal({ title, onClose, children, wide }) {
  const dialog=useRef(null),close=useRef(onClose);close.current=onClose;
  useEffect(()=>{
    const prior=document.activeElement,el=dialog.current;
    const focusable=()=>[...el.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(n=>n.getClientRects().length);
    if(!el.contains(document.activeElement))(focusable()[0]||el).focus();
    const key=e=>{if(e.key==="Escape"){e.preventDefault();close.current();}if(e.key==="Tab"){const f=focusable();if(!f.length){e.preventDefault();el.focus();return;}if(e.shiftKey&&(document.activeElement===f[0]||!el.contains(document.activeElement))){e.preventDefault();f.at(-1).focus();}else if(!e.shiftKey&&(document.activeElement===f.at(-1)||!el.contains(document.activeElement))){e.preventDefault();f[0].focus();}}};
    window.addEventListener("keydown",key);
    return()=>{window.removeEventListener("keydown",key);if(prior?.isConnected)prior.focus();};
  },[]);
  return (
    <div className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`mt-10 w-full ${wide ? "max-w-xl" : "max-w-md"} rounded-2xl border border-line bg-panel p-5 shadow-2xl pop`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">{title}</h2>
          <button className="rounded-lg p-1 text-dim hover:bg-panel2" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

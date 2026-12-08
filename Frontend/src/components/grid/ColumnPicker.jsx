import React, { useEffect, useRef, useState } from "react";
import Ico from "../../ui/Ico.jsx";

/** Choix des colonnes visibles (cols : [{ key, label, locked }]). */
export default function ColumnPicker({ cols, hidden, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const k = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", h); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, [open]);
  const toggle = (key) => onChange(hidden.includes(key) ? hidden.filter((x) => x !== key) : [...hidden, key]);
  return (
    <div className="g-pop" ref={ref}>
      <button type="button" className="btn btn--ghost btn--sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}><Ico n="columns" /> Colonnes</button>
      {open && (
        <div className="g-pop__menu" role="menu">
          <div className="g-pop__title">Colonnes affichées</div>
          {cols.filter((c) => !c.locked).map((c) => (
            <label key={c.key} className="g-pop__item">
              <input type="checkbox" checked={!hidden.includes(c.key)} onChange={() => toggle(c.key)} />
              <span>{c.label}</span>
            </label>
          ))}
          {hidden.length > 0 && <button type="button" className="g-pop__reset" onClick={() => onChange([])}>Tout afficher</button>}
        </div>
      )}
    </div>
  );
}

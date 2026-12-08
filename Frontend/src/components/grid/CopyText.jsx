import React, { useState } from "react";
import Ico from "../../ui/Ico.jsx";

/** Code technique (dossier, id) : icône de copie au survol, coche verte « Copié » au clic. */
export default function CopyText({ value, max = 170 }) {
  const [done, setDone] = useState(false);
  if (!value) return <span className="g-muted">—</span>;
  const copy = async (e) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(String(value)); } catch {
      const t = document.createElement("textarea"); t.value = String(value); document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      t.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1400);
  };
  return (
    <span className="g-copy" style={{ maxWidth: max }} title={String(value)}>
      <span className="g-copy__txt mono">{value}</span>
      <button type="button" className={done ? "g-copy__btn is-done" : "g-copy__btn"} onClick={copy} aria-label={done ? "Copié" : `Copier ${value}`}>
        <Ico n={done ? "check" : "copy"} />
        {done && <span className="g-copy__tip" role="status">Copié</span>}
      </button>
    </span>
  );
}

import React from "react";
import Ico from "../../ui/Ico.jsx";

/** Filtres actifs sous forme de pastilles supprimables + « Réinitialiser ». */
export default function FilterChips({ chips = [], onReset }) {
  if (!chips.length) return null;
  return (
    <div className="g-chips" role="list" aria-label="Filtres actifs">
      {chips.map((c) => (
        <span key={c.key} className="g-chip" role="listitem">
          <span className="g-chip__k">{c.label}</span>
          <span className="g-chip__v">{c.value}</span>
          <button type="button" className="g-chip__x" onClick={c.onRemove} aria-label={`Retirer le filtre ${c.label} : ${c.value}`}><Ico n="x" /></button>
        </span>
      ))}
      <button type="button" className="g-chips__reset" onClick={onReset}>Réinitialiser</button>
    </div>
  );
}

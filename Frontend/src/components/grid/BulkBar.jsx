import React from "react";
import Ico from "../../ui/Ico.jsx";

/** Barre flottante d'actions groupées (apparaît dès qu'une ligne est cochée). */
export default function BulkBar({ count, onClear, actions = [] }) {
  if (!count) return null;
  return (
    <div className="g-bulk" role="toolbar" aria-label="Actions sur la sélection">
      <span className="g-bulk__count">{count} sélectionnée{count > 1 ? "s" : ""}</span>
      <span className="g-bulk__sep" />
      {actions.map((a) => (
        <button key={a.key} type="button" className={a.danger ? "g-bulk__btn is-danger" : "g-bulk__btn"} onClick={a.onClick} disabled={a.disabled}>
          {a.icon ? <Ico n={a.icon} /> : null}{a.label}
        </button>
      ))}
      <button type="button" className="g-bulk__close" onClick={onClear} aria-label="Désélectionner"><Ico n="x" /></button>
    </div>
  );
}

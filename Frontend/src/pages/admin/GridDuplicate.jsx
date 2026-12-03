import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import axios from "../../api";
import Ico from "../../ui/Ico.jsx";
import Select from "../../ui/Select.jsx";
import { gridContracts } from "../../utils/gridScope.js";

/**
 * Duplication de grilles d'un contrat vers un autre avec un préfixe (besoins V3 :
 * « dupliquer les grilles Bytel en ajoutant "Tisseo – " »).
 */
export default function GridDuplicate({ grids, contracts, onDone }) {
  const [open, setOpen] = useState(false);
  const names = useMemo(() => (contracts || []).filter((c) => c.active !== false).map((c) => c.name), [contracts]);
  const [source, setSource] = useState("Bytel");
  const [target, setTarget] = useState("Tisseo");
  const [prefix, setPrefix] = useState("Tisseo – ");
  const [keepCells, setKeepCells] = useState(true);
  const [picked, setPicked] = useState(null); // null = toutes les grilles du contrat source
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");

  const candidates = useMemo(() => (grids || []).filter((g) => !g.isDeleted && gridContracts(g).some((c) => String(c).toLowerCase() === String(source).toLowerCase())), [grids, source]);
  const selected = picked || candidates.map((g) => String(g._id));
  const toggle = (id) => setPicked((cur) => { const base = cur || candidates.map((g) => String(g._id)); return base.includes(id) ? base.filter((x) => x !== id) : [...base, id]; });

  async function run() {
    setErr(""); setBusy(true);
    try {
      const { data } = await axios.post("/admin/grids/duplicate", { gridIds: selected, targetContract: target, prefix, keepCells }, { toast: false });
      setResult(data);
      onDone?.();
    } catch (e) {
      setErr(e?.response?.data?.message || "Duplication impossible.");
    } finally { setBusy(false); }
  }
  const close = () => { if (!busy) { setOpen(false); setResult(null); setPicked(null); setErr(""); } };

  return (
    <>
      <button className="btn btn--ghost btn--sm" type="button" onClick={() => setOpen(true)}><Ico n="copy" /> Dupliquer des grilles</button>
      {open && createPortal(
        <div className="modal-overlay" onClick={close}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Dupliquer des grilles" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 760 }}>
            <div style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: 4 }}>Dupliquer des grilles vers un autre contrat</div>
            <div className="cell-sub" style={{ marginBottom: 14 }}>Les copies reçoivent le préfixe choisi et sont rattachées au contrat cible. Les grilles d'origine ne sont pas modifiées.</div>
            {result ? (
              <div style={{ display: "grid", gap: 10 }}>
                <div className="badge badge--success" style={{ justifySelf: "start" }}>{result.created.length} grille(s) créée(s)</div>
                {result.skipped.length > 0 && <div className="cell-sub">Déjà existantes, ignorées : {result.skipped.join(", ")}</div>}
                <div style={{ display: "flex", justifyContent: "flex-end" }}><button className="btn" type="button" onClick={close}>Fermer</button></div>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                  <label className="label">Contrat source
                    <Select className="input" value={source} onChange={(e) => { setSource(e.target.value); setPicked(null); }}>
                      {names.map((n) => <option key={n} value={n}>{n}</option>)}
                    </Select>
                  </label>
                  <label className="label">Contrat cible
                    <Select className="input" value={target} onChange={(e) => { setTarget(e.target.value); setPrefix(`${e.target.value} – `); }}>
                      {names.map((n) => <option key={n} value={n}>{n}</option>)}
                    </Select>
                  </label>
                  <label className="label">Préfixe du nom<input className="input" value={prefix} onChange={(e) => setPrefix(e.target.value)} /></label>
                </div>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.86rem" }}>
                  <input type="checkbox" checked={keepCells} onChange={(e) => setKeepCells(e.target.checked)} /> Conserver les cellules affectées
                </label>
                <div style={{ maxHeight: 280, overflow: "auto", border: "1px solid var(--border)", borderRadius: 12 }}>
                  <table className="data-table">
                    <thead><tr><th style={{ width: 36 }}></th><th>Grille ({selected.length} / {candidates.length})</th><th>Copie</th></tr></thead>
                    <tbody>
                      {candidates.map((g) => (
                        <tr key={g._id}>
                          <td><input type="checkbox" checked={selected.includes(String(g._id))} onChange={() => toggle(String(g._id))} aria-label={`Dupliquer ${g.name}`} /></td>
                          <td>{g.name}</td>
                          <td className="cell-sub">{prefix}{g.name}</td>
                        </tr>
                      ))}
                      {candidates.length === 0 && <tr><td colSpan={3} className="empty-state"><div className="empty-state__text">Aucune grille rattachée au contrat {source}.</div></td></tr>}
                    </tbody>
                  </table>
                </div>
                {err && <div role="alert" style={{ color: "var(--danger)", fontWeight: 600 }}>{err}</div>}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  <button className="btn btn--ghost" type="button" onClick={close} disabled={busy}>Annuler</button>
                  <button className="btn" type="button" onClick={run} disabled={busy || !selected.length || source === target}>{busy ? "Duplication…" : `Dupliquer ${selected.length} grille(s)`}</button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

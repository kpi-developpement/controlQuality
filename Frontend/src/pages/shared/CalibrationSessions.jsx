import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import api from "../../api";
import Ico from "../../ui/Ico.jsx";
import Select from "../../ui/Select.jsx";
import MultiSelect from "../../components/MultiSelect.jsx";
import { DIRECTIONS, directionLabel, scorePercent, fmtDate, ROLE_LABELS, navigate } from "../../utils/evalMeta.js";
import { toast } from "../../toast/toastBus.js";

/**
 * Séances de calibrage en ligne (besoins V3).
 *  - Admin : crée la séance (dossier + agent + grille + participants), suit l'avancement, publie.
 *  - Référents, CQ, formateurs, superviseurs : calibrent dans le délai (24 h) ; avant publication,
 *    chacun ne voit que son propre calibrage.
 * Les pilotes ne voient jamais ces calibrages.
 */
const PARTICIPANT_ROLES = ["referent", "cq", "formateur", "superviseur"];

function timeLeft(deadline) {
  const ms = new Date(deadline).getTime() - Date.now();
  if (!Number.isFinite(ms)) return "—";
  if (ms <= 0) return "Délai dépassé";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h >= 1 ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}

function Modal({ title, onClose, children, wide }) {
  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} style={wide ? { maxWidth: 920 } : undefined}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div style={{ fontWeight: 800, fontSize: "1.05rem" }}>{title}</div>
          <button className="iconbtn" type="button" onClick={onClose} aria-label="Fermer"><Ico n="x" /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

function CreateSession({ onClose, onCreated }) {
  const [pilots, setPilots] = useState([]);
  const [grids, setGrids] = useState([]);
  const [people, setPeople] = useState([]);
  const [f, setF] = useState({ eps: "", pilotId: "", gridId: "", callDate: "", callTime: "", callDirection: "", participantIds: [], hours: 24, instructions: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.get("/admin/users").then((r) => setPilots((Array.isArray(r.data) ? r.data : []).filter((u) => u.role === "pilote" && u.active !== false))).catch(() => {});
    api.get("/grids/my").then((r) => setGrids(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    api.get("/calibration-sessions/participants-options").then((r) => setPeople(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const pilotOpts = useMemo(() => pilots.map((p) => ({ value: String(p._id), label: `${p.name}${p.cell ? ` — ${p.cell}` : ""}` })), [pilots]);
  const peopleOpts = useMemo(() => people.map((p) => ({ value: String(p._id), label: `${p.name} — ${ROLE_LABELS[p.role] || p.role}` })), [people]);

  async function submit(e) {
    e.preventDefault(); setErr("");
    if (!f.eps.trim()) return setErr("Renseignez le dossier évalué.");
    if (!f.pilotId) return setErr("Choisissez l'agent du dossier.");
    if (!f.gridId) return setErr("Choisissez la grille.");
    if (f.participantIds.length < 2) return setErr("Sélectionnez au moins deux participants.");
    setBusy(true);
    try {
      await api.post("/calibration-sessions", { ...f, eps: f.eps.trim(), callDate: f.callDate || null }, { toast: false });
      toast.success("Séance de calibrage créée : les participants sont notifiés.");
      onCreated();
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Création impossible. Réessayez.");
    } finally { setBusy(false); }
  }

  return (
    <Modal title="Nouvelle séance de calibrage" onClose={() => !busy && onClose()} wide>
      <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <label className="label">Dossier évalué *<input className="input" value={f.eps} onChange={(e) => set("eps")(e.target.value)} placeholder="N° de dossier (ex. EPS-123…)" /></label>
          <div className="label">Agent *<MultiSelect isMulti={false} options={pilotOpts} value={f.pilotId ? [f.pilotId] : []} onChange={(v) => set("pilotId")(v[0] || "")} placeholder="Rechercher un agent…" /></div>
          <label className="label">Grille *
            <Select className="input" value={f.gridId} onChange={(e) => set("gridId")(e.target.value)}>
              <option value="">Choisir une grille…</option>
              {grids.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
            </Select>
          </label>
          <label className="label">Date de l'appel<input className="input" type="date" value={f.callDate} onChange={(e) => set("callDate")(e.target.value)} /></label>
          <label className="label">Heure de l'appel<input className="input" type="time" value={f.callTime} onChange={(e) => set("callTime")(e.target.value)} /></label>
          <label className="label">Sens d'appel
            <Select className="input" value={f.callDirection} onChange={(e) => set("callDirection")(e.target.value)}>
              {DIRECTIONS.map((d) => <option key={d.value} value={d.value}>{d.value ? d.label : "Non précisé"}</option>)}
            </Select>
          </label>
        </div>
        <div className="label">Participants * (référents techniques, CQ, formateurs, superviseurs)
          <MultiSelect options={peopleOpts} value={f.participantIds} onChange={set("participantIds")} placeholder="Choisir les évaluateurs…" />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 12 }}>
          <label className="label">Délai (heures)<input className="input" type="number" min={1} max={168} value={f.hours} onChange={(e) => set("hours")(e.target.value)} /></label>
          <label className="label">Consignes (facultatif)<input className="input" value={f.instructions} onChange={(e) => set("instructions")(e.target.value)} placeholder="Points d'attention pour les participants…" /></label>
        </div>
        {err && <div role="alert" style={{ color: "var(--danger)", fontWeight: 600, fontSize: "0.86rem" }}>{err}</div>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={busy}>Annuler</button>
          <button className="btn" type="submit" disabled={busy}>{busy ? "Création…" : "Lancer la séance"}</button>
        </div>
      </form>
    </Modal>
  );
}

function SessionDetail({ id, isAdmin, onClose }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.get(`/calibration-sessions/${id}`).then((r) => setD(r.data)).catch((e) => setErr(e?.response?.data?.message || "Chargement impossible."));
  }, [id]);
  const scores = useMemo(() => d?.scores || [], [d]);
  const matrix = useMemo(() => {
    const labels = [];
    for (const s of scores) for (const it of s.items || []) if (it.label && !labels.includes(it.label)) labels.push(it.label);
    return labels.map((label) => {
      const cells = scores.map((s) => (s.items || []).find((it) => it.label === label)?.status || "—");
      return { label, cells, divergent: new Set(cells.filter((c) => c !== "—" && c !== "NA")).size > 1 };
    });
  }, [scores]);
  const pcts = scores.map((s) => Number(scorePercent(s)) || 0);
  const gap = pcts.length > 1 ? Math.max(...pcts) - Math.min(...pcts) : null;
  return (
    <Modal title={`Séance — dossier ${d?.eps || ""}`} onClose={onClose} wide>
      {err && <div role="alert" style={{ color: "var(--danger)" }}>{err}</div>}
      {!d && !err && <div className="skeleton" style={{ height: 120 }} />}
      {d && (
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            <span><b>Agent</b> {d.pilot?.name || "—"}</span><span><b>Grille</b> {d.grid?.name || "—"}</span>
            <span><b>Appel</b> {fmtDate(d.callDate) || "—"} {d.callTime || ""}</span><span><b>Sens</b> {directionLabel(d.callDirection) || "—"}</span>
            <span><b>Avancement</b> {d.done} / {d.total}</span>{gap !== null && <span><b>Écart</b> {gap.toFixed(1)} pts</span>}
          </div>
          {d.instructions && <div className="card" style={{ padding: 10, background: "var(--primary-bg)" }}>{d.instructions}</div>}
          {d.hidden > 0 && <div className="badge badge--warning">{d.hidden} calibrage(s) masqué(s) jusqu'à la publication par l'admin</div>}
          {isAdmin && d.participants && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {d.participants.map((p) => <span key={p._id} className={`badge ${p.done ? "badge--success" : "badge--muted"}`}>{p.name} · {ROLE_LABELS[p.role] || p.role}</span>)}
            </div>
          )}
          {scores.length === 0 ? <div className="empty-state"><div className="empty-state__text">Aucun calibrage visible pour le moment.</div></div> : (
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead><tr><th>Critère</th>{scores.map((s) => <th key={s._id}>{s.evaluator?.name || "—"}<div className="cell-sub">{(Number(scorePercent(s)) || 0).toFixed(1)} %</div></th>)}</tr></thead>
                <tbody>
                  {matrix.map((r) => (
                    <tr key={r.label} style={r.divergent ? { background: "var(--warning-bg)" } : undefined}>
                      <td style={{ fontWeight: 600 }}>{r.label}</td>
                      {r.cells.map((c, i) => <td key={i}><span className={`badge ${c === "C" || c === "PC" ? "badge--success" : c === "NA" || c === "—" ? "badge--muted" : "badge--danger"}`}>{c}</span></td>)}
                    </tr>
                  ))}
                  <tr><td style={{ fontWeight: 600 }}>Commentaire</td>{scores.map((s) => <td key={s._id} style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{s.comment || "—"}</td>)}</tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function CalibrationSessions({ role }) {
  const isAdmin = role === "admin";
  const enabled = isAdmin || PARTICIPANT_ROLES.includes(role);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState(null);
  const [, setNow] = useState(Date.now());

  const load = useCallback(() => {
    if (!enabled) return;
    setLoading(true);
    api.get("/calibration-sessions").then((r) => setRows(Array.isArray(r.data) ? r.data : [])).catch(() => setRows([])).finally(() => setLoading(false));
  }, [enabled]);
  useEffect(() => { load(); }, [load]);
  // Compte à rebours rafraîchi chaque minute
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);

  if (!enabled) return null;
  if (!isAdmin && !loading && rows.length === 0) return null;

  function calibrate(s) {
    try {
      sessionStorage.setItem("pending_calibration_prefill", JSON.stringify({
        calibrationSessionId: s._id, eps: s.eps, pilotId: s.pilot?._id, pilotName: s.pilot?.name, gridId: s.grid?._id, gridName: s.grid?.name,
        callDate: s.callDate, callTime: s.callTime, callDirection: s.callDirection,
      }));
    } catch { /* ignore */ }
    navigate("calibration_new");
  }
  async function publish(s) {
    if (!window.confirm(`Publier les calibrages du dossier ${s.eps} ? Ils deviendront visibles de tous les participants.`)) return;
    try { await api.post(`/calibration-sessions/${s._id}/publish`, {}, { toastSuccessMessage: "Séance publiée" }); load(); } catch { /* erreur affichée */ }
  }
  async function cancel(s) {
    if (!window.confirm(`Annuler la séance du dossier ${s.eps} ?`)) return;
    try { await api.delete(`/calibration-sessions/${s._id}`, { toastSuccessMessage: "Séance annulée" }); load(); } catch { /* erreur affichée */ }
  }

  return (
    <div className="card" style={{ padding: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--border)", flexWrap: "wrap" }}>
        <div>
          <div style={{ fontWeight: 750, fontSize: "0.95rem" }}>{isAdmin ? "Séances de calibrage en ligne" : "Mes séances de calibrage"}</div>
          <div className="cell-sub">{isAdmin ? "Soumettez un dossier à plusieurs évaluateurs : 24 h pour calibrer, résultats visibles après publication." : "Dossiers soumis par l'admin : votre calibrage reste privé jusqu'à la publication."}</div>
        </div>
        {isAdmin && <button className="btn btn--sm" type="button" onClick={() => setCreating(true)}><Ico n="plus" /> Nouvelle séance</button>}
      </div>
      <div style={{ overflowX: "auto" }}>
        <table className="data-table">
          <thead><tr><th>Dossier évalué</th><th>Agent</th><th>Grille</th><th>Échéance</th><th>Avancement</th><th>Statut</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
          <tbody>
            {rows.map((s) => {
              const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
              return (
                <tr key={s._id}>
                  <td style={{ fontFamily: "monospace", fontWeight: 700 }}>{s.eps}<span className="cell-sub">Créée le {fmtDate(s.createdAt)}</span></td>
                  <td>{s.pilot?.name || "—"}{s.pilot?.cell ? <span className="cell-sub">{s.pilot.cell}</span> : null}</td>
                  <td>{s.grid?.name || "—"}</td>
                  <td>{s.status === "open" ? <span className={s.expired ? "badge badge--danger" : "badge badge--primary"}>{timeLeft(s.deadline)}</span> : <span className="cell-sub">{fmtDate(s.deadline)}</span>}</td>
                  <td style={{ minWidth: 140 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ flex: 1, height: 6, borderRadius: 4, background: "var(--chip)", overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: "var(--v9-grad, var(--primary))", transition: "width 400ms" }} /></div>
                      <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>{s.done}/{s.total}</span>
                    </div>
                    {!isAdmin && <span className="cell-sub">{s.myScoreId ? "Votre calibrage est déposé" : s.expired ? "Non déposé (délai dépassé)" : "À réaliser"}</span>}
                  </td>
                  <td>{s.status === "published" ? <span className="badge badge--success">Publiée</span> : <span className="badge badge--warning">En cours</span>}</td>
                  <td>
                    <div className="row-actions row-actions--end">
                      {s.canSubmit && <button className="btn btn--sm" type="button" onClick={() => calibrate(s)}>Calibrer</button>}
                      {(isAdmin || s.myScoreId || s.status === "published") && <button className="btn btn--ghost btn--sm" type="button" onClick={() => setDetail(s._id)}>{isAdmin || s.status === "published" ? "Résultats" : "Mon calibrage"}</button>}
                      {isAdmin && s.status === "open" && <button className="btn btn--ghost btn--sm" type="button" onClick={() => publish(s)} disabled={!s.done}>Publier</button>}
                      {isAdmin && <button className="btn-danger btn--sm row-actions__icon" type="button" onClick={() => cancel(s)} title="Annuler la séance" aria-label={`Annuler la séance ${s.eps}`}><Ico n="x" /></button>}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="empty-state"><div className="empty-state__text">Aucune séance. Lancez-en une pour faire calibrer un dossier par plusieurs évaluateurs.</div></td></tr>}
            {loading && <tr><td colSpan={7} style={{ color: "var(--muted)" }}>Chargement…</td></tr>}
          </tbody>
        </table>
      </div>
      {creating && <CreateSession onClose={() => setCreating(false)} onCreated={() => { setCreating(false); load(); }} />}
      {detail && <SessionDetail id={detail} isAdmin={isAdmin} onClose={() => setDetail(null)} />}
    </div>
  );
}

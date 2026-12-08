import Ico from "../../ui/Ico.jsx";
import React, { useEffect, useMemo, useState } from "react";
import api from "../../api";
import PageHeader from "../../components/PageHeader.jsx";
import MultiSelect from "../../components/MultiSelect.jsx";
import ScopeFilters from "../../components/ScopeFilters.jsx";
import { initialScopeFilters, scopeParams } from "../../utils/scopeFilters.js";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import CoachingCreateModal from "../../components/CoachingCreateModal.jsx";
import EditScoreModal from "../admin/components/EditScoreModal.jsx";
import Select from "../../ui/Select.jsx";
import { exportToXlsx } from "../admin/components/exportXlsx.js";
import { fetchAllPaged } from "../../utils/fetchAllPaged.js";
import { isInCurrentEditCycle } from "../../utils/editCycle.js";
import { isContestOpen, CONTESTABLE_EVALUATORS } from "../../utils/businessDays.js";
import { localDate } from "../../utils/period.mjs";
import { toast } from "../../toast/toastBus.js";
import usePersistentState from "../../hooks/usePersistentState.js";
import {
  evalWorkbook, fmtDate, scorePercent, scoreBadgeClass, primeMonthText, ROLE_LABELS,
  coachingState, coachingLabel, coachingBadgeClass, PRODUCTION_TYPES_CSV,
} from "../../utils/evalMeta.js";

const PAGE_SIZE = 25;
const MANAGEMENT_LIKE = ["management", "superviseur", "referent", "cdp"];
const MOIS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];

/** Mois de prime proposés : 12 mois passés → mois suivant. */
function primeMonthOptions() {
  const now = new Date();
  const out = [];
  for (let i = 1; i >= -12; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    out.push({ value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: `${MOIS[d.getMonth()]} ${d.getFullYear()}` });
  }
  return out;
}
const me = () => { try { const u = JSON.parse(localStorage.getItem("user") || "{}"); return { id: String(u._id || u.id || ""), role: u.role || "" }; } catch { return { id: "", role: "" }; } };
const evaluatorIdOf = (s) => String(s?.evaluator?._id || s?.evaluator || "");

/**
 * Onglet « Évaluations » — un seul tableau (CQ et Management regroupés).
 * Filtres : Période | Contrat | Projet | Cellule | Agent | Évaluateur (par rôle) | Mois de prime | Picking prime.
 * Droits : Admin édite la notation et supprime ; CQ / Formateur modifient leurs évaluations (ou réévaluent une contestée) ;
 * Management et rôles calqués ne modifient que les évaluations faites par eux-mêmes.
 */
/**
 * Tableau des évaluations (ou des calibrages avec kind="calibration" : même vue, besoins V3).
 */
export default function EvaluationsList({ role, readOnly = false, embedded = false, kind = "evaluation" }) {
  const isCalib = kind === "calibration";
  const noun = isCalib ? "Calibrages" : "Évaluations";
  const user = useMemo(me, []);
  const isAdmin = role === "admin";
  const isCq = ["cq", "formateur"].includes(role);
  const isMgmt = MANAGEMENT_LIKE.includes(role);
  const endpoint = isCq ? "/scores/mine" : "/scores";
  // « Nouvelle évaluation » : bouton de l'onglet Évaluations (besoins V3)
  const canCreate = !readOnly && ["admin", "cq", "formateur", "management", "superviseur", "referent"].includes(role);
  const openNew = () => {
    if (isCalib) { try { sessionStorage.removeItem("pending_calibration_prefill"); } catch { /* ignore */ } }
    window.dispatchEvent(new CustomEvent("kcq:navigate", { detail: { role: user.role || role, view: isCalib ? "calibration_new" : "new", editScoreId: "" } }));
  };

  const fk = `${kind}:${role}`;
  const [filters, setFilters] = usePersistentState(`${fk}:filters`, () => initialScopeFilters({ mode: "month", anchor: localDate() }));
  const [primeSel, setPrimeSel] = usePersistentState(`${fk}:prime`, []);
  const [pickingPrime, setPickingPrime] = usePersistentState(`${fk}:picking`, "");
  const [contestedOnly, setContestedOnly] = usePersistentState(`${fk}:contested`, false);
  const [closureQ, setClosureQ] = usePersistentState(`${fk}:closure`, "");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const [pilots, setPilots] = useState([]);

  const [viewing, setViewing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [contest, setContest] = useState(null);
  const [contestComment, setContestComment] = useState("");
  const [contestErr, setContestErr] = useState("");
  const [coachingFor, setCoachingFor] = useState(null);

  useEffect(() => {
    api.get("/coaching/filter-options").then((r) => setPilots(r.data?.pilots || [])).catch(() => {});
  }, []);

  const params = useMemo(() => ({
    ...scopeParams(filters),
    evaluationType: isCalib ? "calibration" : PRODUCTION_TYPES_CSV,
    primeMonth: primeSel.length ? primeSel.join(",") : undefined,
    pickingPrime: pickingPrime || undefined,
    contested: contestedOnly ? "yes" : undefined,
    closureCode: closureQ.trim() || undefined,
  }), [filters, primeSel, pickingPrime, contestedOnly, closureQ, isCalib]);

  useEffect(() => { setPage(1); }, [params]);

  useEffect(() => {
    let m = true;
    setLoading(true); setErr("");
    const t = setTimeout(() => {
      api.get(endpoint, { params: { ...params, page, limit: PAGE_SIZE } })
        .then((r) => { if (m) { setItems(r.data?.items || []); setTotal(r.data?.total || 0); } })
        .catch((e) => { if (m) { setItems([]); setTotal(0); setErr(e?.response?.data?.message || "Chargement des évaluations impossible."); } })
        .finally(() => m && setLoading(false));
    }, 200);
    return () => { m = false; clearTimeout(t); };
  }, [endpoint, params, page, tick]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  async function onExport() {
    try {
      toast.info("Export en cours…", { durationMs: 1800 });
      const all = await fetchAllPaged(async ({ page: p, limit: l }) => {
        const r = await api.get(endpoint, { params: { ...params, page: p, limit: l } });
        return { items: r.data?.items || [], total: r.data?.total || 0 };
      }, { pageSize: 200 });
      const list = all || [];
      const gridIdOf = (s) => String((s.gridId && typeof s.gridId === "object" ? s.gridId._id : s.gridId) || "");
      let names = {};
      const ids = [...new Set(list.map(gridIdOf).filter(Boolean))];
      if (ids.length) {
        try { names = (await api.get("/grids/names", { params: { ids: ids.join(",") } })).data || {}; } catch { names = {}; }
      }
      const gridNameOf = (s) => s.gridName || (s.gridId && typeof s.gridId === "object" ? s.gridId.name : "") || names[gridIdOf(s)] || "";
      const wb = evalWorkbook(list);
      const key = Object.keys(wb)[0];
      // Colonne « Grille » insérée juste après le type d'évaluation.
      wb[key] = (wb[key] || []).map((row, i) => {
        const out = {};
        let done = false;
        for (const [k, v] of Object.entries(row)) {
          out[k] = v;
          if (k === "Type d'évaluation") { out.Grille = gridNameOf(list[i]); done = true; }
        }
        if (!done) out.Grille = gridNameOf(list[i]);
        return out;
      });
      exportToXlsx(`${isCalib ? "Calibrages" : "Evaluations"}_${localDate()}.xlsx`, wb);
    } catch {
      setErr("Impossible d'exporter en Excel.");
    }
  }

  const isOwn = (s) => evaluatorIdOf(s) === user.id;
  const canModify = (s) => {
    if (readOnly || isAdmin) return false;
    if (!isInCurrentEditCycle(s.createdAt)) return false;
    if (isCq) return isOwn(s) || !!s.contested;
    return isOwn(s); // Management & rôles calqués : uniquement leurs propres évaluations
  };
  // Besoins V3 : 5 jours ouvrés après l'évaluation ; le chef de projet seul peut forcer au-delà
  const canContest = (s) => !readOnly && (isMgmt || role === "cdp") && !isOwn(s) && !s.contested && !s.validatedBySystem && !s.calibrationSession
    && CONTESTABLE_EVALUATORS.includes(s.evaluatorRole || s.evaluator?.role)
    && (role === "cdp" || isContestOpen(s.interactionDate || s.createdAt));
  const canCoach = (s) => !readOnly && role !== "supervision" && coachingState(s) === "required" && (isAdmin || isOwn(s));

  function openEdit(s) {
    window.dispatchEvent(new CustomEvent("kcq:navigate", { detail: { role, view: "new", editScoreId: String(s._id) } }));
  }

  async function saveNotation(itemsToSave) {
    if (!viewing?._id) return;
    try {
      setSaving(true);
      await api.patch(`/scores/${viewing._id}`, { items: itemsToSave });
      setViewing(null);
      setTick((x) => x + 1);
    } catch (e) {
      toast.error(e?.response?.data?.message || "Enregistrement impossible.");
    } finally { setSaving(false); }
  }

  async function confirmDelete() {
    if (!toDelete?._id) return;
    try {
      setDeleting(true);
      await api.delete(`/admin/evaluations/${toDelete._id}`);
      setToDelete(null);
      setTick((x) => x + 1);
    } catch (e) {
      toast.error(e?.response?.data?.message || "Suppression impossible.");
    } finally { setDeleting(false); }
  }

  async function submitContest() {
    try {
      setContestErr("");
      if (String(contestComment || "").trim().length < 15) { setContestErr("Le commentaire est obligatoire : décrivez précisément et objectivement le point contesté (15 caractères minimum)."); return; }
      await api.post(`/scores/${contest._id}/contest`, { contestComment: String(contestComment || "").trim() }, { toastSuccessMessage: "Contestation envoyée" });
      setContest(null); setContestComment("");
      setTick((x) => x + 1);
    } catch (e) { setContestErr(e?.response?.data?.message || "Contestation impossible."); }
  }

  const body = (
    <>
      <ScopeFilters value={filters} onChange={setFilters}>
        <div><div className="label">Mois de prime</div><MultiSelect options={primeMonthOptions()} value={primeSel} onChange={setPrimeSel} placeholder="Tous les mois" /></div>
        <div><div className="label">Picking prime</div>
          <Select className="input" value={pickingPrime} onChange={(e) => setPickingPrime(e.target.value)}>
            <option value="">Tous</option><option value="yes">Oui</option><option value="no">Non</option>
          </Select>
        </div>
        <div><div className="label">Code de clôture</div><input className="input" value={closureQ} onChange={(e) => setClosureQ(e.target.value)} placeholder="Rechercher un code…" /></div>
        <div><div className="label">Contestées</div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 38 }}>
            <input type="checkbox" checked={contestedOnly} onChange={(e) => setContestedOnly(e.target.checked)} style={{ width: 16, height: 16, accentColor: "var(--primary)" }} />
            <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>Uniquement contestées</span>
          </label>
        </div>
      </ScopeFilters>

      {err && <div className="card" role="alert" style={{ padding: 12, color: "var(--danger)", background: "var(--danger-bg)", marginBottom: 12 }}>{err}</div>}

      <div className="card" style={{ padding: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--border)", flexWrap: "wrap" }}>
          <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{noun} {loading ? "" : `(${total})`}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => setTick((x) => x + 1)} disabled={loading}>Actualiser</button>
            <button className="btn btn--ghost btn--sm" type="button" onClick={onExport} disabled={loading || !total}>Exporter Excel</button>
            {canCreate && (
              <button className="btn btn--sm" type="button" onClick={openNew}><Ico n="plus" /> {isCalib ? "Nouveau calibrage" : "Nouvelle évaluation"}</button>
            )}
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th><th>Agent</th><th>Contrat</th><th>Projet</th><th>Cellule</th><th>Évaluateur</th><th>Dossier évalué</th><th>Code de clôture</th>
                <th>Prime</th><th>Mois prime</th><th>Score</th><th>Coaching</th><th>Signature</th><th>Contestée</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => {
                const pct = Number(scorePercent(s) || 0);
                const cs = coachingState(s);
                return (
                  <tr key={String(s._id)}>
                    <td style={{ whiteSpace: "nowrap" }}>{fmtDate(s.createdAt)}</td>
                    <td style={{ fontWeight: 600 }}>{s.pilotName || s.pilot?.name || "—"}</td>
                    <td>{s.pilot?.contract || s.contractAtEvaluation || "—"}</td>
                    <td>{s.pilot?.project || s.projectAtEvaluation || "—"}</td>
                    <td><span className="badge badge--muted">{s.pilotCell || s.pilot?.cell || s.cellAtEvaluation || "—"}</span></td>
                    <td>{s.evaluatorName || s.evaluator?.name || "—"}<div style={{ color: "var(--muted)", fontSize: "0.72rem" }}>{ROLE_LABELS[s.evaluatorRole || s.evaluator?.role] || ""}</div></td>
                    <td style={{ fontFamily: "monospace", fontSize: "0.8rem", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={s.eps || ""}>{s.eps || "—"}</td>
                    <td style={{ fontSize: "0.8rem", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={s.closureCode || ""}>{s.closureCode || "—"}</td>
                    <td>{s.pickingPrime ? <span className="badge badge--primary">Oui</span> : <span style={{ color: "var(--muted)", fontSize: "0.8rem" }}>Non</span>}</td>
                    <td style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>{primeMonthText(s.primeMonth) || "—"}</td>
                    <td><span className={scoreBadgeClass(pct)}>{pct.toFixed(1)} %</span></td>
                    <td>{cs ? <span className={coachingBadgeClass(cs)}>{coachingLabel(s)}</span> : <span style={{ color: "var(--muted)", fontSize: "0.8rem" }}>—</span>}</td>
                    <td>{s.validatedBySystem ? <span className="badge badge--primary" title="Validée automatiquement après 7 jours ouvrés">Validée (système)</span> : s.pilotValidated ? <span className="badge badge--success">Signée</span> : <span className="badge badge--muted">En attente</span>}</td>
                    <td>{s.contested ? <span className="badge badge--warning">Contestée</span> : <span style={{ color: "var(--muted)", fontSize: "0.8rem" }}>Non</span>}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn--ghost btn--sm" type="button" onClick={() => setViewing(s)}>{isAdmin ? "Éditer" : "Voir"}</button>
                        {canModify(s) && <button className="btn btn--sm" type="button" onClick={() => openEdit(s)}>{isCq && s.contested ? "Réévaluer" : "Modifier"}</button>}
                        {canContest(s) && <button className="btn btn--ghost btn--sm" type="button" onClick={() => { setContest(s); setContestComment(""); setContestErr(""); }}>Contester</button>}
                        {canCoach(s) && <button className="btn btn--ghost btn--sm" type="button" onClick={() => setCoachingFor(s)}>Créer le coaching</button>}
                        {isAdmin && <button className="btn-danger btn--sm" type="button" onClick={() => setToDelete(s)}>Supprimer</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && items.length === 0 && <tr><td colSpan={15} className="empty-state"><div className="empty-state__text">{isCalib ? "Aucun calibrage pour ces filtres." : "Aucune évaluation pour ces filtres."}</div></td></tr>}
              {loading && <tr><td colSpan={15} style={{ color: "var(--muted)", padding: 16 }}>Chargement…</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pagination" style={{ padding: "12px 16px" }}>
          <button className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Précédent</button>
          <div className="pagination__info">Page {page} / {totalPages}</div>
          <button className="btn btn--ghost btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Suivant</button>
        </div>
      </div>

      {viewing && <EditScoreModal key={viewing._id} score={viewing} readOnly={!isAdmin} isSaving={saving} onClose={() => setViewing(null)} onSave={saveNotation}
        onOpen={canModify(viewing) ? () => { setViewing(null); openEdit(viewing); } : undefined} />}

      <ConfirmDialog open={!!toDelete} danger title="Supprimer l'évaluation ?" busy={deleting}
        message={<>L'évaluation de <b>{toDelete?.pilotName || toDelete?.pilot?.name || "l'agent"}</b> du {fmtDate(toDelete?.createdAt)} sera supprimée définitivement de la base de données.</>}
        confirmLabel="Supprimer définitivement" onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />

      {contest && (
        <div className="modal-overlay" onClick={() => setContest(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 800, fontSize: "1rem", marginBottom: 8 }}>Contester l'évaluation</div>
            <div style={{ color: "var(--muted)", fontSize: "0.875rem", marginBottom: 12 }}>
              Commentaire obligatoire et objectif : citez le critère et les faits. {["referent", "superviseur"].includes(contest.evaluatorRole || contest.evaluator?.role) ? "La contestation est d'abord examinée par le superviseur, puis transmise à l'évaluateur." : "Le CQ évaluateur sera notifié."}
              {role === "cdp" && !isContestOpen(contest.interactionDate || contest.createdAt) ? <b> Délai de 5 jours ouvrés dépassé : contestation forcée (chef de projet).</b> : null}
            </div>
            <textarea className="input" rows={4} value={contestComment} onChange={(e) => setContestComment(e.target.value)} placeholder="Ex. : critère « Découverte » noté NC alors que le besoin est reformulé à 02:15…" aria-label="Commentaire de contestation (obligatoire)" />
            <div className="cell-sub" style={{ textAlign: "right" }}>{String(contestComment || "").trim().length} / 15 caractères minimum</div>
            {contestErr && <div role="alert" style={{ marginTop: 10, color: "var(--danger)", fontSize: "0.85rem", fontWeight: 600 }}>{contestErr}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <button className="btn btn--ghost" type="button" onClick={() => setContest(null)}>Annuler</button>
              <button className="btn" type="button" onClick={submitContest}>Contester</button>
            </div>
          </div>
        </div>
      )}

      {coachingFor && <CoachingCreateModal score={coachingFor} pilots={pilots} onClose={() => setCoachingFor(null)}
        onCreated={() => { setCoachingFor(null); toast.success("Coaching créé."); setTick((x) => x + 1); }} />}
    </>
  );

  if (embedded) return body;
  return (
    <div className="page">
      <PageHeader title="Évaluations" subtitle={readOnly ? "Évaluations de votre périmètre (consultation)." : "Toutes les évaluations (CQ et Management) dans un seul tableau, avec filtres et export."} />
      {body}
    </div>
  );
}

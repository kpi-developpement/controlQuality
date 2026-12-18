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
import { isContestOpen, canContestRole } from "../../utils/businessDays.js";
import { localDate } from "../../utils/period.mjs";
import { toast } from "../../toast/toastBus.js";
import usePersistentState from "../../hooks/usePersistentState.js";
import StatStrip from "../../components/grid/StatStrip.jsx";
import FilterChips from "../../components/grid/FilterChips.jsx";
import ColumnPicker from "../../components/grid/ColumnPicker.jsx";
import BulkBar from "../../components/grid/BulkBar.jsx";
import SkeletonRows from "../../components/grid/SkeletonRows.jsx";
import CopyText from "../../components/grid/CopyText.jsx";
import { Person } from "../../components/grid/Avatar.jsx";
import { EVALUATOR_ROLE_OPTIONS } from "../../utils/scopeFilters.js";
import {
  evalWorkbook, fmtDate, scorePercent, primeMonthText, ROLE_LABELS,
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
  const canCreate = !readOnly && ["admin", "cq", "formateur", "management", "superviseur", "referent", "cdp"].includes(role);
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
  const [searchQ, setSearchQ] = useState("");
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
    q: searchQ.trim().length >= 2 ? searchQ.trim() : undefined,
  }), [filters, primeSel, pickingPrime, contestedOnly, closureQ, searchQ, isCalib]);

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

  async function onExport(selection) {
    try {
      toast.info("Export en cours…", { durationMs: 1800 });
      const all = Array.isArray(selection) ? selection : await fetchAllPaged(async ({ page: p, limit: l }) => {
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
  const canContest = (s) => !readOnly && (isMgmt || role === "cdp") && !s.contested && !s.validatedBySystem && !s.calibrationSession
    && canContestRole(role, s.evaluatorRole || s.evaluator?.role, isOwn(s))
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

  /* ---------- Bandeau KPI : mêmes règles que « Performance agents » ----------
     (périmètre + période + type) ; les filtres rapides du tableau (picking prime,
     contestées, mois de prime, code clôture, recherche) ne changent que la liste. */
  const baseParams = useMemo(() => ({
    ...scopeParams(filters),
    evaluationType: isCalib ? "calibration" : PRODUCTION_TYPES_CSV,
  }), [filters, isCalib]);
  const [summary, setSummary] = useState(null);
  const [sumLoading, setSumLoading] = useState(true);
  useEffect(() => {
    let m = true;
    setSumLoading(true);
    const t = setTimeout(() => {
      api.get(endpoint, { params: { ...baseParams, page: 1, limit: 10, summary: 1 } })
        .then((r) => { if (m) setSummary(r.data?.summary || null); })
        .catch(() => { if (m) setSummary(null); })
        .finally(() => m && setSumLoading(false));
    }, 250);
    return () => { m = false; clearTimeout(t); };
  }, [endpoint, baseParams, tick]);
  const stats = useMemo(() => {
    const sm = summary || {};
    const avg = typeof sm.avgScore === "number" ? sm.avgScore : null;
    return [
      { key: "total", label: `Total ${noun.toLowerCase()}`, value: sm.total ?? total ?? 0, icon: "clipboard", tone: "primary",
        hint: sm.total ? (total !== sm.total && !loading ? `${total} affichée(s) avec les filtres du tableau` : `${sm.signed || 0} signée(s) ou validée(s) · ${sm.signRate || 0} %`) : "Aucune donnée sur la période", bar: sm.signRate || 0 },
      { key: "avg", label: "Score moyen", value: avg === null ? "—" : `${avg.toFixed(1)} %`, icon: "target",
        tone: avg === null ? "neutral" : avg >= 80 ? "success" : avg >= 50 ? "warning" : "danger",
        pill: avg === null ? null : avg >= 80 ? "Conforme" : avg >= 50 ? "À surveiller" : "Critique",
        pillTone: avg === null ? "neutral" : avg >= 80 ? "success" : avg >= 50 ? "warning" : "danger",
        dist: Array.isArray(sm.buckets) ? sm.buckets : undefined },
      { key: "contest", label: "Taux de contestation", value: `${(sm.contestRate || 0).toFixed(1)} %`, icon: "alert",
        tone: (sm.contestRate || 0) > 10 ? "warning" : "neutral", hint: `${sm.contested || 0} contestée(s)`, bar: sm.contestRate || 0 },
      { key: "prime", label: "Éligibles prime", value: sm.prime || 0, icon: "award", tone: "neutral",
        hint: sm.total ? `${Math.round(((sm.prime || 0) / sm.total) * 100)} % des ${noun.toLowerCase()}` : "—",
        bar: sm.total ? ((sm.prime || 0) / sm.total) * 100 : 0 },
    ];
  }, [summary, total, noun, loading]);

  /* ---------- Barre d'outils : vues rapides, recherche, filtres repliables ---------- */
  const [showFilters, setShowFilters] = usePersistentState(`${fk}:showFilters`, false);
  const [density, setDensity] = usePersistentState("grid:density", "normal");
  const [hiddenCols, setHiddenCols] = usePersistentState(`${fk}:cols`, []);
  const quick = contestedOnly ? "contested" : pickingPrime === "yes" ? "prime" : "all";
  const setQuick = (v) => {
    setContestedOnly(v === "contested");
    setPickingPrime(v === "prime" ? "yes" : "");
  };
  const pilotName = (id) => pilots.find((p) => String(p._id) === String(id))?.name || "Agent";
  const roleName = (r) => EVALUATOR_ROLE_OPTIONS.find((o) => o.value === r)?.label || r;
  const monthName = (m) => primeMonthOptions().find((o) => o.value === m)?.label || m;
  const chips = useMemo(() => {
    const out = [];
    const arr = (k, label, fmt = (x) => x) => (filters[k] || []).forEach((v) => out.push({
      key: `${k}:${v}`, label, value: fmt(v), onRemove: () => setFilters((f) => ({ ...f, [k]: (f[k] || []).filter((x) => x !== v) })),
    }));
    arr("contract", "Contrat"); arr("project", "Projet"); arr("cell", "Cellule");
    arr("pilotId", "Agent", pilotName); arr("evaluatorRole", "Évaluateur", roleName);
    primeSel.forEach((m) => out.push({ key: `prime:${m}`, label: "Mois de prime", value: monthName(m), onRemove: () => setPrimeSel((x) => x.filter((y) => y !== m)) }));
    if (pickingPrime) out.push({ key: "picking", label: "Picking prime", value: pickingPrime === "yes" ? "Oui" : "Non", onRemove: () => setPickingPrime("") });
    if (contestedOnly) out.push({ key: "contested", label: "Statut", value: "Contestées", onRemove: () => setContestedOnly(false) });
    if (closureQ.trim()) out.push({ key: "closure", label: "Code de clôture", value: closureQ.trim(), onRemove: () => setClosureQ("") });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, primeSel, pickingPrime, contestedOnly, closureQ, pilots]);
  const advancedCount = ["contract", "project", "cell", "pilotId", "evaluatorRole"].reduce((n, k) => n + ((filters[k] || []).length ? 1 : 0), 0) + (primeSel.length ? 1 : 0);
  function resetAll() {
    setFilters((f) => ({ ...initialScopeFilters(f.period) }));
    setPrimeSel([]); setPickingPrime(""); setContestedOnly(false); setClosureQ("");
  }
  const periodText = useMemo(() => {
    const r = scopeParams(filters);
    const a = r.dateFrom || r.startDate; const b = r.dateTo || r.endDate;
    if (!a && !b) return "Toutes les dates";
    const f = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
    return `${a ? f(a) : "…"} → ${b ? f(b) : "…"}`;
  }, [filters]);

  /* ---------- Colonnes ---------- */
  const COLS = [
    { key: "date", label: "Date" },
    { key: "agent", label: "Agent", locked: true },
    { key: "perimetre", label: "Périmètre" },
    { key: "evaluateur", label: "Évaluateur" },
    { key: "dossier", label: "Dossier évalué" },
    { key: "cloture", label: "Code clôture" },
    { key: "prime", label: "Prime" },
    { key: "score", label: "Score", locked: true },
    { key: "statut", label: "Statut" },
    { key: "actions", label: "Actions", locked: true },
  ];
  const visible = COLS.filter((c) => c.locked || !hiddenCols.includes(c.key));
  const show = (k) => visible.some((c) => c.key === k);

  /* ---------- Sélection & actions groupées ---------- */
  const [selected, setSelected] = useState(() => new Map());
  useEffect(() => { setSelected(new Map()); }, [params, page]);
  const toggleRow = (s) => setSelected((prev) => { const n = new Map(prev); const k = String(s._id); if (n.has(k)) n.delete(k); else n.set(k, s); return n; });
  const allOnPage = items.length > 0 && items.every((s) => selected.has(String(s._id)));
  const toggleAll = () => setSelected((prev) => {
    const n = new Map(prev);
    if (allOnPage) items.forEach((s) => n.delete(String(s._id)));
    else items.forEach((s) => n.set(String(s._id), s));
    return n;
  });
  const [bulkDelete, setBulkDelete] = useState(false);
  async function confirmBulkDelete() {
    const list = [...selected.values()];
    setDeleting(true);
    let ok = 0;
    for (const s of list) {
      try { await api.delete(`/admin/evaluations/${s._id}`, { toast: false }); ok += 1; } catch { /* comptée en échec */ }
    }
    setDeleting(false); setBulkDelete(false); setSelected(new Map()); setTick((x) => x + 1);
    if (ok === list.length) toast.success(`${ok} évaluation(s) supprimée(s).`);
    else toast.error(`${ok} supprimée(s), ${list.length - ok} en échec.`);
  }

  /* ---------- Panneau latéral : navigation clavier ---------- */
  useEffect(() => {
    if (!viewing) return undefined;
    const onKey = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (["input", "textarea", "select"].includes(tag)) return;
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const i = items.findIndex((x) => String(x._id) === String(viewing._id));
      const next = items[i + (e.key === "ArrowDown" ? 1 : -1)];
      if (next) { e.preventDefault(); setViewing(next); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewing, items]);

  const stop = (e) => e.stopPropagation();
  const [gridScrolled, setGridScrolled] = useState(false);
  const colCount = visible.length + 1;

  const body = (
    <>
      <StatStrip items={stats} loading={sumLoading} />

      <div className="g-toolbar">
        <div className="g-seg" role="tablist" aria-label="Vues rapides">
          {[["all", "Toutes"], ["contested", "Contestées"], ["prime", "Picking prime"]].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={quick === k} className={quick === k ? "g-seg__btn is-on" : "g-seg__btn"} onClick={() => setQuick(k)}>{l}</button>
          ))}
        </div>
        <label className="g-search g-search--wide">
          <Ico n="search" />
          <input type="search" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Dossier (EPS) ou nom…" aria-label="Rechercher par dossier ou par nom" />
        </label>
        <label className="g-search">
          <Ico n="search" />
          <input value={closureQ} onChange={(e) => setClosureQ(e.target.value)} placeholder="Code de clôture…" aria-label="Rechercher un code de clôture" />
        </label>
        <button type="button" className={showFilters ? "g-tbtn is-on" : "g-tbtn"} onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
          <Ico n="filter" /> Filtres{advancedCount ? <span className="g-tbtn__n">{advancedCount}</span> : null}
        </button>
        <button type="button" className="g-tbtn g-tbtn--period" onClick={() => setShowFilters(true)} title="Modifier la période"><Ico n="calendar" /> {periodText}</button>
        <span className="g-toolbar__grow" />
        <div className="g-seg g-seg--icons" role="group" aria-label="Densité">
          <button type="button" className={density === "compact" ? "g-seg__btn is-on" : "g-seg__btn"} onClick={() => setDensity("compact")} title="Affichage compact" aria-label="Affichage compact"><Ico n="compress" /></button>
          <button type="button" className={density !== "compact" ? "g-seg__btn is-on" : "g-seg__btn"} onClick={() => setDensity("normal")} title="Affichage normal" aria-label="Affichage normal"><Ico n="expand" /></button>
        </div>
        <ColumnPicker cols={COLS} hidden={hiddenCols} onChange={setHiddenCols} />
      </div>

      <div className={showFilters ? "g-filters is-open" : "g-filters"} aria-hidden={!showFilters}>
        <div className="g-filters__inner">
          <ScopeFilters value={filters} onChange={setFilters}>
            <div><div className="label">Mois de prime</div><MultiSelect options={primeMonthOptions()} value={primeSel} onChange={setPrimeSel} placeholder="Tous les mois" /></div>
            <div><div className="label">Picking prime</div>
              <Select className="input" value={pickingPrime} onChange={(e) => setPickingPrime(e.target.value)}>
                <option value="">Tous</option><option value="yes">Oui</option><option value="no">Non</option>
              </Select>
            </div>
          </ScopeFilters>
        </div>
      </div>

      <FilterChips chips={chips} onReset={resetAll} />

      {err && <div className="card" role="alert" style={{ padding: 12, color: "var(--danger)", background: "var(--danger-bg)" }}>{err}</div>}

      <div className={`card g-table density-${density}`} style={{ padding: 0 }}>
        <div className="g-table__head">
          <div className="g-table__title">{noun} <span className="g-count">{loading ? "…" : total}</span></div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => setTick((x) => x + 1)} disabled={loading}><Ico n="refresh" /> Actualiser</button>
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => onExport()} disabled={loading || !total}><Ico n="download" /> Exporter Excel</button>
            {canCreate && (
              <button className="btn btn--sm g-plus" type="button" onClick={openNew}><Ico n="plus" /> {isCalib ? "Nouveau calibrage" : "Nouvelle évaluation"}</button>
            )}
          </div>
        </div>
        <div className={gridScrolled ? "g-scroll is-scrolled" : "g-scroll"} onScroll={(e) => { const v = e.currentTarget.scrollTop > 2; if (v !== gridScrolled) setGridScrolled(v); }}>
          <table className="data-table g-grid">
            <thead>
              <tr>
                <th className="g-check"><input type="checkbox" checked={allOnPage} onChange={toggleAll} aria-label="Tout sélectionner sur la page" /></th>
                {visible.map((c) => <th key={c.key} className={c.key === "actions" ? "g-actions-h" : c.key === "score" ? "g-score-h" : undefined}>{c.label}</th>)}
              </tr>
            </thead>
            <tbody key={`${page}-${tick}`}>
              {loading && <SkeletonRows rows={8} cols={colCount} />}
              {!loading && items.map((s, i) => {
                const pct = Number(scorePercent(s) || 0);
                const cs = coachingState(s);
                const id = String(s._id);
                const isSel = selected.has(id);
                const agent = s.pilotName || s.pilot?.name || "—";
                const cell = s.pilotCell || s.pilot?.cell || s.cellAtEvaluation || "";
                const contract = s.pilot?.contract || s.contractAtEvaluation || "";
                const project = s.pilot?.project || s.projectAtEvaluation || "";
                const tone = pct >= 80 ? "ok" : pct >= 50 ? "warn" : "bad";
                return (
                  <tr key={id} className={`g-row${isSel ? " is-selected" : ""}${viewing && String(viewing._id) === id ? " is-peek" : ""}`} style={{ "--i": Math.min(i, 14) }}
                    onClick={() => setViewing(s)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") setViewing(s); }}>
                    <td className="g-check" onClick={stop}><input type="checkbox" checked={isSel} onChange={() => toggleRow(s)} aria-label={`Sélectionner ${agent}`} /></td>
                    {show("date") && <td className="g-nowrap g-num">{fmtDate(s.createdAt)}</td>}
                    {show("agent") && <td><Person name={agent} sub={cell} preview={<><b>{agent}</b><span>{[contract, project, cell].filter(Boolean).join(" · ") || "Sans affectation"}</span></>} /></td>}
                    {show("perimetre") && <td><div className="g-stack"><span>{contract || "—"}{project && project !== contract ? <> · {project}</> : null}</span>{cell ? <span className="badge badge--muted">{cell}</span> : null}</div></td>}
                    {show("evaluateur") && <td><Person name={s.evaluatorName || s.evaluator?.name || "—"} sub={ROLE_LABELS[s.evaluatorRole || s.evaluator?.role] || ""} /></td>}
                    {show("dossier") && <td><CopyText value={s.eps} /></td>}
                    {show("cloture") && <td className="g-ellip" title={s.closureCode || ""}>{s.closureCode || <span className="g-muted">—</span>}</td>}
                    {show("prime") && <td>{s.pickingPrime ? <span className="badge badge--primary" title={`Picking prime · ${primeMonthText(s.primeMonth) || ""}`}><Ico n="award" /> {s.primeMonth ? monthName(s.primeMonth) : "Oui"}</span> : <span className="g-muted" title={primeMonthText(s.primeMonth) || ""}>{s.primeMonth ? monthName(s.primeMonth) : "—"}</span>}</td>}
                    {show("score") && <td><div className={`g-score g-score--${tone}`}><span className="g-score__v">{pct.toFixed(1)} %</span><span className="g-score__bar"><span style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} /></span></div></td>}
                    {show("statut") && (
                      <td><div className="g-badges">
                        {s.validatedBySystem ? <span className="badge badge--primary" title="Validée automatiquement après 7 jours ouvrés">Validée (système)</span> : s.pilotValidated ? <span className="badge badge--success">Signée</span> : <span className="badge badge--muted">En attente</span>}
                        {s.contested ? <span className="badge badge--warning">Contestée</span> : null}
                        {cs ? <span className={coachingBadgeClass(cs)}>{coachingLabel(s)}</span> : null}
                      </div></td>
                    )}
                    {show("actions") && (
                      <td className="g-actions" onClick={stop}>
                        <div className="row-actions g-iconacts">
                          <button className="g-iact" type="button" onClick={() => setViewing(s)} title={isAdmin ? "Éditer la notation" : "Voir le détail"} aria-label={isAdmin ? "Éditer la notation" : "Voir le détail"}><Ico n={isAdmin ? "pencil" : "eye"} /></button>
                          {canModify(s) && <button className="g-iact g-iact--primary" type="button" onClick={() => openEdit(s)} title={isCq && s.contested ? "Réévaluer" : "Modifier"} aria-label={isCq && s.contested ? "Réévaluer" : "Modifier"}><Ico n="edit" /></button>}
                          {canContest(s) && <button className="g-iact" type="button" onClick={() => { setContest(s); setContestComment(""); setContestErr(""); }} title="Contester" aria-label="Contester"><Ico n="alert" /></button>}
                          {canCoach(s) && <button className="g-iact" type="button" onClick={() => setCoachingFor(s)} title="Créer le coaching" aria-label="Créer le coaching"><Ico n="headphones" /></button>}
                          {isAdmin && <button className="g-iact g-iact--danger" type="button" onClick={() => setToDelete(s)} title="Supprimer" aria-label="Supprimer"><Ico n="trash" /></button>}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              {!loading && items.length === 0 && (
                <tr><td colSpan={colCount}>
                  <div className="g-empty">
                    <span className="g-empty__icon"><Ico n="inbox" /></span>
                    <div className="g-empty__title">{isCalib ? "Aucun calibrage pour ces filtres" : "Aucune évaluation pour ces filtres"}</div>
                    <div className="g-empty__text">Élargissez la période ou retirez un filtre.</div>
                    {(chips.length > 0 || advancedCount > 0) && <button type="button" className="btn btn--ghost btn--sm" onClick={resetAll}>Réinitialiser les filtres</button>}
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination g-pager">
          <button className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}><Ico n="chevL" /> Précédent</button>
          <div className="pagination__info">Page {page} / {totalPages} · {total} résultat{total > 1 ? "s" : ""}</div>
          <button className="btn btn--ghost btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Suivant <Ico n="chevR" /></button>
        </div>
      </div>

      <BulkBar count={selected.size} onClear={() => setSelected(new Map())} actions={[
        { key: "export", label: "Exporter la sélection", icon: "download", onClick: () => onExport([...selected.values()]) },
        ...(isAdmin ? [{ key: "delete", label: "Supprimer", icon: "trash", danger: true, onClick: () => setBulkDelete(true) }] : []),
      ]} />
      <ConfirmDialog open={bulkDelete} danger title={`Supprimer ${selected.size} évaluation(s) ?`} busy={deleting}
        message={<>Les <b>{selected.size}</b> évaluations sélectionnées seront supprimées définitivement de la base de données.</>}
        confirmLabel="Supprimer définitivement" onConfirm={confirmBulkDelete} onCancel={() => setBulkDelete(false)} />

      {viewing && <EditScoreModal drawer score={viewing} readOnly={!isAdmin} isSaving={saving} onClose={() => setViewing(null)} onSave={saveNotation}
        onOpen={isAdmin || canModify(viewing) ? () => { const v = viewing; setViewing(null); openEdit(v); } : undefined} />}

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

import React, { useEffect, useMemo, useState } from "react";
import api from "../../api";
import ScopeFilters from "../../components/ScopeFilters.jsx";
import { initialScopeFilters, scopeParams } from "../../utils/scopeFilters.js";
import PeriodFilter from "../../components/PeriodFilter.jsx";
import { toneFor } from "../../components/KpiCard.jsx";
import { HeroScore, CountTile, RateCard, DashSkeleton } from "./DashCards.jsx";
import Ico from "../../ui/Ico.jsx";
import "../../styles/dashboard.css";
import KpiDashboard from "./KpiDashboard.jsx";
import { exportToXlsx } from "../admin/components/exportXlsx.js";
import { localDate } from "../../utils/period.mjs";

// Rôles qui disposent aussi de la vue détaillée des indicateurs qualité (ventilations, quiz…)
const DETAIL_ROLES = ["admin", "superviseur", "supervision"];
const SCOPE_TEXT = {
  admin: "tous les contrats",
  cdp: "votre contrat",
  superviseur: "vos cellules affectées",
  referent: "vos cellules affectées",
  pilote: "vos propres évaluations, coachings et calibrages",
};

function tone(ind) {
  if (ind.kind === "count") return undefined;
  if (ind.key === "coachingRate") return undefined; // ratio sans seuil fixé
  if (ind.value === null || ind.value === undefined) return undefined;
  return ind.inverse ? toneFor(ind.value, 90, 75, true) : toneFor(ind.value, 80, 50);
}

const ICONS = {
  evaluations: "clipboard", calibrations: "target", pickings: "layers",
  coachingValidation: "headphones", evaluationValidation: "checkCircle", calibrationValidation: "check",
  evaluationContestation: "alert", calibrationContestation: "alarm",
  quizCompletion: "book", coverage: "users", coachingRate: "message", connection: "enter",
};
const SECTIONS = [
  { title: "Validation par les agents", keys: ["evaluationValidation", "calibrationValidation", "coachingValidation"] },
  { title: "Contestations", keys: ["evaluationContestation", "calibrationContestation"] },
  { title: "Couverture & engagement", keys: ["coverage", "coachingRate", "quizCompletion", "connection"] },
];
const PERIOD_TEXT = { all: "Toutes les dates", month: "Mois", week: "Semaine", day: "Jour", custom: "Période personnalisée" };
function periodLabel(p) {
  if (!p) return "";
  if (p.mode === "month" && p.anchor) {
    const d = new Date(`${p.anchor.slice(0, 7)}-01T00:00:00`);
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  }
  if (p.mode === "custom" && p.from && p.to) return `${p.from} → ${p.to}`;
  return PERIOD_TEXT[p.mode] || "";
}

/**
 * Tableau de bord — « Indicateurs qualité » intégrés, filtres et affichage selon le rôle.
 * Le serveur ne renvoie que les indicateurs autorisés pour le rôle, calculés sur son périmètre.
 */
export default function DashboardIndicators({ role, title = "Tableau de bord" }) {
  const isAgent = role === "pilote";
  const [filters, setFilters] = useState(() => initialScopeFilters({ mode: "month", anchor: localDate() }));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const [showDetail, setShowDetail] = useState(false);

  const params = useMemo(() => scopeParams(filters), [filters]);
  const invalid = filters.period.mode === "custom" && filters.period.from && filters.period.to && filters.period.from > filters.period.to;

  useEffect(() => {
    if (invalid) return undefined;
    let m = true;
    setLoading(true); setErr("");
    api.get("/kpi/dashboard", { params })
      .then((r) => m && setData(r.data))
      .catch((e) => m && setErr(e?.response?.data?.message || "Impossible de calculer les indicateurs."))
      .finally(() => m && setLoading(false));
    return () => { m = false; };
  }, [params, tick, invalid]);

  const indicators = useMemo(() => data?.indicators || [], [data]);
  const byKey = useMemo(() => new Map(indicators.map((x) => [x.key, x])), [indicators]);
  const score = byKey.get("qualityScore");
  const counts = indicators.filter((x) => x.kind === "count");
  const placed = new Set(["qualityScore", ...counts.map((x) => x.key), ...SECTIONS.flatMap((x) => x.keys)]);
  const sections = [
    ...SECTIONS.map((sec) => ({ ...sec, items: sec.keys.map((k) => byKey.get(k)).filter(Boolean) })),
    { title: "Autres indicateurs", items: indicators.filter((x) => !placed.has(x.key)) },
  ].filter((sec) => sec.items.length);
  let n = 0; // index d'apparition (animation en cascade)

  function onExport() {
    exportToXlsx(`Tableau_de_bord_${localDate()}.xlsx`, indicators.map((i) => ({
      Indicateur: i.label, Valeur: i.kind === "count" ? i.value : i.value ?? "", Numérateur: i.num ?? "", Dénominateur: i.den ?? "", Formule: i.formula,
    })));
  }

  return (
    <div className="page dash">
      <div className="dash-head">
        <div>
          <div className="dash-head__title">{title}</div>
          <div className="dash-head__sub">
            <span>Indicateurs qualité · {SCOPE_TEXT[role] || "votre périmètre"}</span>
            <span className="dash-chip"><Ico n="calendar" /> {periodLabel(filters.period)}</span>
            {!isAgent && data && <span className="dash-chip dash-chip--live">{data.population?.activeAgents ?? 0} agents actifs</span>}
          </div>
        </div>
        <div className="dash-head__actions">
          <button className={`dash-iconbtn${loading ? " is-spinning" : ""}`} type="button" onClick={() => setTick((x) => x + 1)} disabled={loading} title="Actualiser" aria-label="Actualiser"><Ico n="refresh" /></button>
          <button className="btn" type="button" onClick={onExport} disabled={loading || !indicators.length}><Ico n="download" /> Exporter Excel</button>
        </div>
      </div>

      {isAgent
        ? <div className="card filters-card"><PeriodFilter value={filters.period} onChange={(period) => setFilters({ ...filters, period })} /></div>
        : <ScopeFilters value={filters} onChange={setFilters} />}

      {err && <div className="card" role="alert" style={{ padding: 12, color: "var(--danger)", background: "var(--danger-bg)" }}>{err}</div>}

      {loading && !data ? <DashSkeleton /> : (
        <>
          {(score || counts.length > 0) && (
            <div className={score && counts.length ? "dash-top" : "dash-grid"}>
              {score && <HeroScore ind={score} tone={tone({ ...score, kind: "rate" })} agents={isAgent ? undefined : data?.population?.activeAgents} loading={loading} i={n++} />}
              {counts.length > 0 && (
                <div className="dash-counts">
                  {counts.map((x) => <CountTile key={x.key} ind={x} icon={ICONS[x.key] || "chart"} i={n++} />)}
                </div>
              )}
            </div>
          )}
          {sections.map((sec) => (
            <section key={sec.title} className="dash-section">
              <div className="dash-section__title">{sec.title}</div>
              <div className="dash-grid">
                {sec.items.map((x) => <RateCard key={x.key} ind={x} tone={tone(x)} icon={ICONS[x.key] || "trend"} i={n++} />)}
              </div>
            </section>
          ))}
          {!loading && !indicators.length && <div className="card empty-state"><div className="empty-state__text">Aucun indicateur disponible pour votre rôle.</div></div>}
        </>
      )}

      {DETAIL_ROLES.includes(role) && (
        <div className="dash-section">
          <button className="btn btn--ghost dash-detailbtn" type="button" onClick={() => setShowDetail((x) => !x)} aria-expanded={showDetail}>
            <Ico n={showDetail ? "eyeOff" : "eye"} /> {showDetail ? "Masquer la vue détaillée" : "Vue détaillée (ventilations, quiz, utilisation)"}
          </button>
          {showDetail && <KpiDashboard />}
        </div>
      )}
    </div>
  );
}

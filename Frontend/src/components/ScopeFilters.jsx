import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import MultiSelect from "./MultiSelect.jsx";
import { projectsWithCellProjects } from "../utils/affectation.js";
import PeriodFilter from "./PeriodFilter.jsx";
import { EVALUATOR_ROLE_OPTIONS, initialScopeFilters } from "../utils/scopeFilters.js";

/**
 * Filtres communs (liste des besoins v3) : Période | Contrat | Projet | Cellule | Agent | Évaluateur (par rôle).
 * Les listes se restreignent en cascade (contrat → projet → cellule → agent). Le serveur applique
 * de toute façon le périmètre autorisé du rôle.
 */
const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const sameName = (a, b) => norm(a) === norm(b);
const inNames = (list, x) => (list || []).some((y) => sameName(y, x));

export default function ScopeFilters({ value, onChange, hide = [], children }) {
  const [refs, setRefs] = useState({ cells: [], contracts: [], projects: [], pilots: [] });
  useEffect(() => {
    let m = true;
    const safe = (p) => p.then((r) => (Array.isArray(r.data) ? r.data : r.data?.pilots || [])).catch(() => []);
    Promise.all([
      safe(api.get("/admin/cells")),
      safe(api.get("/referentials/contracts", { params: { active: "true" } })),
      safe(api.get("/referentials/projects", { params: { active: "true" } })),
      safe(api.get("/coaching/filter-options")),
    ]).then(([cells, contracts, projects, pilots]) => { if (m) setRefs({ cells, contracts, projects, pilots }); });
    return () => { m = false; };
  }, []);

  const v = value || initialScopeFilters();
  const set = (k) => (val) => {
    const next = { ...v, [k]: val };
    // Cascade : un niveau supérieur modifié retire les choix devenus incohérents
    if (k === "contract" || k === "project") next.cell = (next.cell || []).filter((c) => cellOk(c, next));
    if (k !== "pilotId" && k !== "evaluatorRole") next.pilotId = (next.pilotId || []).filter((id) => pilotOk(refs.pilots.find((p) => String(p._id) === id), next));
    onChange(next);
  };
  // Même règle que le serveur (utils/scope.js) : casse, accents et espaces ignorés,
  // projet / contrat hérités de la cellule puis du projet quand l'agent ne les porte pas.
  const cellDoc = (name) => refs.cells.find((c) => sameName(c.name, name));
  const projectContract = (name) => refs.projects.find((p) => sameName(p.name, name))?.contract || "";
  function cellOk(name, f) {
    const c = cellDoc(name);
    const contract = c?.contract || projectContract(c?.project);
    if (f.contract?.length && contract && !inNames(f.contract, contract)) return false;
    if (f.project?.length && c?.project && !inNames(f.project, c.project)) return false;
    return true;
  }
  function pilotOk(p, f) {
    if (!p) return true;
    const c = cellDoc(p.cell);
    const project = p.project || c?.project || "";
    const contract = p.contract || c?.contract || projectContract(project);
    if (f.contract?.length && contract && !inNames(f.contract, contract)) return false;
    if (f.project?.length && project && !inNames(f.project, project)) return false;
    if (f.cell?.length && !inNames(f.cell, p.cell)) return false;
    return true;
  }

  const contractOpts = useMemo(() => refs.contracts.map((c) => ({ value: c.name, label: c.name })), [refs.contracts]);
  const projectOpts = useMemo(() => projectsWithCellProjects(refs.projects, refs.cells)
    .filter((p) => !v.contract?.length || !p.contract || inNames(v.contract, p.contract))
    .map((p) => ({ value: p.name, label: p.name })), [refs.projects, refs.cells, v.contract]);
  const cellOpts = refs.cells.filter((c) => cellOk(c.name, v)).map((c) => ({ value: c.name, label: c.name }));
  const pilotOpts = refs.pilots.filter((p) => pilotOk(p, v))
    .map((p) => ({ value: String(p._id), label: `${p.name}${p.cell ? ` — ${p.cell}` : ""}` }));

  const show = (k) => !hide.includes(k);
  return (
    <div className="card filters-card">
      <div className="filters-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: show("period") ? 12 : 0 }}>
        {show("contract") && <div><div className="label">Contrat</div><MultiSelect options={contractOpts} value={v.contract} onChange={set("contract")} placeholder="Tous les contrats" /></div>}
        {show("project") && <div><div className="label">Projet</div><MultiSelect options={projectOpts} value={v.project} onChange={set("project")} placeholder="Tous les projets" /></div>}
        {show("cell") && <div><div className="label">Cellule</div><MultiSelect options={cellOpts} value={v.cell} onChange={set("cell")} placeholder="Toutes les cellules" /></div>}
        {show("pilotId") && <div><div className="label">Agent</div><MultiSelect options={pilotOpts} value={v.pilotId} onChange={set("pilotId")} placeholder="Tous les agents" /></div>}
        {show("evaluatorRole") && <div><div className="label">Évaluateur (par rôle)</div><MultiSelect options={EVALUATOR_ROLE_OPTIONS} value={v.evaluatorRole} onChange={set("evaluatorRole")} placeholder="Tous les évaluateurs" /></div>}
        {children}
      </div>
      {show("period") && <PeriodFilter value={v.period} onChange={(period) => onChange({ ...v, period })} />}
    </div>
  );
}

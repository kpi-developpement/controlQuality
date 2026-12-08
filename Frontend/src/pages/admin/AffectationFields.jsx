import React, { useMemo } from "react";
import MultiSelect from "../../components/MultiSelect.jsx";
import Select from "../../ui/Select.jsx";
import { EMPTY_AFFECTATION, HAS_REFERENT, HAS_SUPERVISEUR, HAS_CDP, projectsWithCellProjects } from "../../utils/affectation.js";

/**
 * Affectation d'un utilisateur (besoins V3) : Contrat > Projet > Cellule, en cascade,
 * avec sélection multiple (le premier choix est le principal, les suivants sont des
 * autorisations supplémentaires), et responsables : référent technique, superviseur,
 * chef de projet.
 *
 * value : { contract, extraContracts, project, extraProjects, cell, extraCells, referent, superviseur, cdp }
 */
const norm = (x) => String(x || "").trim().toLowerCase();
const list = (main, extra) => [main, ...(Array.isArray(extra) ? extra : [])].filter(Boolean);

export default function AffectationFields({ role, value, onChange, contracts = [], projects = [], cells = [], users = [] }) {
  const v = { ...EMPTY_AFFECTATION, ...(value || {}) };
  const selContracts = list(v.contract, v.extraContracts);
  const selProjects = list(v.project, v.extraProjects);
  const selCells = list(v.cell, v.extraCells);

  const contractOpts = useMemo(() => contracts.filter((c) => c.active !== false || selContracts.includes(c.name)).map((c) => ({ value: c.name, label: c.name })), [contracts, selContracts]);
  const allProjects = useMemo(() => projectsWithCellProjects(projects, cells), [projects, cells]);
  const projectOpts = useMemo(() => allProjects
    .filter((p) => p.active !== false || selProjects.includes(p.name))
    .filter((p) => !selContracts.length || !p.contract || selContracts.some((c) => norm(c) === norm(p.contract)))
    .map((p) => ({ value: p.name, label: p.contract ? `${p.name} · ${p.contract}` : p.name })), [allProjects, selContracts, selProjects]);
  const cellOpts = useMemo(() => cells
    .filter((c) => {
      if (selCells.includes(c.name)) return true;
      if (c.active === false) return false;
      if (selProjects.length && c.project) return selProjects.some((p) => norm(p) === norm(c.project));
      if (selContracts.length && c.contract) return selContracts.some((k) => norm(k) === norm(c.contract));
      return true;
    })
    .map((c) => ({ value: c.name, label: c.project ? `${c.name} · ${c.project}` : c.name })), [cells, selCells, selProjects, selContracts]);

  // Valeurs déjà affectées absentes du référentiel : conservées (sinon elles seraient perdues à l'enregistrement)
  const keep = (opts, sel) => [...opts, ...sel.filter((x) => !opts.some((o) => o.value === x)).map((x) => ({ value: x, label: `${x} (hors référentiel)` }))];
  const people = (r) => users.filter((u) => u.role === r && u.active !== false);
  const setMulti = (mainKey, extraKey) => (arr) => onChange({ [mainKey]: arr[0] || "", [extraKey]: arr.slice(1) });
  const required = role !== "admin";

  return (
    <div className="aff">
      <div className="aff__chain">
        <div className="label">Contrat(s){required ? " *" : ""}
          <MultiSelect wrap options={keep(contractOpts, selContracts)} value={selContracts} onChange={setMulti("contract", "extraContracts")} placeholder="Choisir le contrat…" />
        </div>
        <div className="label">Projet(s){required ? " *" : ""}
          <MultiSelect wrap options={keep(projectOpts, selProjects)} value={selProjects} onChange={setMulti("project", "extraProjects")} placeholder={selContracts.length ? "Choisir le projet…" : "Choisir d'abord le contrat"} />
        </div>
        <div className="label">Cellule(s){required ? " *" : ""}
          <MultiSelect wrap options={keep(cellOpts, selCells)} value={selCells} onChange={setMulti("cell", "extraCells")} placeholder={selProjects.length ? "Choisir la cellule…" : "Choisir d'abord le projet"} />
        </div>
      </div>
      <div className="aff__hint">Le premier choix de chaque liste est le principal ; les suivants sont des autorisations supplémentaires.</div>
      {(HAS_REFERENT.includes(role) || HAS_SUPERVISEUR.includes(role) || HAS_CDP.includes(role)) && (
        <div className="aff__chain">
          {HAS_REFERENT.includes(role) && (
            <label className="label">Référent technique
              <Select className="input" value={String(v.referent || "")} onChange={(e) => onChange({ referent: e.target.value })}>
                <option value="">Aucun</option>
                {people("referent").map((r) => <option key={r._id} value={r._id}>{r.name}{r.cell ? ` — ${r.cell}` : ""}</option>)}
              </Select>
            </label>
          )}
          {HAS_SUPERVISEUR.includes(role) && (
            <label className="label">Superviseur
              <Select className="input" value={String(v.superviseur || "")} onChange={(e) => onChange({ superviseur: e.target.value })}>
                <option value="">Aucun</option>
                {people("superviseur").map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
              </Select>
            </label>
          )}
          {HAS_CDP.includes(role) && (
            <label className="label">Chef de projet
              <Select className="input" value={String(v.cdp || "")} onChange={(e) => onChange({ cdp: e.target.value })}>
                <option value="">Aucun</option>
                {people("cdp").map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
              </Select>
            </label>
          )}
        </div>
      )}
    </div>
  );
}

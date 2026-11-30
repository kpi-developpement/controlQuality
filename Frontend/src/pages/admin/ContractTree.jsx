import React, { memo, useEffect, useMemo, useState } from "react";
import api from "../../api";
import Card from "./components/Card.jsx";
import Select from "../../ui/Select.jsx";

/**
 * Référentiel hiérarchique : Contrat (niveau principal) → Projets et Activités.
 * Un projet ou une activité se crée toujours depuis un contrat.
 */
const byName = (a, b) => String(a.name || "").localeCompare(String(b.name || ""), "fr");

function InlineAdd({ placeholder, onAdd }) {
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const name = v.trim();
    if (!name || busy) return;
    setBusy(true);
    const ok = await onAdd(name);
    setBusy(false);
    if (ok) setV("");
  }
  return (
    <form className="ctree__add" onSubmit={submit}>
      <input className="input" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} aria-label={placeholder} />
      <button className="btn btn--sm" type="submit" disabled={!v.trim() || busy}>Ajouter</button>
    </form>
  );
}

function SubList({ label, items, emptyText, onToggle, addPlaceholder, onAdd }) {
  return (
    <div className="ctree__col">
      <div className="ctree__colhead">{label} <span className="ctree__count">{items.filter((x) => x.active !== false).length}</span></div>
      <ul className="ctree__items">
        {items.map((it) => (
          <li key={it._id} className={it.active === false ? "is-off" : ""}>
            <span className="ctree__name">{it.name}</span>
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => onToggle(it)}>{it.active === false ? "Réactiver" : "Désactiver"}</button>
          </li>
        ))}
        {items.length === 0 && <li className="ctree__empty">{emptyText}</li>}
      </ul>
      <InlineAdd placeholder={addPlaceholder} onAdd={onAdd} />
    </div>
  );
}

const ContractRow = memo(function ContractRow({ contract, projects, activities, open, onOpen, onToggle, onAddChild }) {
  const off = contract.active === false;
  return (
    <div className={`ctree__node${open ? " is-open" : ""}${off ? " is-off" : ""}`}>
      <div className="ctree__row">
        <button className="ctree__toggle" type="button" aria-expanded={open} onClick={() => onOpen(contract._id)}>
          <span className="ctree__chev" aria-hidden="true">›</span>
          <span className="ctree__title">{contract.name}</span>
          <span className="ctree__meta">
            {projects.filter((x) => x.active !== false).length} projet(s) · {activities.filter((x) => x.active !== false).length} activité(s)
          </span>
        </button>
        <span className={`badge ${off ? "badge--warning" : "badge--success"}`}>{off ? "Inactif" : "Actif"}</span>
        <button className="btn btn--ghost btn--sm" type="button" onClick={() => onToggle("contracts", contract)}>{off ? "Réactiver" : "Désactiver"}</button>
      </div>
      <div className="ctree__panel">
        <div className="ctree__inner">
          {open && (
            <div className="ctree__cols">
              <SubList
                label="Projets" items={projects} emptyText="Aucun projet pour ce contrat."
                addPlaceholder={`Nouveau projet ${contract.name}`}
                onToggle={(it) => onToggle("projects", it)}
                onAdd={(name) => onAddChild("projects", { name, contract: contract.name })}
              />
              <SubList
                label="Activités" items={activities} emptyText="Aucune activité pour ce contrat."
                addPlaceholder={`Nouvelle activité ${contract.name}`}
                onToggle={(it) => onToggle("activities", it)}
                onAdd={(name) => onAddChild("activities", { name, contract: contract.name })}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default function ContractTree({ onChanged }) {
  const [contracts, setContracts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activities, setActivities] = useState([]);
  const [showInactive, setShowInactive] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [attach, setAttach] = useState({});

  const load = async () => {
    const [c, p, a] = await Promise.all([
      api.get("/referentials/contracts").catch(() => ({ data: [] })),
      api.get("/referentials/projects").catch(() => ({ data: [] })),
      api.get("/referentials/activities").catch(() => ({ data: [] })),
    ]);
    setContracts((Array.isArray(c.data) ? c.data : []).sort(byName));
    setProjects((Array.isArray(p.data) ? p.data : []).sort(byName));
    setActivities((Array.isArray(a.data) ? a.data : []).sort(byName));
  };
  useEffect(() => { load(); }, []);

  const changed = async () => { await load(); onChanged?.(); };

  async function addContract(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const { data } = await api.post("/referentials/contracts", { name: form.name.trim(), description: form.description.trim() }, { toastSuccessMessage: "Contrat créé" });
      setForm({ name: "", description: "" });
      setOpenId(data?._id || null);
      await changed();
    } catch { /* erreur affichée par l'intercepteur */ }
  }
  const onAddChild = async (path, body) => {
    try {
      await api.post(`/referentials/${path}`, body, { toastSuccessMessage: path === "projects" ? "Projet ajouté" : "Activité ajoutée" });
      await changed();
      return true;
    } catch { return false; }
  };
  const onToggle = async (path, it) => {
    const next = it.active === false;
    if (path === "contracts" && !next && !window.confirm(`Désactiver le contrat « ${it.name} » ? Ses projets et activités seront aussi désactivés.`)) return;
    try { await api.patch(`/referentials/${path}/${it._id}`, { active: next }); await changed(); } catch { /* ignore */ }
  };
  const onOpen = (id) => setOpenId((cur) => (cur === id ? null : id));

  const visible = (x) => showInactive || x.active !== false;
  const groups = useMemo(() => {
    const pj = new Map(), ac = new Map();
    for (const p of projects) if (visible(p)) { const k = p.contract || ""; if (!pj.has(k)) pj.set(k, []); pj.get(k).push(p); }
    for (const a of activities) if (visible(a)) { const k = a.contract || ""; if (!ac.has(k)) ac.set(k, []); ac.get(k).push(a); }
    return { pj, ac };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, activities, showInactive]);
  const contractNames = useMemo(() => new Set(contracts.map((c) => c.name)), [contracts]);
  const orphans = projects.filter((p) => p.active !== false && !contractNames.has(p.contract || ""));
  const EMPTY = [];

  async function attachProject(p) {
    const contract = attach[p._id];
    if (!contract) return;
    try { await api.patch(`/referentials/projects/${p._id}`, { contract }, { toastSuccessMessage: "Projet rattaché" }); await changed(); } catch { /* ignore */ }
  }

  return (
    <Card
      title="Contrats, projets et activités"
      right={<label style={{ fontSize: "0.8rem" }}><input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Afficher les inactifs</label>}
    >
      <form className="ctree__new" onSubmit={addContract}>
        <label className="label">Nouveau contrat
          <input className="input" placeholder="ex. Orange" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="label">Description
          <input className="input" placeholder="Facultatif" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <button className="btn" type="submit" disabled={!form.name.trim()}>Créer le contrat</button>
      </form>
      <div className="ctree__hint">Ouvrez un contrat pour y ajouter ses projets et ses activités : un projet appartient toujours à un contrat.</div>

      <div className="ctree">
        {contracts.filter(visible).map((c) => (
          <ContractRow
            key={c._id} contract={c}
            projects={groups.pj.get(c.name) || EMPTY} activities={groups.ac.get(c.name) || EMPTY}
            open={openId === c._id} onOpen={onOpen} onToggle={onToggle} onAddChild={onAddChild}
          />
        ))}
        {contracts.filter(visible).length === 0 && <div className="ctree__empty">Aucun contrat. Créez-en un ci-dessus pour commencer.</div>}
      </div>

      {orphans.length > 0 && (
        <div className="ctree__orphans">
          <div className="ctree__colhead" style={{ color: "var(--warning)" }}>Projets à rattacher à un contrat ({orphans.length})</div>
          {orphans.map((p) => (
            <div key={p._id} className="ctree__orphan">
              <span className="ctree__name">{p.name}</span>
              <Select className="input" value={attach[p._id] || ""} onChange={(e) => setAttach({ ...attach, [p._id]: e.target.value })}>
                <option value="">Choisir un contrat…</option>
                {contracts.filter((c) => c.active !== false).map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
              </Select>
              <button className="btn btn--sm" type="button" disabled={!attach[p._id]} onClick={() => attachProject(p)}>Rattacher</button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

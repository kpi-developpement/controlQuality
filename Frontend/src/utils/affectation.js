// Affectation Contrat > Projet > Cellule et responsables (besoins V3)
export const EMPTY_AFFECTATION = { contract: "", extraContracts: [], project: "", extraProjects: [], cell: "", extraCells: [], referent: "", superviseur: "", cdp: "" };


/** Rôles qui ont un référent / un superviseur / un chef de projet. */
export const HAS_REFERENT = ["pilote"];
export const HAS_SUPERVISEUR = ["pilote", "referent"];
export const HAS_CDP = ["pilote", "referent", "superviseur", "cq", "formateur", "management", "supervision"];

/** Affectation complète ? (contrat, projet et cellule obligatoires hors admin) */
export function affectationError(role, v) {
  if (role === "admin") return "";
  if (!v.contract) return "Choisissez le contrat de l'utilisateur.";
  if (!v.project) return "Choisissez le projet de l'utilisateur.";
  if (!v.cell) return "Choisissez la cellule de l'utilisateur.";
  return "";
}

/** Champs à envoyer à l'API selon le rôle. */
export function affectationPayload(role, v) {
  return {
    contract: v.contract || "", extraContracts: v.extraContracts || [],
    project: v.project || "", extraProjects: v.extraProjects || [],
    cell: v.cell || "", extraCells: v.extraCells || [],
    referent: HAS_REFERENT.includes(role) ? v.referent || null : null,
    superviseur: HAS_SUPERVISEUR.includes(role) ? v.superviseur || null : null,
    cdp: HAS_CDP.includes(role) ? v.cdp || null : null,
  };
}


/**
 * Projets du référentiel + projets cités uniquement par des cellules (ex. « INEO » sans fiche projet) :
 * sans cela, un projet qui regroupe des cellules n'apparaîtrait pas dans les listes.
 */
export function projectsWithCellProjects(projects = [], cells = []) {
  const key = (x) => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "").toLowerCase();
  const out = [...(projects || [])];
  const seen = new Set(out.map((p) => key(p.name)));
  for (const c of cells || []) {
    const name = String(c?.project || "").trim();
    if (!name || seen.has(key(name)) || c.active === false) continue;
    seen.add(key(name));
    out.push({ name, contract: c.contract || "", active: true, derived: true });
  }
  return out.sort((a, b) => String(a.name).localeCompare(String(b.name), "fr"));
}

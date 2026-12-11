// Jours ouvrés (lundi → vendredi) — mêmes règles que le serveur (backend/utils/businessDays.js)
export const CONTEST_WINDOW_DAYS = 5;

export function addBusinessDays(date, n) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  let left = Math.max(0, Math.floor(n));
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return d;
}

/** Fenêtre de contestation ouverte (5 jours ouvrés après l'évaluation) ? */
export function isContestOpen(evaluatedAt, now = new Date()) {
  const end = addBusinessDays(evaluatedAt, CONTEST_WINDOW_DAYS);
  return !!end && now <= end;
}

/**
 * Qui peut contester (même règle que le backend) :
 *  - CQ / Formateur : seul le référent technique ;
 *  - Référent technique : le pilote évalué, ou le référent évaluateur lui-même ;
 *  - Superviseur : le pilote, ou l'encadrement (hors l'évaluateur).
 */
export function canContestRole(role, evaluatorRole, isOwn) {
  if (["cq", "formateur"].includes(evaluatorRole)) return role === "referent";
  if (evaluatorRole === "referent") return role === "pilote" || (role === "referent" && !!isOwn);
  if (evaluatorRole === "superviseur") return role === "pilote" || (["management", "superviseur", "referent", "cdp"].includes(role) && !isOwn);
  return false;
}

/** Évaluateurs dont les évaluations sont contestables. */
export const CONTESTABLE_EVALUATORS = ["cq", "formateur", "referent", "superviseur"];
/** Évaluateurs dont le pilote peut lui-même contester les évaluations. */
export const PILOT_CONTESTABLE_EVALUATORS = ["referent", "superviseur"];

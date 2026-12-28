"use strict";
/**
 * Jours ouvrés (lundi → vendredi) — besoins V3 :
 *  - le bouton « Contester » n'est disponible que pendant 5 jours ouvrés après l'évaluation ;
 *  - sans validation de l'agent, une évaluation / un calibrage / un coaching est validé par le
 *    système 7 jours ouvrés après sa date.
 * Les jours fériés ne sont pas pris en compte.
 */
const CONTEST_WINDOW_DAYS = 5;
const AUTO_VALIDATION_DAYS = 7;

/** Date + n jours ouvrés (même heure). Un départ le week-end compte à partir du lundi suivant. */
function addBusinessDays(date, n) {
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

/** Fin de la fenêtre de contestation (5 jours ouvrés après l'évaluation). */
const contestDeadline = (evaluatedAt) => addBusinessDays(evaluatedAt, CONTEST_WINDOW_DAYS);
/** Date de validation automatique (7 jours ouvrés après la date de la fiche). */
const autoValidationDate = (at) => addBusinessDays(at, AUTO_VALIDATION_DAYS);

/** La fenêtre de contestation est-elle encore ouverte ? */
function isContestOpen(evaluatedAt, now = new Date()) {
  const end = contestDeadline(evaluatedAt);
  return !!end && now <= end;
}

/** Date limite (« créé avant ») au-delà de laquelle une fiche non validée l'est par le système. */
function autoValidationCutoff(now = new Date()) {
  // Recule de 7 jours ouvrés depuis maintenant
  const d = new Date(now);
  let left = AUTO_VALIDATION_DAYS;
  while (left > 0) {
    d.setDate(d.getDate() - 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return d;
}

/**
 * Qui peut contester une évaluation (selon le rôle de l'évaluateur) :
 *  - CQ / Formateur        : seul le référent technique ;
 *  - Référent technique    : le pilote évalué, ou le référent évaluateur lui-même ;
 *  - Superviseur           : le pilote, ou l'encadrement (hors l'évaluateur).
 */
function canContestRole(role, evaluatorRole, isOwn) {
  if (["cq", "formateur"].includes(evaluatorRole)) return role === "referent";
  if (evaluatorRole === "referent") return role === "pilote" || (role === "referent" && !!isOwn);
  if (evaluatorRole === "superviseur") return role === "pilote" || (["management", "superviseur", "referent", "cdp"].includes(role) && !isOwn);
  return false;
}

/**
 * Cycle de modification « du 16 au 15 du mois suivant » : le 16 au matin (00:00),
 * toutes les évaluations faites avant cette date sont verrouillées.
 */
const EDIT_LOCK_DAY = 16;
function isInEditCycle(dateRef, now = new Date()) {
  const d = new Date(dateRef);
  if (!dateRef || Number.isNaN(d.getTime())) return false;
  const shift = now.getDate() >= EDIT_LOCK_DAY ? 0 : -1;
  const start = new Date(now.getFullYear(), now.getMonth() + shift, EDIT_LOCK_DAY);
  const end = new Date(now.getFullYear(), now.getMonth() + shift + 1, EDIT_LOCK_DAY);
  return d >= start && d < end;
}

module.exports = { canContestRole, CONTEST_WINDOW_DAYS, AUTO_VALIDATION_DAYS, addBusinessDays, contestDeadline, autoValidationDate, isContestOpen, autoValidationCutoff, isInEditCycle };

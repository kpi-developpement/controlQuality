/**
 * Fenêtre de modification d'une évaluation : cycle « du 16 au 15 du mois suivant ».
 * Le 16 au matin (00:00), toutes les évaluations faites avant cette date sont verrouillées.
 * Même règle que le backend (utils/businessDays.js -> isInEditCycle, PATCH /scores/:id).
 * L'admin et la réévaluation d'une contestation (CQ) ne sont pas limités (gérés par l'appelant).
 *
 * @param {Date|string|number} dateRef date de référence (score.createdAt)
 * @param {Date} [now]
 * @returns {boolean}
 */
export const EDIT_LOCK_DAY = 16;

export function isInCurrentEditCycle(dateRef, now = new Date()) {
  if (!dateRef) return false;
  const d = new Date(dateRef);
  if (Number.isNaN(d.getTime())) return false;
  const shift = now.getDate() >= EDIT_LOCK_DAY ? 0 : -1;
  const start = new Date(now.getFullYear(), now.getMonth() + shift, EDIT_LOCK_DAY);
  const end = new Date(now.getFullYear(), now.getMonth() + shift + 1, EDIT_LOCK_DAY);
  return d >= start && d < end;
}

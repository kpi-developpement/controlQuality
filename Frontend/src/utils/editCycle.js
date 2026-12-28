/**
 * Fenêtre de modification d'une évaluation : 7 jours après sa création.
 * Même règle que le backend (score.routes.js -> PATCH /scores/:id, EDIT_WINDOW_LOCK).
 * L'admin et la réévaluation d'une contestation (CQ) ne sont pas limités (gérés par l'appelant).
 *
 * @param {Date|string|number} dateRef date de référence (score.createdAt)
 * @returns {boolean}
 */
export const EDIT_WINDOW_HOURS = 7 * 24; // 7 jours

export function isInCurrentEditCycle(dateRef) {
  if (!dateRef) return false;
  const d = new Date(dateRef);
  if (Number.isNaN(d.getTime())) return false;
  return Date.now() - d.getTime() <= EDIT_WINDOW_HOURS * 3600 * 1000;
}

"use strict";
/**
 * Validation automatique (besoins V3) : 7 jours ouvrés après la date d'une évaluation,
 * d'un calibrage ou d'un coaching, la fiche non validée par le pilote passe en « validée par le
 * système ». Ensuite, seul l'admin peut la rectifier (contrôlé dans les routes).
 * Exclus : fiches contestées en cours, calibrages de séance (invisibles des pilotes).
 */
const Score = require("../models/Score");
const Coaching = require("../models/Coaching");
const { autoValidationCutoff } = require("./businessDays");
const { getSetting } = require("./settings");

const SYSTEM_COMMENT = "Validée automatiquement par le système (7 jours ouvrés sans validation de l'agent).";

async function runAutoValidation(now = new Date()) {
  const cutoff = autoValidationCutoff(now);
  const out = { scores: 0, coachings: 0 };
  if (await getSetting("pilotEvaluationValidationEnabled")) {
    // Date de référence : la réévaluation éventuelle, sinon la création de la fiche
    const r = await Score.updateMany(
      {
        pilotValidated: { $ne: true },
        contested: { $ne: true },
        calibrationSession: null,
        $or: [{ reevaluatedAt: null, createdAt: { $lte: cutoff } }, { reevaluatedAt: { $lte: cutoff } }],
      },
      { $set: { pilotValidated: true, pilotValidatedAt: now, validatedBySystem: true, pilotValidationComment: SYSTEM_COMMENT } }
    );
    out.scores = r.modifiedCount || 0;
  }
  const c = await Coaching.updateMany(
    { pilotAcknowledged: { $ne: true }, createdAt: { $lte: cutoff } },
    { $set: { pilotAcknowledged: true, pilotAcknowledgedAt: now, validatedBySystem: true } }
  );
  out.coachings = c.modifiedCount || 0;
  return out;
}

/** Lance la tâche au démarrage puis toutes les heures. */
function scheduleAutoValidation(io) {
  const tick = async () => {
    try {
      const r = await runAutoValidation();
      if (r.scores || r.coachings) {
        console.log(`[auto-validation] ${r.scores} évaluation(s)/calibrage(s) et ${r.coachings} coaching(s) validés par le système.`);
        if (io) { io.emit("scores:changed", { action: "auto-validated" }); io.emit("coaching:changed", { action: "auto-validated" }); }
      }
    } catch (e) {
      console.error("[auto-validation] échec :", e?.message || e);
    }
  };
  setTimeout(tick, 30 * 1000);
  return setInterval(tick, 60 * 60 * 1000);
}

module.exports = { runAutoValidation, scheduleAutoValidation, SYSTEM_COMMENT };

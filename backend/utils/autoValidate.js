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
const AppSetting = require("../models/AppSetting");

/**
 * Non rétroactif : seules les fiches créées à partir de l'activation de la règle sont concernées
 * (date mémorisée au premier passage). AUTO_VALIDATION_SINCE=AAAA-MM-JJ (kcq.env) force une autre date,
 * par exemple une date ancienne pour appliquer la règle à l'historique.
 */
async function validationSince(now) {
  const env = String(process.env.AUTO_VALIDATION_SINCE || "").trim();
  if (env && !Number.isNaN(new Date(env).getTime())) return new Date(env);
  await AppSetting.updateOne({ key: "autoValidationSince" }, { $setOnInsert: { value: now.toISOString() } }, { upsert: true });
  const row = await AppSetting.findOne({ key: "autoValidationSince" }).lean();
  const d = new Date(row?.value || now);
  return Number.isNaN(d.getTime()) ? now : d;
}

const SYSTEM_COMMENT = "Validée automatiquement par le système (7 jours ouvrés sans validation de l'agent).";

async function runAutoValidation(now = new Date()) {
  const cutoff = autoValidationCutoff(now);
  const since = await validationSince(now);
  const out = { scores: 0, coachings: 0 };
  if (await getSetting("pilotEvaluationValidationEnabled")) {
    // Date de référence : la réévaluation éventuelle, sinon la création de la fiche
    const r = await Score.updateMany(
      {
        pilotValidated: { $ne: true },
        contested: { $ne: true },
        calibrationSession: null,
        createdAt: { $gte: since },
        $or: [{ reevaluatedAt: null, createdAt: { $lte: cutoff } }, { reevaluatedAt: { $lte: cutoff } }],
      },
      { $set: { pilotValidated: true, pilotValidatedAt: now, validatedBySystem: true, pilotValidationComment: SYSTEM_COMMENT } }
    );
    out.scores = r.modifiedCount || 0;
  }
  const c = await Coaching.updateMany(
    { pilotAcknowledged: { $ne: true }, createdAt: { $gte: since, $lte: cutoff } },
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

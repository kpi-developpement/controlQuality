const test = require("node:test");
const assert = require("node:assert");
const { addBusinessDays, isContestOpen, autoValidationCutoff, autoValidationDate } = require("../utils/businessDays");

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

test("5 jours ouvrés après un lundi = lundi suivant", () => {
  assert.strictEqual(ymd(addBusinessDays(new Date(2026, 10, 30, 10), 5)), "2026-12-07"); // lun. 30/11 → lun. 07/12
});
test("5 jours ouvrés après un jeudi saute le week-end", () => {
  assert.strictEqual(ymd(addBusinessDays(new Date(2026, 11, 3, 10), 5)), "2026-12-10"); // jeu. 03/12 → jeu. 10/12
});
test("départ un samedi : compte à partir du lundi", () => {
  assert.strictEqual(ymd(addBusinessDays(new Date(2026, 11, 5, 10), 1)), "2026-12-07"); // sam. → lun.
});
test("fenêtre de contestation", () => {
  const evalDate = new Date(2026, 11, 3, 10); // jeudi
  assert.ok(isContestOpen(evalDate, new Date(2026, 11, 10, 9)));
  assert.ok(!isContestOpen(evalDate, new Date(2026, 11, 10, 11)));
});
test("validation automatique : 7 jours ouvrés", () => {
  const created = new Date(2026, 11, 1, 9); // mardi
  assert.strictEqual(ymd(autoValidationDate(created)), "2026-12-10");
  const cutoff = autoValidationCutoff(new Date(2026, 11, 10, 9, 0, 1));
  assert.ok(created <= cutoff, "une fiche du 01/12 est validée le 10/12");
  assert.ok(new Date(2026, 11, 2, 9) > cutoff, "une fiche du 02/12 ne l'est pas encore");
});

test("validation automatique : requête sur les bons critères", async () => {
  const Score = require("../models/Score");
  const Coaching = require("../models/Coaching");
  const settings = require("../utils/settings");
  const calls = [];
  const origS = Score.updateMany, origC = Coaching.updateMany, origG = settings.getSetting;
  Score.updateMany = async (q, u) => { calls.push(["score", q, u]); return { modifiedCount: 2 }; };
  Coaching.updateMany = async (q, u) => { calls.push(["coaching", q, u]); return { modifiedCount: 1 }; };
  settings.getSetting = async () => true;
  const AppSetting = require("../models/AppSetting");
  const origU = AppSetting.updateOne, origF = AppSetting.findOne;
  AppSetting.updateOne = async () => ({});
  AppSetting.findOne = () => ({ lean: async () => ({ value: "2026-11-01T00:00:00.000Z" }) });
  delete require.cache[require.resolve("../utils/autoValidate")];
  const { runAutoValidation } = require("../utils/autoValidate");
  const r = await runAutoValidation(new Date(2026, 11, 10, 9));
  Score.updateMany = origS; Coaching.updateMany = origC; settings.getSetting = origG;
  AppSetting.updateOne = origU; AppSetting.findOne = origF;
  assert.deepStrictEqual(r, { scores: 2, coachings: 1 });
  const [, q, u] = calls[0];
  assert.strictEqual(q.calibrationSession, null);
  assert.strictEqual(q.createdAt.$gte.toISOString(), "2026-11-01T00:00:00.000Z", "non rétroactif");
  assert.deepStrictEqual(q.contested, { $ne: true });
  assert.strictEqual(u.$set.validatedBySystem, true);
  assert.strictEqual(calls[1][2].$set.validatedBySystem, true);
});

test("contestation : qui peut contester selon l'évaluateur", () => {
  const { canContestRole } = require("../utils/businessDays");
  assert.equal(canContestRole("referent", "cq", false), true);
  assert.equal(canContestRole("cdp", "formateur", false), false);
  assert.equal(canContestRole("pilote", "cq", false), false);
  assert.equal(canContestRole("pilote", "referent", false), true);
  assert.equal(canContestRole("referent", "referent", true), true);
  assert.equal(canContestRole("referent", "referent", false), false);
});

test("isInEditCycle : tout se verrouille le 16 au matin", () => {
  const { isInEditCycle } = require("../utils/businessDays");
  const at = (y, m, d, h = 10) => new Date(y, m - 1, d, h);
  assert.equal(isInEditCycle(at(2026, 12, 23), at(2026, 12, 28)), true);
  assert.equal(isInEditCycle(at(2026, 12, 23), at(2027, 1, 15, 23)), true);  // le 15 : encore ouvert
  assert.equal(isInEditCycle(at(2026, 12, 23), at(2027, 1, 16, 0)), false); // le 16 : verrouillé
  assert.equal(isInEditCycle(at(2027, 1, 5), at(2027, 1, 16, 8)), false);
  assert.equal(isInEditCycle(at(2027, 1, 15, 18), at(2027, 1, 16, 8)), false);
  assert.equal(isInEditCycle(at(2027, 1, 16, 9), at(2027, 1, 16, 11)), true);
  assert.equal(isInEditCycle(at(2026, 12, 15), at(2026, 12, 28)), false);
  assert.equal(isInEditCycle(null), false);
});

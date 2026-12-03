// backend/routes/calibrationSessions.routes.js — séances de calibrage en ligne (besoins V3)
//
// L'admin soumet un dossier + une grille à des référents techniques, CQ, formateurs et superviseurs.
// Chaque participant a 24 h pour déposer son calibrage (POST /scores avec calibrationSessionId).
// Avant publication, chacun ne voit que son propre calibrage ; l'admin voit tout et publie.
// Les pilotes ne voient jamais ces calibrages.
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const permit = require("../middleware/roles");
const CalibrationSession = require("../models/CalibrationSession");
const Score = require("../models/Score");
const User = require("../models/User");
const Grid = require("../models/Grid");
const Notification = require("../models/Notification");
const { sendMailLater } = require("../utils/mailer");
const { logAudit } = require("../utils/audit");

const router = express.Router();
router.use(auth);

const PARTICIPANT_ROLES = ["referent", "cq", "formateur", "superviseur"];
const DEFAULT_HOURS = 24;
const isId = (v) => mongoose.Types.ObjectId.isValid(String(v || ""));
const str = (v, max = 200) => String(v === undefined || v === null ? "" : v).trim().slice(0, max);
const me = (req) => String(req.user.id || req.user._id);
const DIR_LABEL = { inbound: "Entrant", outbound: "Sortant" };

router.param("id", (req, res, next, id) => (isId(id) ? next() : res.status(400).json({ message: "Identifiant invalide." })));

async function notify(req, { userIds, title, message, sessionId }) {
  try {
    if (!userIds.length) return;
    const notif = await Notification.create({
      type: "notification", title, message, targetUsers: userIds,
      createdBy: req.user.id || req.user._id, meta: { calibrationSessionId: String(sessionId), view: "calibrations" },
    });
    const io = req.app.get("io");
    if (io) {
      io.emit("notification:new", notif);
      io.emit("calibration-sessions:changed", { id: String(sessionId) });
    }
  } catch (_) { /* une notification manquée ne bloque pas l'action */ }
}

/** Résumé d'une séance pour les listes. */
function summarize(s, scores, viewerId, isAdmin) {
  const mine = scores.find((x) => String(x.evaluator) === viewerId);
  const doneBy = new Set(scores.map((x) => String(x.evaluator)));
  const expired = new Date(s.deadline) < new Date();
  const out = {
    _id: s._id, eps: s.eps, callDate: s.callDate, callTime: s.callTime, callDirection: s.callDirection,
    instructions: s.instructions, deadline: s.deadline, status: s.status, publishedAt: s.publishedAt, createdAt: s.createdAt,
    pilot: s.pilot ? { _id: s.pilot._id, name: s.pilot.name, cell: s.pilot.cell || "" } : null,
    grid: s.gridId ? { _id: s.gridId._id, name: s.gridId.name } : null,
    total: (s.participants || []).length, done: doneBy.size, expired,
    myScoreId: mine ? mine._id : null,
    canSubmit: !isAdmin && s.status === "open" && !expired && !mine && (s.participants || []).some((p) => String(p._id || p) === viewerId),
  };
  if (isAdmin) {
    out.participants = (s.participants || []).map((p) => ({ _id: p._id, name: p.name, role: p.role, done: doneBy.has(String(p._id)) }));
  }
  return out;
}

/** Participants possibles (admin). */
router.get("/participants-options", permit("admin"), async (_req, res) => {
  try {
    const users = await User.find({ role: { $in: PARTICIPANT_ROLES }, active: { $ne: false } }).select("name role cell").sort({ role: 1, name: 1 }).lean();
    res.json(users);
  } catch (e) {
    console.error("GET /calibration-sessions/participants-options", e);
    res.status(500).json({ message: "Chargement des participants impossible." });
  }
});

/** Liste : toutes les séances (admin) ou celles où l'utilisateur participe. */
router.get("/", permit("admin", ...PARTICIPANT_ROLES), async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const viewer = me(req);
    const q = isAdmin ? { status: { $ne: "cancelled" } } : { participants: viewer, status: { $ne: "cancelled" } };
    const sessions = await CalibrationSession.find(q)
      .populate("pilot", "name cell").populate("gridId", "name").populate("participants", "name role")
      .sort({ createdAt: -1 }).limit(200).lean();
    const ids = sessions.map((s) => s._id);
    const scores = ids.length ? await Score.find({ calibrationSession: { $in: ids } }).select("calibrationSession evaluator").lean() : [];
    const by = new Map();
    for (const sc of scores) {
      const k = String(sc.calibrationSession);
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(sc);
    }
    res.json(sessions.map((s) => summarize(s, by.get(String(s._id)) || [], viewer, isAdmin)));
  } catch (e) {
    console.error("GET /calibration-sessions", e);
    res.status(500).json({ message: "Chargement des séances impossible." });
  }
});

/** Création (admin). */
router.post("/", permit("admin"), async (req, res) => {
  try {
    const b = req.body || {};
    const eps = str(b.eps, 120);
    if (!eps) return res.status(400).json({ message: "Le dossier évalué est obligatoire." });
    if (!isId(b.pilotId)) return res.status(400).json({ message: "Choisissez l'agent du dossier." });
    if (!isId(b.gridId)) return res.status(400).json({ message: "Choisissez la grille à utiliser." });
    const [pilot, grid] = await Promise.all([
      User.findOne({ _id: b.pilotId, role: "pilote" }).select("name").lean(),
      Grid.findById(b.gridId).select("name").lean(),
    ]);
    if (!pilot) return res.status(400).json({ message: "Agent introuvable." });
    if (!grid) return res.status(400).json({ message: "Grille introuvable." });
    const ids = [...new Set((Array.isArray(b.participantIds) ? b.participantIds : []).filter(isId).map(String))];
    const participants = ids.length ? await User.find({ _id: { $in: ids }, role: { $in: PARTICIPANT_ROLES }, active: { $ne: false } }).select("name email role").lean() : [];
    if (participants.length < 2) return res.status(400).json({ message: "Sélectionnez au moins deux participants (référents, CQ, formateurs, superviseurs)." });
    const callTime = str(b.callTime, 5);
    if (callTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(callTime)) return res.status(400).json({ message: "Heure de l'appel invalide (HH:MM)." });
    const callDate = b.callDate ? new Date(b.callDate) : null;
    if (callDate && Number.isNaN(callDate.getTime())) return res.status(400).json({ message: "Date de l'appel invalide." });
    const hours = Math.min(168, Math.max(1, Number(b.hours) || DEFAULT_HOURS));
    const session = await CalibrationSession.create({
      eps, pilot: pilot._id, gridId: grid._id, callDate, callTime,
      callDirection: ["inbound", "outbound"].includes(b.callDirection) ? b.callDirection : "",
      instructions: str(b.instructions, 1000),
      participants: participants.map((p) => p._id),
      deadline: new Date(Date.now() + hours * 3600 * 1000),
      createdBy: req.user.id || req.user._id,
    });
    const deadlineTxt = session.deadline.toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    await notify(req, {
      userIds: participants.map((p) => p._id), sessionId: session._id,
      title: "Séance de calibrage",
      message: `🎯 Nouveau calibrage à réaliser : dossier ${eps} (grille ${grid.name}). À valider avant le ${deadlineTxt}.`,
    });
    sendMailLater({
      to: participants.map((p) => p.email),
      subject: `Calibrage à réaliser — dossier ${eps}`,
      title: "Nouvelle séance de calibrage",
      intro: `Un dossier vous est soumis pour calibrage. Vous avez jusqu'au ${deadlineTxt} pour déposer votre évaluation (onglet Calibrages).`,
      rows: [["Dossier évalué", eps], ["Agent", pilot.name], ["Grille", grid.name], ["Sens d'appel", DIR_LABEL[session.callDirection] || ""], ["Échéance", deadlineTxt]],
      cta: "Calibrer le dossier",
    });
    logAudit(req, { action: "CALIBRATION_SESSION_CREATE", targetType: "calibrationSession", targetId: session._id, metadata: { eps, participants: participants.length } }).catch(() => {});
    res.status(201).json(session);
  } catch (e) {
    console.error("POST /calibration-sessions", e);
    res.status(500).json({ message: "Création de la séance impossible." });
  }
});

/** Détail : calibrages déposés (tous pour l'admin ou après publication ; sinon le sien seulement). */
router.get("/:id", permit("admin", ...PARTICIPANT_ROLES), async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const viewer = me(req);
    const s = await CalibrationSession.findById(req.params.id)
      .populate("pilot", "name cell").populate("gridId", "name").populate("participants", "name role").lean();
    if (!s || s.status === "cancelled") return res.status(404).json({ message: "Séance introuvable." });
    const participant = (s.participants || []).some((p) => String(p._id) === viewer);
    if (!isAdmin && !participant) return res.status(403).json({ message: "Vous ne participez pas à cette séance." });
    const all = await Score.find({ calibrationSession: s._id }).populate("evaluator", "name role").sort({ createdAt: 1 }).lean();
    const visible = isAdmin || s.status === "published" ? all : all.filter((x) => String(x.evaluator?._id) === viewer);
    res.json({ ...summarize(s, all.map((x) => ({ ...x, evaluator: x.evaluator?._id })), viewer, isAdmin), scores: visible, hidden: all.length - visible.length });
  } catch (e) {
    console.error("GET /calibration-sessions/:id", e);
    res.status(500).json({ message: "Chargement de la séance impossible." });
  }
});

/** Publication (admin) : rend les calibrages visibles des participants. */
router.post("/:id/publish", permit("admin"), async (req, res) => {
  try {
    const s = await CalibrationSession.findOneAndUpdate(
      { _id: req.params.id, status: "open" },
      { $set: { status: "published", publishedAt: new Date(), publishedBy: req.user.id || req.user._id } },
      { new: true }
    ).lean();
    if (!s) return res.status(409).json({ message: "Séance introuvable ou déjà publiée." });
    await notify(req, {
      userIds: s.participants, sessionId: s._id, title: "Calibrage publié",
      message: `📊 Les résultats de la séance de calibrage du dossier ${s.eps} sont disponibles.`,
    });
    logAudit(req, { action: "CALIBRATION_SESSION_PUBLISH", targetType: "calibrationSession", targetId: s._id }).catch(() => {});
    res.json(s);
  } catch (e) {
    console.error("POST /calibration-sessions/:id/publish", e);
    res.status(500).json({ message: "Publication impossible." });
  }
});

/** Annulation (admin) : la séance disparaît des listes ; les calibrages déposés restent invisibles des pilotes. */
router.delete("/:id", permit("admin"), async (req, res) => {
  try {
    const s = await CalibrationSession.findByIdAndUpdate(req.params.id, { $set: { status: "cancelled" } }, { new: true }).lean();
    if (!s) return res.status(404).json({ message: "Séance introuvable." });
    logAudit(req, { action: "CALIBRATION_SESSION_CANCEL", targetType: "calibrationSession", targetId: s._id }).catch(() => {});
    res.json({ ok: true });
  } catch (e) {
    console.error("DELETE /calibration-sessions/:id", e);
    res.status(500).json({ message: "Annulation impossible." });
  }
});

module.exports = router;

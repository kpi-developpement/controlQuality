"use strict";
/**
 * backend/utils/scope.js — périmètre de visibilité des utilisateurs (contrat Orange).
 *
 * Règles (cahier des besoins §6-7) :
 *  - admin       : tout (inchangé)
 *  - cq, formateur : tout par défaut (inchangé) ; restreignable par l'admin via visibilityScope
 *  - management  : sa cellule (+ projet / contrat s'ils sont renseignés) quand le contrôle
 *                  d'accès est activé ; comportement historique (tout) tant qu'il ne l'est pas
 *  - supervision : sa cellule (+ projet / contrat), toujours appliqué (nouveau rôle)
 *  - pilote      : lui-même
 * Un périmètre explicite (visibilityScope) saisi par l'admin s'applique toujours.
 * Principe : refus par défaut si le profil ne permet pas de déterminer le périmètre.
 */
const mongoose = require("mongoose");
const User = require("../models/User");
const { getSetting } = require("./settings");

// Superviseur et Référent technique : tout leur pôle (activité affectée) ; Chef de projet : tout son contrat
const ROLE_DEFAULT = {
  admin: "all", cq: "all", formateur: "all", pilote: "self", management: "cell", supervision: "cell",
  referent: "pole", superviseur: "pole", cdp: "contract",
};
const LEGACY_DEFAULT = { ...ROLE_DEFAULT, management: "all" };
const DENY = Object.freeze({ _id: { $in: [] } });

const escapeRx = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ACCENTS = { a: "aàâäáã", e: "eéèêë", i: "iîïíì", o: "oôöóòõ", u: "uùûüú", c: "cç", y: "yÿ", n: "nñ" };
function cellRegex(c) {
  // Insensible à la casse, aux accents et aux espaces (début, fin, espaces multiples)
  const base = String(c).trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const body = [...base].map((ch) => {
    if (/\s/.test(ch)) return "\\s+";
    if (ACCENTS[ch]) return `[${ACCENTS[ch]}]`;
    return escapeRx(ch);
  }).join("");
  return new RegExp(`^\\s*${body}\\s*$`, "i");
}
/** Valeur unique ou liste (projets / contrats multiples) → condition Mongo. */
const oneOrIn = (vals) => (vals.length === 1 ? vals[0] : { $in: vals });
function sameOrEmpty(field, value) {
  const v = Array.isArray(value) ? oneOrIn(value) : value;
  return { $or: [{ [field]: v }, { [field]: "" }, { [field]: null }] };
}

/** Le document (cell / project / contract) respecte-t-il le périmètre ? Même règle que le filtre Mongo. */
function matchesScopeFields(scope, doc) {
  if (!scope || scope.unrestricted) return true;
  const d = doc || {};
  const val = (k) => String(d[k] || "").trim();
  const projs = scope.projects || (scope.project ? [scope.project] : []);
  const ctrs = scope.contracts || (scope.contract ? [scope.contract] : []);
  if (scope.mode === "pole") {
    const cells = scope.poleCells || [];
    return cells.length > 0 && cells.some((c) => cellRegex(c).test(String(d.cell || "")));
  }
  if (scope.mode === "cell") {
    if (!scope.cells.length) return false;
    if (!scope.cells.some((c) => cellRegex(c).test(String(d.cell || "")))) return false;
    if (projs.length && val("project") && !projs.includes(val("project"))) return false;
    if (ctrs.length && val("contract") && !ctrs.includes(val("contract"))) return false;
    return true;
  }
  if (scope.mode === "project") {
    if (!projs.length || !projs.includes(val("project"))) return false;
    return !ctrs.length || ctrs.includes(val("contract"));
  }
  if (scope.mode === "contract") return ctrs.length > 0 && ctrs.includes(val("contract"));
  return false;
}

function uniq(arr) {
  return [...new Set((arr || []).map((x) => String(x || "").trim()).filter(Boolean))];
}

/** Calcule le périmètre (pur, testable). */
function computeScope(user, tokenUser, enforced) {
  const role = String((user && user.role) || (tokenUser && tokenUser.role) || "");
  const userId = String((user && user._id) || (tokenUser && (tokenUser.id || tokenUser._id)) || "");
  let mode;
  if (role === "admin") mode = "all";
  else if (user && user.visibilityScope) mode = user.visibilityScope;
  else mode = (enforced ? ROLE_DEFAULT[role] : LEGACY_DEFAULT[role]) || "self";
  // Référent technique : toujours toutes les évaluations des cellules qui lui sont affectées
  // (quel que soit l'évaluateur) — un périmètre par agent (team / self / line) ne le réduit plus.
  if (role === "referent" && ["self", "team", "line"].includes(mode)) mode = "pole";
  return {
    userId,
    role,
    mode,
    unrestricted: mode === "all",
    cells: uniq([user && user.cell, ...((user && user.extraCells) || [])]),
    poles: uniq((user && user.poles) || []),
    project: String((user && user.project) || "").trim(),
    contract: String((user && user.contract) || "").trim(),
    // Besoins V3 : projets / contrats multiples (le premier reste le principal)
    projects: uniq([user && user.project, ...((user && user.extraProjects) || [])]),
    contracts: uniq([user && user.contract, ...((user && user.extraContracts) || [])]),
    editScope: String((user && user.editScope) || ""),
    enforced: !!enforced,
  };
}

/** Filtre Mongo sur la collection users : membres du périmètre. null = sans restriction. */
function userFilterForScope(scope) {
  if (!scope || scope.unrestricted) return null;
  const extra = {};
  const projs = scope.projects || (scope.project ? [scope.project] : []);
  const ctrs = scope.contracts || (scope.contract ? [scope.contract] : []);
  if (projs.length) extra.project = oneOrIn(projs);
  if (ctrs.length) extra.contract = oneOrIn(ctrs);
  switch (scope.mode) {
    case "self":
      return mongoose.Types.ObjectId.isValid(scope.userId) ? { _id: new mongoose.Types.ObjectId(scope.userId) } : DENY;
    case "cell": {
      if (!scope.cells.length) return DENY;
      // Cellule : insensible à la casse et aux espaces superflus (saisies / imports Excel).
      const cellClause = { $or: scope.cells.map((c) => ({ cell: cellRegex(c) })) };
      // Projet / contrat du responsable : on exclut les agents rattachés à un AUTRE projet
      // ou contrat, sans exclure ceux dont le champ n'est pas encore renseigné.
      const and = [cellClause];
      if (projs.length) and.push(sameOrEmpty("project", projs));
      if (ctrs.length) and.push(sameOrEmpty("contract", ctrs));
      return { $and: and };
    }
    case "pole": {
      // Pôle : toutes les cellules des activités affectées
      const cells = scope.poleCells || [];
      if (!cells.length) return DENY;
      return { $or: cells.map((c) => ({ cell: cellRegex(c) })) };
    }
    case "project":
      return projs.length ? { ...extra } : DENY;
    case "contract":
      return ctrs.length ? { contract: oneOrIn(ctrs) } : DENY;
    case "team":
      // Référent technique : pilotes qui lui sont directement affectés
      return mongoose.Types.ObjectId.isValid(scope.userId) ? { referent: new mongoose.Types.ObjectId(scope.userId) } : DENY;
    case "line": {
      // Superviseur : pilotes rattachés à ses référents + pilotes affectés directement + ses référents
      if (!mongoose.Types.ObjectId.isValid(scope.userId)) return DENY;
      const me = new mongoose.Types.ObjectId(scope.userId);
      const leads = (scope.teamLeads || []).map((id) => new mongoose.Types.ObjectId(String(id)));
      return { $or: [{ referent: { $in: leads } }, { superviseur: me }, { _id: { $in: leads } }] };
    }
    default:
      return DENY;
  }
}

/** Filtre Mongo sur les échantillons (champs cell/project/contract du document). */
function sampleFilterForScope(scope) {
  if (!scope || scope.unrestricted) return null;
  if (scope.mode === "team" || scope.mode === "line") return DENY; // périmètres par agent, pas par cellule
  const f = userFilterForScope(scope);
  if (!f || f === DENY || f._id) return DENY;
  return f; // mêmes noms de champs : cell, project, contract
}

/** Cellules du pôle : cellules des activités affectées (à défaut : activités de ses propres cellules). */
async function poleCellsFor(scope) {
  const Cell = require("../models/Cell");
  let poles = scope.poles || [];
  if (!poles.length && scope.cells.length) {
    const own = await Cell.find({ name: { $in: scope.cells } }).select("activity").lean();
    poles = uniq(own.map((c) => c.activity));
  }
  if (!poles.length) return [...scope.cells]; // pas d'activité renseignée : ses cellules
  const q = { activity: { $in: poles } };
  if ((scope.contracts || []).length) q.$or = sameOrEmpty("contract", scope.contracts).$or;
  else if (scope.contract) q.$or = [{ contract: scope.contract }, { contract: "" }, { contract: null }];
  const cells = await Cell.find(q).select("name").lean();
  return uniq([...cells.map((c) => c.name), ...scope.cells]);
}

async function getScope(req) {
  if (req._kcqScope) return req._kcqScope;
  const tokenUser = req.user || {};
  const id = tokenUser.id || tokenUser._id;
  let user = null;
  if (id && mongoose.Types.ObjectId.isValid(String(id))) {
    user = await User.findById(id).select("role cell project contract extraCells extraProjects extraContracts poles visibilityScope editScope active").lean();
  }
  const enforced = await getSetting("accessScopeEnforced");
  req._kcqScope = computeScope(user, tokenUser, enforced);
  if (req._kcqScope.mode === "pole") {
    req._kcqScope.poleCells = await poleCellsFor(req._kcqScope);
  }
  if (req._kcqScope.mode === "line" && user) {
    req._kcqScope.teamLeads = (await User.distinct("_id", { role: "referent", superviseur: user._id })).map(String);
  }
  return req._kcqScope;
}

/** Identifiants des utilisateurs (agents) visibles. null = sans restriction. */
async function visibleUserIds(scope) {
  const f = userFilterForScope(scope);
  if (!f) return null;
  if (f === DENY) return [];
  return User.distinct("_id", f);
}

/** Clause à ajouter dans un $and sur Score / Coaching (champ pilot). null = sans restriction. */
async function pilotScopeClause(scope, field = "pilot") {
  const ids = await visibleUserIds(scope);
  if (ids === null) return null;
  return { [field]: { $in: ids } };
}

/* ------------------------------------------------------------------------------------------
 * Filtres contrat / projet / cellule — UNE seule règle pour toutes les pages
 * (évaluations, calibrages, picking, coaching, tableau de bord, échantillons).
 *  - Rapprochement insensible à la casse, aux accents et aux espaces (« Tisseo », « tisseo ␠ »…).
 *  - Cohérent avec la hiérarchie Contrat → Projet → Cellule → Agent :
 *      cellule : la cellule de l'agent
 *      projet  : le projet de l'agent, ou à défaut celui de sa cellule
 *      contrat : le contrat de l'agent, ou à défaut celui de sa cellule ou de son projet (référentiel)
 * ------------------------------------------------------------------------------------------ */
function csvList(v) {
  const arr = Array.isArray(v) ? v : String(v === undefined || v === null ? "" : v).split(",");
  return [...new Set(arr.map((x) => String(x).trim()).filter(Boolean))].slice(0, 200);
}
// Une seule expression régulière (alternatives) : équivalent à $in + regex, plus simple à exécuter
const anyOf = (vals) => new RegExp(vals.map((v) => `(?:${cellRegex(v).source})`).join("|"), "i");
const EMPTY = { $in: ["", null] };

/** Filtre Mongo sur les utilisateurs (null quand aucun filtre contrat / projet / cellule). */
async function perimeterUserFilter(query = {}) {
  const Cell = require("../models/Cell");
  const Project = require("../models/Project");
  const cells = csvList(query.cell);
  const projects = csvList(query.project);
  const contracts = csvList(query.contract);
  const and = [];
  if (cells.length) and.push({ cell: anyOf(cells) });
  if (projects.length) {
    const projCells = await Cell.distinct("name", { project: anyOf(projects) });
    const or = [{ project: anyOf(projects) }];
    if (projCells.length) or.push({ project: EMPTY, cell: anyOf(projCells) });
    and.push({ $or: or });
  }
  if (contracts.length) {
    const [cCells, cProjects] = await Promise.all([
      Cell.distinct("name", { contract: anyOf(contracts) }),
      Project.distinct("name", { contract: anyOf(contracts) }),
    ]);
    // cellules dont le projet appartient au contrat
    const pCells = cProjects.length ? await Cell.distinct("name", { project: anyOf(cProjects), contract: EMPTY }) : [];
    const or = [{ contract: anyOf(contracts) }];
    const viaCells = [...new Set([...cCells, ...pCells])];
    if (viaCells.length) or.push({ contract: EMPTY, cell: anyOf(viaCells) });
    if (cProjects.length) or.push({ contract: EMPTY, project: anyOf(cProjects) });
    and.push({ $or: or });
  }
  if (!and.length) return null;
  return and.length === 1 ? and[0] : { $and: and };
}

/** Identifiants des agents correspondant aux filtres (null = pas de filtre). */
async function perimeterUserIds(query = {}) {
  const f = await perimeterUserFilter(query);
  return f ? User.distinct("_id", f) : null;
}

/** Clause directe sur des documents qui portent eux-mêmes cell / project / contract (échantillons…). */
function perimeterDocClause(query = {}) {
  const and = [];
  for (const k of ["cell", "project", "contract"]) {
    const vals = csvList(query[k]);
    if (vals.length) and.push({ [k]: anyOf(vals) });
  }
  return and.length ? { $and: and } : null;
}

/** Ajoute une clause dans q.$and sans écraser l'existant. */
function andClause(q, clause) {
  if (!clause) return q;
  q.$and = [...(q.$and || []), clause];
  return q;
}

/** Vérifie qu'un agent (id) appartient au périmètre. */
async function isPilotInScope(scope, pilotId) {
  if (!scope || scope.unrestricted) return true;
  const f = userFilterForScope(scope);
  if (!f || f === DENY || !pilotId || !mongoose.Types.ObjectId.isValid(String(pilotId))) return false;
  const found = await User.exists({ $and: [{ _id: pilotId }, f] });
  return !!found;
}

module.exports = { csvList, perimeterUserFilter, perimeterUserIds, perimeterDocClause, ROLE_DEFAULT, LEGACY_DEFAULT, DENY, computeScope, userFilterForScope, matchesScopeFields, sampleFilterForScope, getScope, visibleUserIds, pilotScopeClause, andClause, isPilotInScope };

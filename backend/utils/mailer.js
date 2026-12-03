"use strict";
/**
 * backend/utils/mailer.js — notifications par e-mail (besoins V3).
 *
 * Configuration (fichier ~/kcq.env) :
 *   SMTP_HOST, SMTP_PORT (587), SMTP_SECURE (true pour 465), SMTP_USER, SMTP_PASS,
 *   MAIL_FROM (ex. "Kyntus CQ <cq@kyntus.com>"), APP_URL (lien dans les e-mails)
 * Sans SMTP_HOST, aucun e-mail n'est envoyé (l'application fonctionne normalement).
 * Les envois sont asynchrones : une erreur SMTP ne bloque jamais l'action de l'utilisateur.
 */
let transporter = null;
let warned = false;

function isConfigured() {
  return !!String(process.env.SMTP_HOST || "").trim();
}

function getTransporter() {
  if (!isConfigured()) return null;
  if (!transporter) {
    const nodemailer = require("nodemailer");
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: String(process.env.SMTP_SECURE || (port === 465 ? "true" : "false")).toLowerCase() === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" } : undefined,
      tls: String(process.env.SMTP_TLS_REJECT_UNAUTHORIZED || "true").toLowerCase() === "false" ? { rejectUnauthorized: false } : undefined,
    });
  }
  return transporter;
}

const esc = (v) => String(v === undefined || v === null ? "" : v)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Gabarit HTML commun (sobre, compatible clients mail). */
function layout({ title, intro, rows = [], cta }) {
  const appUrl = String(process.env.APP_URL || "").trim();
  const lines = rows.filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#5d6b88;font-size:13px;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#0b1736;font-size:14px;font-weight:600">${esc(v)}</td></tr>`).join("");
  const button = appUrl ? `<p style="margin:24px 0 0"><a href="${esc(appUrl)}" style="background:#2456e6;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;font-size:14px">${esc(cta || "Ouvrir Kyntus CQ")}</a></p>` : "";
  return `<!doctype html><html><body style="margin:0;background:#f2f6fd;font-family:Segoe UI,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;border:1px solid #dbe3f3">
<tr><td style="background:#0b1736;padding:16px 24px;color:#fff;font-weight:700;font-size:15px">Kyntus · Contrôle qualité</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 8px;font-size:19px;color:#0b1736">${esc(title)}</h1>
<p style="margin:0 0 16px;color:#1b2540;font-size:14px;line-height:1.5">${esc(intro)}</p>
<table cellpadding="0" cellspacing="0">${lines}</table>${button}
</td></tr>
<tr><td style="padding:12px 24px;background:#f7f9fe;color:#8a96b0;font-size:11px">Message automatique, merci de ne pas y répondre.</td></tr>
</table></td></tr></table></body></html>`;
}

/**
 * Envoie un e-mail sans jamais lever d'erreur (retourne true si envoyé).
 * @param {{to:string|string[], subject:string, title:string, intro:string, rows?:Array<[string,any]>, cta?:string}} m
 */
async function sendMail(m) {
  try {
    const t = getTransporter();
    const to = (Array.isArray(m.to) ? m.to : [m.to]).map((x) => String(x || "").trim()).filter((x) => /@/.test(x));
    if (!t || !to.length) {
      if (!t && !warned) { warned = true; console.log("[mail] SMTP non configuré (SMTP_HOST) : e-mails désactivés."); }
      return false;
    }
    const text = `${m.title}\n\n${m.intro}\n\n${(m.rows || []).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${k} : ${v}`).join("\n")}`;
    await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: to.join(", "), subject: m.subject, text, html: layout(m) });
    return true;
  } catch (e) {
    console.error("[mail] échec d'envoi :", e?.message || e);
    return false;
  }
}

/** Envoi « tire et oublie » : n'attend pas la réponse SMTP. */
function sendMailLater(m) {
  setImmediate(() => { sendMail(m); });
}

module.exports = { isConfigured, sendMail, sendMailLater, layout };

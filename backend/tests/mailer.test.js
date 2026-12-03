const test = require("node:test");
const assert = require("node:assert");

test("mailer : aucun envoi sans SMTP_HOST", async () => {
  delete process.env.SMTP_HOST;
  delete require.cache[require.resolve("../utils/mailer")];
  const { sendMail } = require("../utils/mailer");
  assert.strictEqual(await sendMail({ to: "a@b.c", subject: "s", title: "t", intro: "i" }), false);
});

test("mailer : message HTML + texte, valeurs échappées", async () => {
  process.env.SMTP_HOST = "smtp.test.local";
  process.env.MAIL_FROM = "Kyntus CQ <cq@test.local>";
  const nodemailer = require("nodemailer");
  const orig = nodemailer.createTransport;
  let sent = null;
  nodemailer.createTransport = () => ({ sendMail: async (m) => { sent = m; return {}; } });
  delete require.cache[require.resolve("../utils/mailer")];
  const { sendMail } = require("../utils/mailer");
  const ok = await sendMail({ to: ["agent@test.local", "pas-un-mail"], subject: "Nouvelle évaluation", title: "Nouvelle évaluation", intro: "Bonjour <b>Sara</b>", rows: [["Score", "85.0 %"], ["Vide", ""]] });
  nodemailer.createTransport = orig;
  delete process.env.SMTP_HOST;
  assert.strictEqual(ok, true);
  assert.strictEqual(sent.to, "agent@test.local");
  assert.match(sent.html, /Bonjour &lt;b&gt;Sara&lt;\/b&gt;/);
  assert.match(sent.text, /Score : 85.0 %/);
  assert.doesNotMatch(sent.text, /Vide/);
});

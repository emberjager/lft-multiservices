/**
 * LFT Multi-Services · réception des formulaires du site (devis et demande de rappel).
 *
 * À installer une seule fois sur le compte Google de Fab (lftmultiservices@gmail.com) :
 * voir la marche à suivre dans le README du site, partie « Formulaires ».
 *
 * Ce que fait le script, à chaque demande envoyée depuis le site :
 *  1. un email à Fab avec toutes les réponses et les photos en pièces jointes ;
 *     « Répondre » dans Gmail répond directement au client s'il a laissé son email ;
 *  2. un accusé de réception au client, s'il a laissé son email.
 */

const DESTINATAIRE = "lftmultiservices@gmail.com";
const NOM = "LFT Multi-Services";
const TELEPHONE = "07 69 53 92 15";
const MAX_PHOTOS = 5;
const MAX_DEMANDES_PAR_HEURE = 30; // protection contre les robots

function doPost(e) {
  const json = !!(e && e.postData && String(e.postData.type).indexOf("text/plain") === 0);
  try {
    let champs = [], fichiers = [];
    if (json) {
      const d = JSON.parse(e.postData.contents);
      champs = Array.isArray(d.champs) ? d.champs : [];
      fichiers = Array.isArray(d.fichiers) ? d.fichiers : [];
    } else if (e && e.parameter) {
      champs = Object.keys(e.parameter).map((k) => [k, e.parameter[k]]);
    }
    const val = (k) => { const c = champs.find((x) => x[0] === k); return c ? String(c[1]).trim() : ""; };

    if (val("_honey")) return reponse(json, true, val("_next")); // robot : on fait semblant d'accepter
    if (!val("Nom") || !val("Téléphone")) return reponse(json, false, "", "Nom et téléphone obligatoires.");
    if (!quota()) return reponse(json, false, "", "Trop de demandes, réessayez plus tard.");

    const visibles = champs.filter((c) => c[0] && c[0][0] !== "_" && String(c[1]).trim() !== "");
    const sujet = (val("_subject") || "Demande depuis le site") + " · " + val("Nom");
    const lignes = visibles.map((c) =>
      '<tr><th style="text-align:left;vertical-align:top;padding:6px 12px 6px 0;color:#555;white-space:nowrap">' + html(c[0]) +
      '</th><td style="padding:6px 0">' + html(c[1]).replace(/\n/g, "<br>") + "</td></tr>").join("");
    const photos = fichiers.slice(0, MAX_PHOTOS).map((f, i) =>
      Utilities.newBlob(Utilities.base64Decode(String(f.data || "")), f.type || "image/jpeg", nomFichier(f.name, i)));
    const tel = val("Téléphone").replace(/[^0-9+]/g, "");
    const email = val("email");
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const corps =
      '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222">' +
      '<h2 style="margin:0 0 12px">' + html(val("_subject") || "Demande depuis le site") + "</h2>" +
      '<table style="border-collapse:collapse">' + lignes + "</table>" +
      (photos.length ? "<p>" + photos.length + " photo(s) en pièce jointe.</p>" : "") +
      '<p style="margin-top:18px"><a href="tel:' + html(tel) + '">Appeler ' + html(val("Nom")) + "</a>" +
      (emailOk ? " · « Répondre » écrit directement au client." : "") + "</p></div>";
    const texte = visibles.map((c) => c[0] + " : " + c[1]).join("\n");

    const mail = { to: DESTINATAIRE, subject: sujet, htmlBody: corps, body: texte, name: "Site " + NOM, attachments: photos };
    if (emailOk) mail.replyTo = email;
    MailApp.sendEmail(mail);

    if (emailOk && val("_autoresponse")) {
      const en = val("Langue") === "Anglais";
      MailApp.sendEmail({
        to: email,
        subject: en ? "Your request · " + NOM : "Votre demande · " + NOM,
        body: val("_autoresponse") + "\n\n" + NOM + "\n" + TELEPHONE,
        name: NOM,
        replyTo: DESTINATAIRE,
      });
    }
    return reponse(json, true, val("_next"));
  } catch (err) {
    console.error(err);
    return reponse(json, false, "", "Erreur : " + err);
  }
}

/** Ouvrir l'adresse du script dans un navigateur affiche « OK » : il est bien en service. */
function doGet() {
  return ContentService.createTextOutput("OK · formulaire " + NOM);
}

/** À lancer une fois depuis l'éditeur : donne l'autorisation d'envoyer des emails et envoie un email de test. */
function test() {
  MailApp.sendEmail(DESTINATAIRE, "Test du formulaire du site " + NOM,
    "Si vous lisez cet email, le script est autorisé à envoyer les demandes du site.\n" +
    "Emails restants aujourd'hui : " + MailApp.getRemainingDailyQuota());
}

function reponse(json, ok, suite, message) {
  if (json) {
    return ContentService.createTextOutput(JSON.stringify({ ok: ok, message: message || "" }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  // Envoi sans JavaScript (rare) : une petite page avec un lien de retour vers le site.
  const lien = /^https?:\/\//.test(suite || "") ? suite : "";
  return HtmlService.createHtmlOutput(
    '<div style="font-family:Arial,sans-serif;max-width:520px;margin:40px auto;font-size:17px">' +
    (ok ? "<h2>Merci, votre demande est bien envoyée.</h2>" : "<h2>L'envoi n'a pas abouti.</h2><p>" + html(message) + "</p>") +
    "<p>Vous pouvez aussi appeler le " + TELEPHONE + ".</p>" +
    (lien ? '<p><a href="' + html(lien) + '" target="_top">Retour au site</a></p>' : "") + "</div>");
}

function quota() {
  const cache = CacheService.getScriptCache();
  const cle = "n" + Math.floor(Date.now() / 3600000);
  const n = Number(cache.get(cle) || 0) + 1;
  cache.put(cle, String(n), 3700);
  return n <= MAX_DEMANDES_PAR_HEURE;
}

function nomFichier(n, i) {
  let s = String(n || "").replace(/[^\w.\- ]+/g, "").replace(/^[.\s]+/, "").slice(0, 60);
  if (!/\.(jpe?g|png|webp|heic)$/i.test(s)) s = (s.replace(/\.[^.]*$/, "") || "photo-" + (i + 1)) + ".jpg";
  return s;
}

function html(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/**
 * LFT Multi-Services · réception des formulaires du site (devis et demande de rappel).
 *
 * À installer une seule fois sur le compte Google de Fab (lftmultiservices@gmail.com) :
 * voir la marche à suivre dans le README du site, partie « Formulaires ».
 *
 * Ce que fait le script, à chaque demande envoyée depuis le site :
 *  1. une ligne dans le tableau Google Sheets « Demandes du site LFT » (créé tout seul),
 *     avec une colonne Statut que Fab met à jour : c'est son suivi des clients ;
 *  2. un email à Fab avec toutes les réponses et les photos en pièces jointes ;
 *     « Répondre » dans Gmail répond directement au client s'il a laissé son email ;
 *  3. un accusé de réception au client, s'il a laissé son email.
 *
 * Et chaque matin vers 10 h : quand une demande est passée au statut « Terminé »,
 * le client reçoit une seule fois un email de remerciement avec le lien pour laisser un avis
 * (lien à coller dans l'onglet « Réglages » du tableau).
 */

const DESTINATAIRE = "lftmultiservices@gmail.com";
const NOM = "LFT Multi-Services";
const TELEPHONE = "07 69 53 92 15";
const MAX_PHOTOS = 5;
const MAX_DEMANDES_PAR_HEURE = 30; // protection contre les robots

const CLASSEUR_NOM = "Demandes du site LFT";
const STATUTS = ["Nouveau", "Rappelé", "Visite prévue", "Devis envoyé", "Accepté", "Terminé", "Sans suite"];
const COULEURS = { "Nouveau": "#fde68a", "Visite prévue": "#e9d5ff", "Devis envoyé": "#bfdbfe", "Accepté": "#bbf7d0", "Terminé": "#e5e7eb", "Sans suite": "#fecaca" };
const COLONNES = ["Reçue le", "Statut", "Type", "Nom", "Téléphone", "Email", "Commune", "Travaux", "Description",
  "Autres infos", "Photos", "Langue", "Notes", "Avis demandé le"];
const DANS_COLONNES = ["Nom", "Téléphone", "email", "Commune", "Travaux", "Description", "Langue"];
const MESSAGE_AVIS_FR = "Bonjour {nom},\n\nMerci de nous avoir fait confiance pour vos travaux. " +
  "Si vous en êtes satisfait, votre avis nous aiderait beaucoup : cela prend une minute.\n\n{lien}\n\nMerci et à bientôt,";
const MESSAGE_AVIS_EN = "Hello {nom},\n\nThank you for trusting us with your project. " +
  "If you are happy with the work, a short review would help us a lot: it only takes a minute.\n\n{lien}\n\nThank you,";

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
    const emailOk = emailValide(email);

    let tableau = "";
    try { tableau = noter(val, visibles, photos.length); } catch (err) { console.error("Tableau : " + err); }

    const corps =
      '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222">' +
      '<h2 style="margin:0 0 12px">' + html(val("_subject") || "Demande depuis le site") + "</h2>" +
      '<table style="border-collapse:collapse">' + lignes + "</table>" +
      (photos.length ? "<p>" + photos.length + " photo(s) en pièce jointe.</p>" : "") +
      '<p style="margin-top:18px"><a href="tel:' + html(tel) + '">Appeler ' + html(val("Nom")) + "</a>" +
      (emailOk ? " · « Répondre » écrit directement au client." : "") + "</p>" +
      (tableau ? '<p style="color:#555">Ajoutée au <a href="' + html(tableau) + '">tableau des demandes</a>.</p>' : "") + "</div>";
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

/**
 * À lancer depuis l'éditeur à l'installation et après chaque mise à jour du script :
 * donne les autorisations, crée le tableau des demandes s'il n'existe pas,
 * programme la demande d'avis du matin et envoie un email de test.
 */
function installer() {
  const ss = classeur();
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === "demanderLesAvis")
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("demanderLesAvis").timeBased().everyDays(1).atHour(10).create();
  MailApp.sendEmail({
    to: DESTINATAIRE,
    subject: "Test du formulaire du site " + NOM,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px">' +
      "<p>Le script est installé et autorisé.</p>" +
      '<p>Le tableau des demandes : <a href="' + html(ss.getUrl()) + '">' + html(CLASSEUR_NOM) + "</a>. " +
      "Ajoutez-le à l'écran d'accueil de votre téléphone (application Google Sheets).</p>" +
      "<p>Emails restants aujourd'hui : " + MailApp.getRemainingDailyQuota() + "</p></div>",
    name: "Site " + NOM,
  });
}

/** Chaque matin : remerciement + lien d'avis pour les demandes passées à « Terminé » (une seule fois par client). */
function demanderLesAvis() {
  const ss = classeur();
  const r = reglages(ss);
  if (!/^https?:\/\//.test(r.lien) || !/^oui/i.test(r.actif)) return;
  const f = ss.getSheetByName("Demandes");
  const n = f.getLastRow();
  if (n < 2) return;
  const v = f.getRange(1, 1, n, f.getLastColumn()).getValues();
  const c = colonnes(v[0]);
  if (c["Statut"] < 0 || c["Email"] < 0 || c["Avis demandé le"] < 0) return;
  let envois = 0;
  for (let i = 1; i < v.length && envois < 20; i++) {
    const l = v[i];
    const email = String(l[c["Email"]]).trim();
    if (l[c["Statut"]] !== "Terminé" || l[c["Avis demandé le"]] || !emailValide(email)) continue;
    const en = c["Langue"] >= 0 && l[c["Langue"]] === "Anglais";
    const nom = c["Nom"] >= 0 ? String(l[c["Nom"]]).trim() : "";
    const modele = (en ? r.message_en : r.message_fr) || (en ? MESSAGE_AVIS_EN : MESSAGE_AVIS_FR);
    MailApp.sendEmail({
      to: email,
      subject: en ? "Thank you · " + NOM : "Merci · " + NOM,
      body: modele.replace(/\{nom\}/g, nom).replace(/\{lien\}/g, r.lien) + "\n" + NOM + "\n" + TELEPHONE,
      name: NOM,
      replyTo: DESTINATAIRE,
    });
    f.getRange(i + 1, c["Avis demandé le"] + 1).setValue(new Date());
    envois++;
  }
}

/** Le tableau des demandes : retrouvé grâce à son identifiant, ou créé la première fois. */
function classeur() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("CLASSEUR_ID");
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (err) { console.error("Tableau introuvable, création d'un nouveau : " + err); }
  }
  const ss = SpreadsheetApp.create(CLASSEUR_NOM);
  const f = ss.getSheets()[0].setName("Demandes");
  f.getRange(1, 1, 1, COLONNES.length).setValues([COLONNES])
    .setFontWeight("bold").setBackground("#2b2f33").setFontColor("#ffffff");
  f.setFrozenRows(1);
  [130, 110, 70, 150, 120, 190, 120, 200, 320, 260, 110, 80, 220, 120].forEach((w, i) => f.setColumnWidth(i + 1, w));
  f.getRange(1, 9, f.getMaxRows(), 2).setWrap(true);
  f.setConditionalFormatRules(Object.keys(COULEURS).map((s) => SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo(s).setBackground(COULEURS[s]).setRanges([f.getRange("B:B")]).build()));

  const g = ss.insertSheet("Réglages");
  g.getRange(1, 1, 5, 2).setValues([
    ["Réglage", "Valeur"],
    ["Lien pour laisser un avis (Google ou AlloVoisins)", ""],
    ["Demander un avis aux clients « Terminé » (Oui / Non)", "Oui"],
    ["Message de demande d'avis (français) · {nom} et {lien} sont remplacés", MESSAGE_AVIS_FR],
    ["Message de demande d'avis (anglais)", MESSAGE_AVIS_EN],
  ]);
  g.getRange(1, 1, 1, 2).setFontWeight("bold").setBackground("#2b2f33").setFontColor("#ffffff");
  g.setColumnWidth(1, 330).setColumnWidth(2, 520);
  g.getRange(1, 1, 5, 2).setWrap(true).setVerticalAlignment("top");
  props.setProperty("CLASSEUR_ID", ss.getId());
  return ss;
}

/** Ajoute la demande en haut du tableau (la plus récente en premier). Renvoie l'adresse du tableau. */
function noter(val, visibles, nbPhotos) {
  const verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    const ss = classeur();
    const f = ss.getSheetByName("Demandes");
    const entete = f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0];
    const c = colonnes(entete);
    const valeurs = {
      "Reçue le": new Date(),
      "Statut": "Nouveau",
      "Type": /rappel/i.test(val("_subject")) ? "Rappel" : "Devis",
      "Nom": val("Nom"), "Téléphone": val("Téléphone"), "Email": val("email"), "Commune": val("Commune"),
      "Travaux": val("Travaux"), "Description": val("Description"),
      "Autres infos": visibles.filter((x) => DANS_COLONNES.indexOf(x[0]) < 0).map((x) => x[0] + " : " + x[1]).join("\n"),
      "Photos": nbPhotos ? nbPhotos + " (dans l'email)" : "",
      "Langue": val("Langue") || "Français",
    };
    const ligne = entete.map((h) => (h in valeurs ? texte(valeurs[h]) : ""));
    f.insertRowBefore(2);
    const r = f.getRange(2, 1, 1, entete.length);
    r.setFontWeight("normal").setBackground(null).setFontColor(null).setNumberFormat("General");
    r.setValues([ligne]);
    if (c["Reçue le"] >= 0) f.getRange(2, c["Reçue le"] + 1).setNumberFormat("dd/mm/yyyy hh:mm");
    if (c["Statut"] >= 0) {
      f.getRange(2, c["Statut"] + 1).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(STATUTS, true).setAllowInvalid(true).build());
    }
    return ss.getUrl();
  } finally {
    verrou.releaseLock();
  }
}

function reglages(ss) {
  const g = ss.getSheetByName("Réglages");
  const v = g ? g.getRange(1, 1, Math.max(g.getLastRow(), 1), 2).getValues() : [];
  const cherche = (debut) => { const l = v.find((x) => String(x[0]).indexOf(debut) === 0); return l ? String(l[1]).trim() : ""; };
  return {
    lien: cherche("Lien pour laisser un avis"),
    actif: cherche("Demander un avis"),
    message_fr: cherche("Message de demande d'avis (français)"),
    message_en: cherche("Message de demande d'avis (anglais)"),
  };
}

function colonnes(entete) {
  const c = {};
  COLONNES.forEach((h) => (c[h] = entete.indexOf(h)));
  return c;
}

/**
 * Une valeur venant du site reste du texte : jamais lue comme une formule (=…),
 * et un numéro comme 0612345678 garde son 0. L'apostrophe ajoutée devant n'est pas affichée.
 */
function texte(v) {
  if (v instanceof Date) return v;
  const s = String(v == null ? "" : v);
  return /^[=+\-@0-9]/.test(s) ? "'" + s : s;
}

function emailValide(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s));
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

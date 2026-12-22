/**
 * LFT Multi-Services · Mon espace pro : les demandes du site, sur téléphone ou ordinateur.
 *
 * C'est un projet Apps Script À PART du formulaire, déployé avec l'accès « Moi uniquement » :
 * seul le compte Google de Fab peut l'ouvrir. Le bouton « Se connecter » de la page Mon espace pro du site mène ici. Marche à suivre : README du site, partie « Mon espace pro ».
 *
 * Ce que l'on peut y faire : voir les demandes (les plus récentes en haut), les filtrer par statut,
 * chercher un nom ou une commune, changer le statut, écrire des notes, appeler, écrire sur WhatsApp
 * ou par email. Tout est enregistré dans le tableau « Demandes du site LFT ».
 */

// Adresse du tableau « Demandes du site LFT » (ouvrez-le et copiez l'adresse du navigateur).
const TABLEAU = "https://docs.google.com/spreadsheets/d/1dUSnlQL_Ij3s__qf8a7_ZmfHewidB-g0Mlvh4Dqmrws/edit";

const TOLTECK = "https://tolteck.app/";
const SITE = "https://emberjager.github.io/lft-multiservices/";
// « Mes outils », en bas de l'espace : [titre, description, adresse]. Laissez l'adresse vide pour masquer la tuile.
const LIENS = [
  ["Tableau des demandes", "Toutes les demandes, dans Google Sheets", TABLEAU],
  ["Agenda", "Rendez-vous et visites de chantier", "https://calendar.google.com/"],
  ["Emails", "Les demandes du site arrivent ici", "https://mail.google.com/"],
  ["Tolteck", "Devis et factures", TOLTECK],
  ["Fiche Google", "Avis, horaires, photos sur Google Maps", "https://business.google.com/"],
  ["Carte avis (QR code)", "À montrer au client en fin de chantier", ""], // quand le lien d'avis sera prêt : SITE + "avis/carte/"
  ["Modifier le site", "Textes, réalisations, avis (GitHub)", "https://github.com/emberjager/lft-multiservices/tree/main/src"],
  ["Voir le site", "Comme le voient les clients", SITE],
];

const STATUTS = ["Nouveau", "Rappelé", "Visite prévue", "Devis envoyé", "Accepté", "Terminé", "Sans suite"];
const CHAMPS = ["Reçue le", "Statut", "Type", "Nom", "Téléphone", "Email", "Commune", "Travaux", "Description",
  "Autres infos", "Photos", "Langue", "Notes", "Avis demandé le"];

function doGet() {
  const reglages = { statuts: STATUTS, tolteck: TOLTECK, liens: LIENS.filter((l) => /^https?:\/\//.test(l[2])), pret: !!TABLEAU };
  return HtmlService.createHtmlOutput(PAGE.replace("/*REGLAGES*/null", JSON.stringify(reglages).replace(/</g, "\\u003c")))
    .setTitle("Mon espace pro · LFT Multi-Services")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

/** Toutes les demandes, la plus récente en premier. */
function lister() {
  const f = feuille();
  const v = f.getDataRange().getValues();
  if (v.length < 2) return [];
  const c = colonnes(v[0]);
  return v.slice(1).filter((l) => l[c["Nom"]] !== "" || l[c["Téléphone"]] !== "").map((l) => {
    const d = {};
    CHAMPS.forEach((h) => {
      const x = c[h] >= 0 ? l[c[h]] : "";
      d[h] = x instanceof Date ? x.getTime() : String(x);
    });
    d.id = identifiant(l, c);
    return d;
  });
}

/** Change le statut ou les notes d'une demande. Renvoie false si la demande n'est plus dans le tableau. */
function modifier(id, champ, valeur) {
  if (champ !== "Statut" && champ !== "Notes") throw new Error("Champ non modifiable");
  valeur = String(valeur).slice(0, 5000);
  if (champ === "Statut" && STATUTS.indexOf(valeur) < 0) throw new Error("Statut inconnu");
  if (/^[=+\-@]/.test(valeur)) valeur = "'" + valeur;
  const verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    const f = feuille();
    const v = f.getDataRange().getValues();
    const c = colonnes(v[0]);
    if (c[champ] < 0) throw new Error("Colonne « " + champ + " » introuvable");
    for (let i = 1; i < v.length; i++) {
      if (identifiant(v[i], c) === id) {
        f.getRange(i + 1, c[champ] + 1).setValue(valeur);
        return true;
      }
    }
    return false;
  } finally {
    verrou.releaseLock();
  }
}

function feuille() {
  if (!TABLEAU) throw new Error("Collez l'adresse du tableau dans TABLEAU, en haut du script.");
  const f = SpreadsheetApp.openByUrl(TABLEAU).getSheetByName("Demandes");
  if (!f) throw new Error("Onglet « Demandes » introuvable dans le tableau.");
  return f;
}

function colonnes(entete) {
  const c = {};
  CHAMPS.forEach((h) => (c[h] = entete.indexOf(h)));
  return c;
}

/** Une demande est reconnue par son heure d'arrivée, son nom et son téléphone (les lignes se décalent). */
function identifiant(l, c) {
  const d = c["Reçue le"] >= 0 ? l[c["Reçue le"]] : "";
  return [d instanceof Date ? d.getTime() : String(d), l[c["Nom"]], l[c["Téléphone"]]].join("|");
}

const PAGE = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><base target="_top">
<style>
*{box-sizing:border-box}body{margin:0;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f4f4f2;color:#1f2326}
header{position:sticky;top:0;z-index:2;background:#2b2f33;color:#fff;padding:14px 16px 12px}
h1{margin:0 0 10px;font-size:21px;display:flex;justify-content:space-between;align-items:center;gap:10px}
h1 small{font-weight:400;font-size:13px;color:#b9c0c6}
#maj{background:none;border:1px solid #6b7379;color:#fff;border-radius:6px;padding:6px 10px;font:inherit;font-size:14px;cursor:pointer}
#q{width:100%;padding:11px 12px;border-radius:6px;border:0;font:inherit;font-size:16px}
.filtres{display:flex;gap:8px;overflow-x:auto;padding:12px 16px;scrollbar-width:none}
.filtres button{flex:none;border:1px solid #c9ccce;background:#fff;border-radius:999px;padding:7px 13px;font:inherit;font-size:14px;cursor:pointer;color:#1f2326}
.filtres button[aria-pressed=true]{background:#1474c4;border-color:#1474c4;color:#fff}
main{padding:0 16px 24px;max-width:860px;margin:0 auto}
.vide{text-align:center;color:#5c636a;padding:40px 10px}
.carte{background:#fff;border:1px solid #dfe1e2;border-left:5px solid #c9ccce;border-radius:8px;padding:14px 14px 12px;margin:0 0 12px}
.carte h2{margin:0;font-size:19px}
.meta{color:#5c636a;font-size:14px;margin:2px 0 8px}
.carte p{margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.carte .lib{color:#5c636a;font-size:13px;text-transform:uppercase;letter-spacing:.04em;display:block}
.actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.actions a{flex:1 1 auto;text-align:center;text-decoration:none;font-weight:600;font-size:15px;padding:10px 12px;border-radius:6px;background:#1474c4;color:#fff;min-width:96px}
.actions a.wa{background:#1d7f43}.actions a.ml,.actions a.pl{background:#fff;color:#1f2326;border:1px solid #c9ccce}
.tol{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}
.tol button{font:inherit;font-size:15px;font-weight:600;padding:9px 12px;border-radius:6px;border:1px solid #c9ccce;background:#fff;cursor:pointer;color:#1f2326}
.tol a{font-size:14px;color:#1474c4}
.tol .ok{min-height:0}
.copie{width:100%;min-height:120px;font-size:14px;margin-top:6px}
label.st{display:block;font-size:13px;color:#5c636a;margin-top:6px}
select,textarea{width:100%;font:inherit;font-size:16px;padding:9px 10px;border:1px solid #c9ccce;border-radius:6px;background:#fff}
textarea{min-height:60px;resize:vertical}
.ok{font-size:13px;color:#1d7f43;min-height:18px}.ko{color:#b42318}
.outils{max-width:860px;margin:0 auto;padding:8px 16px 30px}
.outils h2{font-size:18px;margin:10px 0 10px}
.liens{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.liens a{display:block;background:#fff;border:1px solid #dfe1e2;border-left:4px solid #1e8fe0;border-radius:6px;padding:12px 14px;text-decoration:none;color:#1f2326}
.liens b{display:block;font-size:16px}.liens span{display:block;color:#5c636a;font-size:14px;margin-top:2px}
.sortie{display:inline-block;margin-top:16px;color:#5c636a;font-size:14px}
.erreur{background:#fdecea;color:#7a1d14;border-radius:8px;padding:14px;margin:16px}
</style></head><body>
<header><h1><span>Mon espace pro <small>LFT Multi-Services</small></span><button id="maj" type="button">Actualiser</button></h1>
<input id="q" type="search" placeholder="Chercher un nom, une commune, un numéro…" autocomplete="off"></header>
<nav class="filtres" id="filtres" aria-label="Filtrer par statut"></nav>
<main id="liste"><p class="vide">Chargement…</p></main>
<section class="outils"><h2>Mes outils</h2><nav class="liens" id="liens" aria-label="Mes outils"></nav>
<a class="sortie" href="https://accounts.google.com/Logout">Se déconnecter (ordinateur partagé)</a></section>
<script>
var R=/*REGLAGES*/null;
var COUL={"Nouveau":"#f2b705","Rappelé":"#8a6d3b","Visite prévue":"#7c3aed","Devis envoyé":"#1474c4","Accepté":"#1d7f43","Terminé":"#9aa0a6","Sans suite":"#b42318"};
var EN_COURS=["Nouveau","Rappelé","Visite prévue","Devis envoyé","Accepté"];
var demandes=[],filtre="En cours";
function el(t,a,txt){var e=document.createElement(t);for(var k in a||{})e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e}
function tel(s){return String(s).replace(/[^0-9+]/g,"")}
function wa(s){var t=tel(s);if(t[0]==="+")return t.slice(1);if(t[0]==="0")return "33"+t.slice(1);return t}
function date(ms){var d=new Date(Number(ms));return isNaN(d)?"":d.toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"})+" à "+d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}
function erreur(e){document.getElementById("liste").innerHTML="";var p=el("div",{class:"erreur"},"Impossible de lire le tableau : "+(e&&e.message||e));document.getElementById("liste").appendChild(p)}
function charger(){var b=document.getElementById("maj");b.disabled=true;b.textContent="…";
  google.script.run.withSuccessHandler(function(l){demandes=l;b.disabled=false;b.textContent="Actualiser";afficher()})
  .withFailureHandler(function(e){b.disabled=false;b.textContent="Actualiser";erreur(e)}).lister()}
function compte(s){return demandes.filter(function(d){return s==="Tout"||(s==="En cours"?EN_COURS.indexOf(d.Statut)>=0:d.Statut===s)}).length}
function filtres(){var n=document.getElementById("filtres");n.innerHTML="";
  ["En cours","Tout"].concat(R.statuts).forEach(function(s){var c=compte(s);if(!c&&["En cours","Tout","Nouveau"].indexOf(s)<0)return;
    var b=el("button",{type:"button","aria-pressed":String(s===filtre)},s+" ("+c+")");b.onclick=function(){filtre=s;afficher()};n.appendChild(b)})}
function afficher(){filtres();var q=document.getElementById("q").value.trim().toLowerCase();var m=document.getElementById("liste");m.innerHTML="";
  var l=demandes.filter(function(d){return filtre==="Tout"||(filtre==="En cours"?EN_COURS.indexOf(d.Statut)>=0:d.Statut===filtre)})
   .filter(function(d){return !q||[d.Nom,d.Commune,d["Téléphone"],d.Email,d.Travaux,d.Description,d.Notes].join(" ").toLowerCase().indexOf(q)>=0});
  if(!l.length){m.appendChild(el("p",{class:"vide"},demandes.length?"Aucune demande ici.":"Aucune demande pour l'instant."));return}
  l.forEach(function(d){m.appendChild(carte(d))})}
function bloc(c,lib,val){if(!val)return;var p=el("p");p.appendChild(el("span",{class:"lib"},lib));p.appendChild(document.createTextNode(val));c.appendChild(p)}
function carte(d){var c=el("article",{class:"carte"});c.style.borderLeftColor=COUL[d.Statut]||"#c9ccce";
  c.appendChild(el("h2",{},d.Nom||"(sans nom)"));
  c.appendChild(el("div",{class:"meta"},[d.Type,d.Commune,date(d["Reçue le"]),d.Langue==="Anglais"?"🇬🇧 anglophone":""].filter(Boolean).join(" · ")));
  bloc(c,"Travaux",d.Travaux);bloc(c,"Description",d.Description);bloc(c,"Autres infos",d["Autres infos"]);bloc(c,"Photos",d.Photos);
  var a=el("div",{class:"actions"});
  if(d["Téléphone"]){a.appendChild(el("a",{href:"tel:"+tel(d["Téléphone"])},"Appeler "+d["Téléphone"]));a.appendChild(el("a",{class:"wa",href:"https://wa.me/"+wa(d["Téléphone"]),target:"_blank",rel:"noopener"},"WhatsApp"))}
  if(d.Email)a.appendChild(el("a",{class:"ml",href:"mailto:"+d.Email},"Email"));
  if(d.Commune)a.appendChild(el("a",{class:"pl",href:"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(d.Commune+", Var"),target:"_blank",rel:"noopener"},"Plan"));
  c.appendChild(a);
  var tb=el("div",{class:"tol"}),bt=el("button",{type:"button"},"Copier pour Tolteck"),msg=el("span",{class:"ok"});
  bt.onclick=function(){copier(pourTolteck(d),msg,tb)};tb.appendChild(bt);tb.appendChild(msg);c.appendChild(tb);
  var ok=el("div",{class:"ok"});
  var lb=el("label",{class:"st"},"Statut");var s=el("select");R.statuts.forEach(function(x){var o=el("option",{},x);if(x===d.Statut)o.selected=true;s.appendChild(o)});
  if(R.statuts.indexOf(d.Statut)<0){var o=el("option",{},d.Statut||"—");o.selected=true;s.insertBefore(o,s.firstChild)}
  s.onchange=function(){enregistrer(d,"Statut",s.value,ok,function(){d.Statut=s.value;c.style.borderLeftColor=COUL[d.Statut]||"#c9ccce";filtres()})};
  lb.appendChild(s);c.appendChild(lb);
  var ln=el("label",{class:"st"},"Notes");var t=el("textarea",{rows:"2",placeholder:"ex. devis envoyé le 12, rappeler lundi"});t.value=d.Notes||"";
  t.onchange=function(){enregistrer(d,"Notes",t.value,ok,function(){d.Notes=t.value})};ln.appendChild(t);c.appendChild(ln);
  if(d["Avis demandé le"])c.appendChild(el("div",{class:"meta"},"Avis demandé le "+date(d["Avis demandé le"])));
  c.appendChild(ok);return c}
function pourTolteck(d){return [["Nom",d.Nom],["Téléphone",d["Téléphone"]],["Email",d.Email],["Commune",d.Commune],["Travaux",d.Travaux],["Description",d.Description],["Autres infos",d["Autres infos"]],["Demande du site",date(d["Reçue le"])]]
  .filter(function(x){return x[1]}).map(function(x){return x[0]+" : "+x[1]}).join("\\n")}
function copier(txt,msg,box){function fait(){msg.className="ok";msg.textContent="Copié ✓ ";if(R.tolteck){var l=el("a",{href:R.tolteck,target:"_blank",rel:"noopener"},"Ouvrir Tolteck et coller");msg.appendChild(l)}}
  function secours(){var t=document.createElement("textarea");t.value=txt;t.setAttribute("readonly","");t.style.position="fixed";t.style.opacity="0";document.body.appendChild(t);t.select();var ok=false;try{ok=document.execCommand("copy")}catch(e){}document.body.removeChild(t);
    if(ok)return fait();var v=box.querySelector(".copie");if(!v){v=el("textarea",{class:"copie",readonly:""});box.appendChild(v)}v.value=txt;v.focus();v.select();msg.className="ok";msg.textContent="Sélectionné : appuyez longuement puis « Copier »."}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(fait,secours);else secours()}
function enregistrer(d,champ,val,ok,fait){ok.className="ok";ok.textContent="Enregistrement…";
  google.script.run.withSuccessHandler(function(r){if(r){fait();ok.textContent="Enregistré ✓";setTimeout(function(){ok.textContent=""},2500)}else{ok.className="ok ko";ok.textContent="Demande introuvable : actualisez la page."}})
  .withFailureHandler(function(e){ok.className="ok ko";ok.textContent="Pas enregistré : "+(e&&e.message||e)}).modifier(d.id,champ,val)}
document.getElementById("q").oninput=afficher;document.getElementById("maj").onclick=charger;
var L=document.getElementById("liens");R.liens.forEach(function(x){var a=el("a",{href:x[2],target:"_blank",rel:"noopener"});a.appendChild(el("b",{},x[0]));a.appendChild(el("span",{},x[1]));L.appendChild(a)});
if(!R.pret)erreur("collez l'adresse du tableau dans TABLEAU, en haut du script, puis déployez une nouvelle version.");else charger();
</script></body></html>`;

# Site de LFT Multi-Services

Site vitrine en français et en anglais : accueil, services, réalisations, devis, contact, à propos, avis, zone, questions fréquentes, conseils, mentions légales.

## Modifier le site sans toucher au code

Tout le contenu courant se trouve dans le dossier `src/_data/`. On peut modifier ces fichiers directement sur github.com (crayon ✏️ en haut du fichier, puis « Commit changes »). Le site se met à jour tout seul en 1 à 2 minutes.

| Je veux changer… | Fichier |
|---|---|
| Téléphone, email, horaires, délai de réponse, communes, note des avis (vide = pas de note affichée), lien de rendez-vous, liens d'avis | `src/_data/site.json` |
| Les services et leurs descriptions | `src/_data/services.json` |
| Les photos de chantiers | `src/_data/realisations.json` + la photo dans `src/assets/img/` |
| Les questions fréquentes | `src/_data/faq.json` |
| Les conseils (actualités) | `src/_data/conseils.json` |
| Les menus, boutons, titres de pages, engagements | `src/_data/t.json` |

Chaque texte existe en deux versions : `"fr": "…"` et `"en": "…"`. Pensez à modifier les deux.

Attention aux guillemets et aux virgules : si une virgule manque, la mise en ligne échoue et l'ancien site reste en place. Dans l'onglet « Actions » de GitHub, une croix rouge le signale.

### Ajouter une réalisation

1. Réduisez la photo à environ 1 200 px de large, puis déposez-la dans `src/assets/img/` (par exemple `terrasse-cotignac.jpg`).
2. Dans `src/_data/realisations.json`, copiez un bloc et changez-le :
   ```json
   { "titre": { "fr": "Terrasse à Cotignac", "en": "Terrace in Cotignac" },
     "univers": "exterieur", "photo": "terrasse-cotignac", "accueil": true,
     "detail": { "fr": "Dallage en pierre", "en": "Stone paving" } },
   ```
   - `univers` prend l'une de ces valeurs : `interieur`, `exterieur`, `gros-oeuvre` ou `depannage`.
   - Pour un avant / après, remplacez `"photo"` par `"avant": "nom-photo-avant", "apres": "nom-photo-apres"`.
   - `"accueil": true` affiche aussi la réalisation sur la page d'accueil.

### Ajouter un avis client (avec l'accord du client)

Dans `src/_data/site.json`, partie `avis`, ajoutez une ligne dans `temoignages` :
```json
"temoignages": [
  { "nom": "Marie D.", "commune": "Carcès", "texte": { "fr": "Travail propre et rapide.", "en": "Clean and quick work." } }
]
```
La note (`"note"`, `"note_num"`) ne s'affiche que si elle est remplie : n'indiquez qu'une note vérifiable (fiche Google), avec son lien.

## À compléter avant d'annoncer le site

- [ ] `site.json` → `legal.gerant` : prénom et nom du gérant (obligatoire dans les mentions légales).
- [ ] `site.json` → `legal.adresse` : adresse postale de l'entreprise.
- [ ] `site.json` → `legal.mediateur` : médiateur de la consommation. Il est obligatoire pour un artisan qui travaille pour des particuliers, et la Chambre de métiers peut vous en indiquer un.
- [ ] Photo du gérant : déposer `src/assets/img/gerant.jpg`, puis dans `src/pages/apropos.njk` remplacer `logo.jpg` par `gerant.jpg`.
- [ ] Assurance décennale, une fois signée : `legal.assurance_decennale`, par exemple `"Compagnie X, contrat n° …, valable en France"`.
- [x] Formulaires : script Google installé (22/12/2026).
- [ ] Mettre à jour le script pour le tableau des demandes (voir « Mettre à jour le script »).
- [ ] Rendez-vous en ligne : créer l'agenda de réservation (voir « Rendez-vous en ligne »).
- [ ] Avis Google : créer la fiche Google Business, puis renseigner le lien (voir « Avis Google »).

## Formulaires : installer le script Google (une seule fois, environ 10 minutes)

Les demandes de devis et de rappel arrivent par email dans le Gmail de Fab, photos en pièces jointes. Elles passent par un petit script Google installé sur **son** compte : c'est gratuit, et il peut envoyer environ 100 emails par jour.

En attendant que le script soit installé, le site utilise FormSubmit : c'est plus lent, et au tout premier envoi il faut confirmer un email d'activation.

1. Connectez-vous à Google avec **lftmultiservices@gmail.com**, puis ouvrez **script.google.com** et cliquez sur **Nouveau projet**.
2. Effacez le contenu affiché, puis collez tout le fichier `outils/google-formulaire/Code.gs`.
3. Renommez le projet en haut à gauche (par exemple « Formulaires site LFT »), puis enregistrez (icône disquette).
4. Dans la liste en haut, choisissez la fonction **installer**, puis cliquez sur **Exécuter**.
5. Google demande une autorisation :
   - Cliquez sur **Examiner les autorisations**, puis choisissez le compte.
   - Un écran indique « Google n'a pas validé cette application ». C'est normal, puisque c'est votre propre script. Cliquez sur **Paramètres avancés**, puis sur **Accéder à Formulaires site LFT (non sécurisé)**.
   - Cliquez sur **Autoriser**.
   - Un email « Test du formulaire » arrive dans le Gmail.
6. Cliquez sur **Déployer → Nouveau déploiement**, puis sur la roue dentée, et choisissez **Application Web** :
   - Exécuter en tant que : **Moi**
   - Qui peut accéder : **Tout le monde**

   Cliquez sur **Déployer**, puis copiez l'**URL de l'application Web**. Elle se termine par `/exec`.
7. Collez cette adresse dans `src/_data/site.json`, à la ligne `"formulaire_google": "…"`. Le site bascule tout seul sur le script.

Pour vérifier que le script est en service, ouvrez son adresse dans un navigateur : la page doit afficher « OK ».

Pour modifier le script plus tard, faites **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version**. L'adresse ne change pas.

## Mettre à jour le script (tableau des demandes et demandes d'avis)

La nouvelle version du script `outils/google-formulaire/Code.gs` ajoute :
- **un tableau Google Sheets « Demandes du site LFT »**, créé tout seul dans le Drive de Fab. Chaque demande du site y arrive en haut, avec une colonne **Statut** : Nouveau, Rappelé, Visite prévue, Devis envoyé, Accepté, Terminé, Sans suite. La colonne **Notes** est libre. On peut l'ouvrir sur téléphone avec l'application Google Sheets ;
- **la demande d'avis automatique** : quand une ligne passe à **Terminé** et que le client a laissé son email, il reçoit le lendemain vers 10 h un email de remerciement avec le lien pour laisser un avis. Il ne le reçoit qu'une fois, et la date d'envoi est notée dans « Avis demandé le ». Si vous changez d'avis avant 10 h, il suffit de remettre l'ancien statut.

Pour l'installer, sur le compte de Fab :
1. Sur **script.google.com**, ouvrez le projet du formulaire. Remplacez tout le code par le nouveau `Code.gs`, puis enregistrez.
2. En haut, choisissez la fonction **installer**, puis cliquez sur **Exécuter**. Google redemande l'autorisation, car le script a maintenant besoin de Google Sheets et d'une tâche programmée : **Paramètres avancés → Accéder à… → Autoriser**.
3. Un email « Test du formulaire » arrive avec le lien du tableau.
4. Cliquez sur **Déployer → Gérer les déploiements**, puis sur le crayon ✏️. Dans **Version**, choisissez **Nouvelle version**, puis cliquez sur **Déployer**. L'adresse `/exec` ne change pas et le site n'a rien à modifier.

Dans le tableau, l'onglet **Réglages** contient :
- le lien pour laisser un avis. Tant qu'il est vide, aucune demande d'avis ne part ;
- l'interrupteur Oui / Non ;
- les messages en français et en anglais. `{nom}` et `{lien}` y sont remplacés automatiquement.

Ne renommez pas les titres des colonnes. Vous pouvez en revanche ajouter des colonnes ou les déplacer.

## Rendez-vous en ligne (agenda de réservation Google)

Le client choisit lui-même un créneau de visite. Le rendez-vous s'ajoute à l'agenda Google de Fab, et le client reçoit une confirmation par email.

1. Sur le compte de Fab, ouvrez **calendar.google.com**, puis cliquez sur **Créer → Agenda de réservation**.
2. Réglez l'agenda :
   - Titre : « Visite de chantier (devis gratuit) ».
   - Durée : par exemple 1 h.
   - Disponibilités : les jours et heures où Fab peut se déplacer.
   - Dans les paramètres des rendez-vous réservés : du temps libre entre deux rendez-vous, pour la route, et un délai minimal avant un rendez-vous, par exemple 24 h.
   - Lieu : « Chez le client ».
3. Dans **Formulaire de réservation**, ajoutez si possible les champs **Téléphone** et **Adresse du chantier**. Avec un compte Gmail gratuit, certaines options sont réservées à la version payante : la page du site demande de toute façon au client d'indiquer ces informations.
4. Enregistrez, puis cliquez sur **Partager → Site Web intégré** et copiez seulement l'adresse qui suit `src="` (elle contient `/appointments/schedules/`).
5. Collez-la dans `src/_data/site.json`, à la ligne `"rendez_vous": "…"`. Le site ajoute alors tout seul :
   - la page « Prendre rendez-vous » ;
   - un lien dans le menu ;
   - un encadré sur la page Contact ;
   - un bouton sur la page « Merci ».

Tant que la ligne est vide, rien de tout cela n'apparaît.

## Avis Google

1. Créez la fiche **Google Business Profile** (business.google.com) avec le compte de Fab. Choisissez une zone desservie sans afficher d'adresse. Google envoie un code de validation.
2. Dans la fiche, cliquez sur **Demander des avis** et copiez le lien (il commence par `https://g.page/r/…`).
3. Collez ce lien :
   - dans `src/_data/site.json`, à la ligne `"lien_google": "…"` de la partie `avis`. La page Avis affiche alors un bouton « Laisser un avis Google » et un QR code ;
   - dans l'onglet **Réglages** du tableau des demandes, pour les emails automatiques.
4. Une **carte avis** est créée à l'adresse `…/avis/carte/`. Elle affiche un grand QR code à montrer au client en fin de chantier. Ouvrez-la sur le téléphone de Fab et ajoutez-la à l'écran d'accueil. On peut aussi l'imprimer. Elle n'apparaît ni dans le menu ni dans Google.

Sans lien Google, la page et la carte utilisent le lien AlloVoisins (`"lien"`), s'il est rempli.

## Mon espace pro (réservé au compte Google de Fab)

Une page privée pour suivre les demandes : filtres par statut, recherche, statut et notes modifiables, boutons Appeler / WhatsApp / Email / Plan. Elle lit et écrit dans le tableau « Demandes du site LFT ». Seul le compte Google de Fab peut l'ouvrir.

1. Connecté avec le compte de Fab, aller sur https://script.google.com → **Nouveau projet**, le nommer « Mon espace pro ».
2. Tout effacer dans `Code.gs` et coller le contenu de `outils/espace-pro/Code.gs`.
3. Ouvrir le tableau « Demandes du site LFT », copier son adresse et la coller entre les guillemets de `const TABLEAU = "";`. Enregistrer.
4. **Déployer → Nouveau déploiement** → type **Application Web** → Exécuter en tant que : **Moi** → Qui a accès : **Moi uniquement** (important : c'est ce qui garde les données privées) → Déployer, puis autoriser.
5. Ouvrir l'adresse donnée sur le téléphone de Fab et l'ajouter à l'écran d'accueil (Chrome : ⋮ → Ajouter à l'écran d'accueil ; iPhone : Partager → Sur l'écran d'accueil).

Après une modification du script : Déployer → Gérer les déploiements → ✏️ → Version : **Nouvelle version** → Déployer. L'adresse ne change pas.

## Mettre en ligne sur GitHub (une seule fois)

1. Créez un dépôt sur github.com, par exemple `lft-multiservices`, puis envoyez-y ce dossier `site/`.
2. Dans le dépôt, ouvrez **Settings → Pages → Source**, choisissez **GitHub Actions**.
3. Le site est alors en ligne à l'adresse `https://<compte>.github.io/lft-multiservices/`.

### Quand le nom de domaine lft-multiservices.fr sera acheté

1. Dans **Settings → Pages → Custom domain**, saisissez `lft-multiservices.fr`.
2. Chez le vendeur du domaine, ajoutez les enregistrements DNS que GitHub indique :
   - 4 enregistrements `A` pointant vers les adresses de GitHub Pages ;
   - un `CNAME` pour `www`.
3. Cochez **Enforce HTTPS**. Les liens du site s'adaptent tout seuls.

## Pour travailler sur l'ordinateur

```
npm install
npm start        # aperçu sur http://localhost:8080, se met à jour à chaque modification
npm run build    # construit le site dans _site/
```

## Plus tard

Espace client, signature et acompte en ligne, notifications par SMS ou WhatsApp. Les devis et les factures passent par Tolteck. Le site pourra renvoyer vers les devis Tolteck plutôt que de refaire ces outils.

## Application mobile (site installable)

Le site s'installe comme une application, sans passer par un store : icône LFT, plein écran, pages déjà vues lisibles hors ligne.

- **Android / ordinateur** : menu ☰ → « Installer l'application » (ou le menu du navigateur → Installer).
- **iPhone / iPad** : dans Safari, Partager → « Sur l'écran d'accueil ». Le bouton du menu ☰ montre la marche à suivre.
- Fichiers : `src/manifest.njk` (nom, couleurs, raccourcis), `src/sw.njk` (hors ligne), `src/pages/hors-ligne.njk`, icônes `src/assets/img/icon-*.png`.
- Les mises à jour du site arrivent toutes seules dans l'application : rien à republier.

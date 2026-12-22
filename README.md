# Site de LFT Multi-Services

Site vitrine en français et en anglais : accueil, services, réalisations, devis, contact, à propos, avis, zone, questions fréquentes, conseils, mentions légales.

## Modifier le site sans toucher au code

Tout le contenu courant se trouve dans le dossier `src/_data/`. On peut modifier ces fichiers directement sur github.com (crayon ✏️ en haut du fichier, puis « Commit changes »). Le site se met à jour tout seul en 1 à 2 minutes.

| Je veux changer… | Fichier |
|---|---|
| Téléphone, email, horaires, délai de réponse, communes, note AlloVoisins | `src/_data/site.json` |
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
Indiquez aussi le lien du profil AlloVoisins dans `"lien"`.

## À compléter avant d'annoncer le site

- [ ] `site.json` → `legal.gerant` : prénom et nom du gérant (obligatoire dans les mentions légales).
- [ ] `site.json` → `legal.adresse` : adresse postale de l'entreprise.
- [ ] `site.json` → `legal.mediateur` : médiateur de la consommation. Il est obligatoire pour un artisan qui travaille pour des particuliers, et la Chambre de métiers peut vous en indiquer un.
- [ ] `site.json` → `avis.lien` : lien vers le profil AlloVoisins.
- [ ] Photo du gérant : déposer `src/assets/img/gerant.jpg`, puis dans `src/pages/apropos.njk` remplacer `logo.jpg` par `gerant.jpg`.
- [ ] Assurance décennale, une fois signée : `legal.assurance_decennale`, par exemple `"Compagnie X, contrat n° …, valable en France"`.
- [ ] Formulaire : au tout premier envoi, FormSubmit envoie un email d'activation à lftmultiservices@gmail.com. Il faut cliquer sur le lien, sinon les demandes n'arrivent pas.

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

## Étape 2 (plus tard)

Espace client, prise de rendez-vous en ligne, signature, acompte, notifications par SMS ou WhatsApp, traduction des messages. Les devis et les factures passent par Tolteck. Le site pourra renvoyer vers les devis Tolteck plutôt que de refaire ces outils.

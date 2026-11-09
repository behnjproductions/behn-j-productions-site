# Behn J. Productions — Site premium

Site vitrine cinématographique de Behn J. Productions.

## Développement

```bash
npm install
npm run dev
```

## Production

```bash
npm run build
```

Identité visuelle : rouge `#9F1204`, jaune-orange `#FFB604`, titres Anton et textes Alice.

## HTML public et indexation

`npm run build` compile le client, puis rend les sept pages publiques à partir
 des mêmes composants et métadonnées que le client (`src/routes.jsx`). Le contenu,
le titre, la description et l’URL canonique sont donc présents dans la réponse
HTML initiale. React active ensuite les interactions côté navigateur. Les
paramètres du formulaire et de la boutique sont toujours lus côté client.

Le build produit `dist/client/{services,systemes-ia,realisations,boutique,contact,a-propos}.html`,
la page d’accueil, `404.html` et le sitemap. Les pages statiques existantes
`/bureau/` et `/editeur/` sont également incluses au sitemap ; leurs pages de
remerciement restent exclues et conservent leur directive noindex. Les galeries privées et l’administration
conservent leur entrée séparée et ne figurent pas dans le sitemap. Le fichier
`public/_redirects` garde le relais API et les galeries avant les routes publiques
et le dernier recours 404. Le Worker utilise les pages HTML correspondantes ;
son mode assets ne doit pas être `single-page-application`.

Vérification : `npm run build`, `npm run test:sites`, puis `npm run test:seo`.
Pour Netlify, vérifier que le build configuré lance bien **npm run build** et
publie **dist/client**. Ne pas déployer seulement la sortie de `vite build`.
Avant un déploiement, vérifier aussi les règles de routage externes du domaine,
les applications supplémentaires et le formulaire Netlify en prévisualisation.
Les tests locaux ne remplacent pas une vérification sur l’hébergement réel.

Disponibilités confirmées le 9 novembre 2026 : du lundi au samedi uniquement
sur rendez-vous ; dimanche fermé. Aucun horaire d’ouverture ou de fermeture
n’est inventé dans les données structurées.

Vérification en lecture seule le 9 novembre 2026 : le journal du déploiement
Netlify `6aee81978874d12e024346a5` (commit `5300366`) confirme
`npm run build`, la publication depuis `dist/client`, le formulaire
`project-contact` et le traitement des règles de redirection. Ces observations
portent sur le dernier déploiement publié ; aucune configuration distante
n’a été modifiée et aucun nouveau déploiement n’a été lancé.

## Vérification Bing préparée

Le domaine a été ajouté à Bing Webmaster Tools le 9 novembre 2026 dans le
compte personnel confirmé. Bing affiche « Vérification en attente ».
La balise officielle `msvalidate.01` fournie par ce compte est préparée dans
`index.html` et conservée dans le HTML généré. Elle n'est pas encore en
production : après autorisation et publication, terminer la vérification dans
Bing. Aucun changement DNS, import de Search Console ou accord supplémentaire
n'a été effectué.

Revue du sitemap : `/bureau/` et `/editeur/` sont les pages commerciales
publiques existantes (description, prix et bouton d'achat Stripe, sans contrôle
d'accès ni directive noindex). Leurs sous-pages de livraison après achat ne
sont jamais énumérées au sitemap ; leur noindex est conservé. Les fichiers de
livraison et les liens d'achat restent inchangés.

La revue a également corrigé les entrées directes des fichiers HTML générés
(ex. `/services.html`) pour qu'elles conservent la page publique au démarrage
de React. `tests/serveur-netlify.mjs` suit désormais les réécritures du build,
sert les index des répertoires et conserve les statuts 404 et les réponses HEAD.
Validation : build réussi, 38 tests automatisés réussis et 22 contrôles HTTP
locaux GET/HEAD (pages publiques, produits, galerie/admin, adresse inconnue et
fichier absent). Le backend distant et les paiements n'ont pas été sollicités.

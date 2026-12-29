# Behn J. Productions · Webstudio et Netlify

Cette version remplace les neuf pages de présentation par l’export de Webstudio. Elle conserve les adresses sur behnjproductions.ca, les liens de paiement, la réception du formulaire par Netlify et le service de galeries de Cloudflare. Aucune modification des DNS de Wix n’est nécessaire.

## Publication

Le bouton Publish de Webstudio met à jour la version de consultation sur wstd.io. Cette opération ne remplace pas le site de production de Netlify. La version de référence de ce dossier est indiquée dans `webstudio/version.json`.

Pour les mises à jour suivantes, exporter la version approuvée de Webstudio dans une copie de travail privée avec le modèle `ssg`. Après la compilation de cet export, dans le dépôt du site, exécuter

```sh
npm run webstudio:import -- /chemin/vers/export/dist/client
npm run build
node --test tests/*.test.mjs
```

L’importateur utilise uniquement les neuf corps de page, les animations, la feuille de style et les polices locales. Ne pas ajouter de lien privé, de dossier .webstudio ou de données de session au dépôt. Les composants actuels sont des images, des liens et des blocs HTML. Toute introduction d’un composant dynamique de Webstudio ou d’un nouveau fichier doit être vérifiée avant publication. Les métadonnées, les URL canoniques et le plan du site sont ceux du projet existant. Mettre à jour ces données dans le projet lorsque le contenu ou les tarifs changent.

Netlify doit conserver la commande `npm run build` et le dossier `dist/client`. Seuls les neuf documents publics sont remplacés. Le dossier `assets/bjp-webstudio` contient les nouvelles ressources. Le formulaire utilise le nom `project-contact` et l’envoi existant sur le même domaine. Le fichier `public/_redirects` assure le relais des galeries et de leur administration. Conserver les pages de livraison sous les deux répertoires de produits.

## Avant de basculer

- Vérifier la prévisualisation Netlify, les neuf pages, l’affichage mobile et les photos. Contrôler la détection de `project-contact` dans Netlify et la destination existante. Une réception réelle nécessite un essai autorisé.
- Vérifier les galeries et l’administration avec un compte de test autorisé. La commande de vérification locale utilise des données simulées.
- Vérifier les deux liens Stripe sans déclencher de paiement. Le déploiement de la vitrine ne doit modifier ni les paramètres de Stripe ni les livraisons.
- Vérifier le dernier déploiement publié et le dernier commit de production avant de fusionner. Publier uniquement après validation.

## Retour à la version précédente

Pour une restauration immédiate, rétablir le dernier déploiement fonctionnel dans Netlify. Pour recompiler l’ancien site avec cette branche, utiliser `BJP_CLASSIC=1 npm run build`. La commande habituelle reprend la nouvelle version à la compilation suivante. Aucun changement de DNS, de base de données ou de contenu des galeries n’est requis.

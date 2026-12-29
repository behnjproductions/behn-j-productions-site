# Publication de Behn J. Productions

Dans Webstudio, ouvrir le projet **Behn J. Productions** et choisir **Publish** sur le domaine existant `behn-j-productions-u7e6o.wstd.io`. Les sauvegardes dans l’éditeur restent des brouillons. Conserver le domaine existant et les neuf adresses de la vitrine.

## Fonctionnement

- [GitHub Actions](https://github.com/behnjproductions/behn-j-productions-site/actions/workflows/webstudio.yml) vérifie les publications toutes les dix minutes, même si le Mac est éteint. L’exécution peut prendre du retard. Pour vérifier tout de suite, choisir **Run workflow** sur **main**.
- Le client Webstudio vérifie le projet, le domaine, la version et la réussite de la publication. Il télécharge exclusivement cette version avec `sync --buildId`. Le lien de lecture est conservé dans le secret Actions `WEBSTUDIO_BJP_READER`. Ne jamais verser ce lien, la configuration privée ou les données brutes de l’éditeur dans ce dépôt public.
- Seuls les contenus des neuf pages du dossier `webstudio/`, leur feuille de style, leur version et les médias nécessaires peuvent être mis à jour. Les nouveaux médias utilisent des noms dérivés de leur contenu. Utiliser JPG, PNG, WebP, GIF ou AVIF pour les photos. Le script refuse notamment les nouveaux SVG et le code actif modifié. Les nouvelles pages et les changements de scripts, de composants dynamiques ou de paiement nécessitent une révision.
- Deux compilations comparent les autres fichiers octet par octet. Les tests vérifient le formulaire `project-contact`, les liens de paiement, les routes des galeries, l’administration et les pages de livraison. Tout échec avant l’enregistrement laisse la vitrine précédente en place.
- GitHub enregistre la mise à jour sur `main`. Netlify conserve la commande `npm run build` et le dossier `dist/client`. Le contrôle final vérifie la version publique des neuf pages, les entrées /galerie et /admin et les liens Stripe sans envoyer de formulaire ni procéder à un paiement. En cas d’échec à cette dernière étape, vérifier le déploiement Netlify. La vérification ne rétablit pas automatiquement une ancienne version.
- Aucun accès à Cloudflare, à Stripe ou aux données des clients n’est nécessaire à ce flux. Le DNS et le fichier `public/_redirects` restent en place.

## Entretien et reprise

- Pour suspendre les publications, créer la variable GitHub Actions `WEBSTUDIO_PAUSE` avec la valeur `1` et attendre la fin de toute exécution en cours. Pour reprendre, retirer la variable.
- Après [60 jours sans activité du dépôt public](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), GitHub peut désactiver le calendrier. Dans Actions, sélectionner le flux et utiliser **Enable workflow**, puis **Run workflow**.
- Si le lien de lecture est révoqué, le remplacer par un lien Viewer avec API du même projet. Conserver les droits d’édition et de publication désactivés.
- Pour revenir en arrière, suspendre le flux, restaurer le dernier déploiement valide dans Netlify, puis corriger la page dans Webstudio et publier une nouvelle version avant de réactiver le flux. Une publication plus ancienne est ignorée. Après des modifications automatiques, mettre à jour la copie locale depuis GitHub avant de travailler sur le code.

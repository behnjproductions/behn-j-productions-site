// Contenu du site v3 (décembre 2026). Les images vivent dans /public/assets/v3/.
export const IMG = (name) => `/assets/v3/${name}.webp`;

export const CLIENTS = [
  ['itum', 'Innu Takuaikan Uashat mak Mani-utenam'],
  ['septiles', 'Ville de Sept-Îles'],
  ['uqac', 'UQAC'],
  ['riotinto', 'Rio Tinto'],
  ['chevrolet', 'Sept-Îles Chevrolet Buick GMC'],
  ['ccsium', 'Chambre de commerce de Sept-Îles Uashat mak Mani-utenam'],
  ['tshakapesh', 'Institut Tshakapesh'],
  ['m7', 'Groupe M7'],
  ['aw', 'A&W'],
  ['jaib', 'Jeux Autochtones Inter-Bandes'],
  ['elyme', 'L’Élyme des sables'],
  ['napo', 'NAPO Construction'],
  ['mamit', 'Regroupement Mamit Innuat'],
  ['nikamu', 'Festival Innu Nikamu'],
];

// Cartes de l'accueil : [image, titre, texte, prix, lien]
export const HOME_SERVICES = [
  ['l/photo-mariage', 'Mariages', 'Du matin au dernier slow : préparatifs, cérémonie, photos de couple, soirée.', 'À partir de 850 $', '/services#photographie'],
  ['sel_10', 'Séances photo', 'Couple, famille, maternité, finissants. On choisit le lieu ensemble, je m’occupe du reste.', 'À partir de 125 $', '/services#photographie'],
  ['l/photo-corporatif', 'Portraits professionnels', 'Au studio ou dans vos bureaux, pour une personne ou toute une équipe.', '105 $ · 3 photos retouchées', '/services#photographie'],
  ['fb_01', 'Événements et entreprises', 'Colloques, fêtes de Noël, lancements : 50 à 60 photos importantes par heure, livrées en 4 jours.', '160 $ / h', '/services#photographie'],
  ['sel_13', 'Vidéo et webdiffusion', 'Récaps, témoignages, captation multicaméra et webdiffusion de vos événements.', 'Sur soumission', '/services#video'],
  [null, 'Sites web', 'Un site qui vous ressemble, avec vos vraies photos, pensé pour être trouvé. Ce site en est un exemple.', 'À partir de 295 $', '/sites-web'],
];

// Projets de l'accueil : [image, catégorie, titre, texte, large, filtre]
export const PROJECTS = [
  ['fb_11', 'Festival', 'Festival Innu Nikamu', 'Scène, artistes et foule : la couverture complète d’un grand rassemblement.', false, 'Culture et communautés'],
  ['sel_02', 'Mariage', 'Un mariage d’automne en noir et blanc', 'Une journée à l’esthétique gothique, racontée avec douceur et caractère.', false, 'Mariages'],
  ['sel_11', 'Séance', 'Maternité au bord du fleuve', 'Lumière dorée, sable et marée : une séance au rythme de la future maman.', true, 'Séances'],
  ['sel_08', 'Culture', 'Portraits culturels', 'Fierté, regalia et coucher de soleil sur la Côte-Nord.', false, 'Culture et communautés'],
];

export const GALLERY = ['fb_06', 'sel_04', 'fb_14', 'sel_09', 'fb_07', 'sel_15', 'sel_03', 'fb_04', 'sel_05', 'fb_13', 'fb_02', 'fb_12', 'fb_08', 'sel_01'];

// Page Services : [id, image, titre, texte, [[ligne, prix]], bouton, lien]
export const SERVICES = [
  ['photographie', 'l/photo-mariage', 'Photographie', 'Mariages, séances, portraits, événements. Des moments vrais, cadrés avec intention. Je prends le temps, je reste discret, et chaque image est retouchée à la main.', [['Mariages', 'dès 850 $'], ['Séances photo', 'dès 125 $'], ['Portraits professionnels', '105 $'], ['Événements et entreprises', '160 $ / h']], 'Demander une séance', '/contact?type=Mariage'],
  ['video', 'l/video', 'Vidéo', 'Production, réalisation, drone. Plus que des vidéos : des émotions en mouvement. Mariages, entreprises, promotions et récapitulatifs d’événements, du tournage au montage.', [['Récaps d’événements'], ['Vidéos promotionnelles et témoignages'], ['Mariages en vidéo']], 'Parler de ma vidéo', '/contact?type=Vid%C3%A9o'],
  ['webdiffusion', 'l/diffusion', 'Webdiffusion', 'En direct, sur toutes les plateformes. Votre événement diffusé en qualité professionnelle, pour ceux qui ne peuvent pas être dans la salle.', [['Colloques, congrès et conférences'], ['Jeux sportifs, tournois et championnats'], ['Assemblées générales et rencontres communautaires'], ['Conseils municipaux et consultations publiques']], 'Planifier une webdiffusion', '/contact?type=Diffusion%20web'],
  ['sites-web', 'l/site-danysa', 'Sites web', 'Création web, design graphique, identité visuelle. Un site qui vous ressemble, avec vos vraies photos, pensé pour être trouvé.', [['Site d’une page', '295 $'], ['Vitrine', '750 $'], ['Essentiel', '1 295 $'], ['Signature', '1 795 $']], 'Voir les sites web', '/sites-web'],
  ['systemes', 'l/systemes', 'Systèmes sur mesure', 'Automatisation et intelligence assistée. Expliquez-moi une tâche en 30 minutes : je vous livre un système qui la fait seul.', [['Courriels et réponses aux clients'], ['Soumissions, relances et facturation'], ['Rapports, documents et saisie de données'], ['Contenu pour les réseaux sociaux']], 'Découvrir', '/systemes-ia'],
  ['ecoles', 'l/ecoles', 'Écoles', 'Pour les écoles et les parents : photos scolaires et finissants, avec un espace en ligne où les parents voient et commandent les photos de leur enfant.', [['Photos scolaires'], ['Finissants'], ['Espace parents en ligne']], 'Parler de mon école', '/contact?type=%C3%89cole'],
];

export const PHOTOS = [['l/mariage-rire', 'Mariages'], ['fb_11', 'Culture et communautés'], ['sel_10', 'Séances'], ['l/corporatif-portrait-studio', 'Corporatif'], ['l/scolaire-diplomee-uqac', 'Scolaire et sportif'], ['l/culture-aines-innus', 'Culture et communautés'], ['l/mariage-ceremonie', 'Mariages'], ['l/turquoise', 'Séances'], ['l/sport-cheer-solo', 'Scolaire et sportif'], ['sel_07', 'Culture et communautés'], ['l/hero-corporatif', 'Corporatif'], ['l/mariage-cortege', 'Mariages'], ['l/automne', 'Séances'], ['l/culture-danse-amazigh', 'Culture et communautés'], ['l/scolaire-finissante-bibliotheque', 'Scolaire et sportif'], ['l/photo-corporatif', 'Corporatif'], ['sel_02', 'Mariages'], ['l/culture-chanteuse', 'Culture et communautés'], ['l/biblio', 'Séances'], ['l/sport-course', 'Scolaire et sportif'], ['l/corporatif-portrait-fond-sable', 'Corporatif'], ['l/mariage-bouquet', 'Mariages'], ['sel_14', 'Culture et communautés'], ['l/plage', 'Séances'], ['l/scolaire-portrait-finissante', 'Scolaire et sportif'], ['l/audience', 'Corporatif'], ['l/hero-mariage', 'Mariages'], ['l/culture-teueikan', 'Culture et communautés'], ['sel_11', 'Séances'], ['l/scolaire-rentree', 'Scolaire et sportif'], ['l/culture-guitariste', 'Culture et communautés'], ['l/mariage-reception', 'Mariages'], ['fb_05', 'Culture et communautés'], ['l/culture-mocassins', 'Culture et communautés'], ['l/photo-mariage', 'Mariages'], ['l/culture-scene-acrobate', 'Culture et communautés'], ['sel_08', 'Culture et communautés'], ['fb_04', 'Culture et communautés'], ['sel_13', 'Culture et communautés'], ['l/culture-innu', 'Culture et communautés']];

export const SITES = [
  ['danysa', 'Danysa Coaching', 'danysacoaching.com', 'https://danysacoaching.com', 'Ses clientes s’inscrivent aux formations et achètent son livre directement sur le site.'],
  ['gnosys', 'Gnosys', 'gnosys.ca', 'https://gnosys.ca', 'Quatre produits présentés sur une seule page, chacun avec son chemin vers le téléchargement.'],
  ['broadcast', 'Gnosys Broadcast', 'broadcast.gnosys.ca', 'https://broadcast.gnosys.ca', 'Les visiteurs comparent les forfaits et téléchargent le logiciel pour Mac.'],
  ['vicky', 'Vicky Lelièvre, Services Conseils', 'vickylelievre.ca', 'https://vickylelievre.ca', 'Ses clients découvrent ses services en français et en innu-aimun, puis la contactent.'],
  ['ecole', 'École Photo', 'behnjphotos.ca', 'https://behnjphotos.ca', 'Les parents voient et commandent les photos de leur enfant en ligne, sans papier.'],
  ['fleuris', 'Fleuris ta Vie', 'fleuristavie.com', 'https://fleuristavie.com', 'Les femmes découvrent l’accompagnement de Karine et s’inscrivent à son test gratuit.'],
  ['ckau', 'Radio CKAU Kushapetsheken', 'ckau.com', 'https://ckau.com', 'Les auditeurs écoutent la radio en direct et jouent au bingo en temps réel, sans délai.'],
  ['studio', 'Gnosys Studio', 'studio.gnosys.ca', 'https://studio.gnosys.ca', 'Les films sont montrés en grand, et les demandes de devis arrivent du site.'],
];

export const PLANS = [
  ['Une page', '295 $', 'L’essentiel pour être en ligne.', ['Une page simple et soignée', 'Adaptée au téléphone', 'Hébergement inclus 2 ans'], false],
  ['Vitrine', '750 $', 'Une page, faite pour qu’on vous appelle.', ['Une page complète et fonctionnelle', 'Bouton d’appel et formulaire de contact', 'Carte Google Maps et heures d’ouverture', 'Hébergement inclus 2 ans'], false],
  ['Essentiel', '1 295 $', 'Quatre pages, prêtes à travailler pour vous.', ['Quatre pages', 'Formulaire de contact', 'Référencement Google de base', 'Adapté au téléphone', 'Hébergement inclus 5 ans'], false],
  ['Signature', '1 795 $', 'Le plus complet, pour être trouvé.', ['Quatre pages', 'Référencement complet sur Google', 'Réservation d’appels en ligne', 'Formulaire de contact', 'Hébergement inclus 10 ans'], true],
];

import { App } from "./App.jsx";
import { AProposPage } from "./AProposPage.jsx";
import { ServicesPage } from "./ServicesPage.jsx";
import { ContactPage } from "./ContactPage.jsx";
import { RealisationsPage } from "./RealisationsPage.jsx";
import { GaleriePage } from "./GaleriePage.jsx";
import { AdminPage } from "./AdminPage.jsx";
import { BoutiquePage } from "./BoutiquePage.jsx";
import { SystemesIAPage } from "./SystemesIAPage.jsx";

export const SITE = "https://behnjproductions.ca";

export const ROUTES = {
  "/": {
    component: App,
    title: "Behn J. Productions | Photographie, Vidéo & Diffusion web — Sept-Îles",
    description:
      "Photographie, vidéo et diffusion web à Sept-Îles et sur la Côte-Nord. Corporatif, mariages, événements et écoles — des images qui se vivent.",
  },
  "/services": {
    component: ServicesPage,
    title: "Services | Photographie, vidéo, sites web et design — Sept-Îles",
    description:
      "Photographie, vidéo, diffusion web en direct, création de sites web, design graphique et portraits scolaires à Sept-Îles et sur la Côte-Nord.",
  },
  "/systemes-ia": {
    component: SystemesIAPage,
    title: "Systèmes IA sur mesure | Behn J. Productions — Sept-Îles",
    description:
      "Expliquez-nous une tâche en 30 minutes : nous construisons un système d'intelligence artificielle qui la fait à votre place. Pour entrepreneurs, coachs et PME de la Côte-Nord.",
  },
  "/realisations": {
    component: RealisationsPage,
    title: "Réalisations | Mariages, corporatif, scolaire et culture — Sept-Îles",
    description:
      "Portfolio de Behn J. Productions : mariages, portraits corporatifs, photographie scolaire et vie culturelle de la Côte-Nord, à Sept-Îles.",
  },
  "/boutique": {
    component: BoutiquePage,
    title: "Boutique | Tirages encadrés et objets souvenirs — Behn J. Productions",
    description:
      "Cadres fabriqués au Québec, toiles grand format et objets souvenirs imprimés à partir de vos photos. Voyez chaque format à l'échelle réelle avant de commander.",
  },
  "/galerie": {
    component: GaleriePage,
    title: "Votre galerie | Behn J. Productions",
    description: "Galerie privée — choisissez vos photos préférées.",
    noindex: true,
  },
  "/admin": {
    component: AdminPage,
    title: "Collections | Behn J. Productions",
    description: "Panneau d'administration des galeries client.",
    noindex: true,
  },
  "/contact": {
    component: ContactPage,
    title: "Contact | Demandez une soumission — Behn J. Productions, Sept-Îles",
    description:
      "Parlons de votre projet photo, vidéo ou web. Studio au 416 Av. Iberville à Sept-Îles. Téléphone, courriel et formulaire de demande.",
  },
  "/a-propos": {
    component: AProposPage,
    title: "À propos | Behn J. Productions — Photographe à Sept-Îles",
    description:
      "De La Vega à Sept-Îles : l'histoire de Behn J. Productions et l'équipe derrière chaque projet photo, vidéo et web sur la Côte-Nord.",
  },
};


export function NotFoundPage() { return <main style={{padding: "4rem", color: "#222", background: "#fff"}}><h1>Page introuvable</h1><p>Cette adresse ne correspond à aucune page.</p><a href="/">Retour à l’accueil</a></main>; }
export const NOT_FOUND = { component: NotFoundPage, title: "Page introuvable | Behn J. Productions", description: "Cette page est introuvable.", noindex: true };

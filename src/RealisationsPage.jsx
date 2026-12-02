import { useEffect, useState } from 'react';
import { CaretLeft, CaretRight, X } from '@phosphor-icons/react';
import { SitePage } from './SiteShell.jsx';

// Page « Réalisations » — nouveau design clair (décembre 2026). Chaque photo est un fichier à part.
const CATEGORIES = [
  {
    id: 'recentes',
    label: 'Récentes',
    lead: 'Mes dernières images, publiées sur ma page Facebook.',
    photos: [
      { src: '/assets/home/fb-maternite-plage.jpg', alt: 'Séance maternité au coucher du soleil, bord de mer' },
      { src: '/assets/home/fb-mariage-nb.jpg', alt: 'Mariés en noir et blanc en forêt' },
      { src: '/assets/home/fb-portrait-biblio.jpg', alt: 'Portrait dans une bibliothèque' },
      { src: '/assets/home/fb-bord-de-mer.jpg', alt: 'Portrait au bord de la mer, Côte-Nord' },
      { src: '/assets/home/fb-portrait-turquoise.jpg', alt: 'Portrait coloré devant un mur turquoise' },
      { src: '/assets/home/fb-scene-rouge.jpg', alt: 'Musiciens sur scène sous une lumière rouge' },
      { src: '/assets/home/fb-automne.jpg', alt: 'Séance aux couleurs d’automne' },
      { src: '/assets/home/fb-plage.jpg', alt: 'Séance à la plage' },
      { src: '/assets/home/fb-scene-violet.jpg', alt: 'Spectacle sous une lumière violette' },
    ],
  },
  {
    id: 'mariages',
    label: 'Mariages',
    lead: 'L’émotion vraie d’une journée qui ne se rejoue pas.',
    photos: [
      { src: '/assets/portfolio/mariage-rire.jpg', alt: 'Les mariés partagent un éclat de rire en forêt', natural: true },
      { src: '/assets/portfolio/mariage-reception.jpg', alt: 'Détail de la réception : verres et décor de table violet', natural: true },
      { src: '/assets/portfolio/mariage-cortege.jpg', alt: 'Le cortège et les mariés réunis dans une scène joyeuse en forêt', wide: true, natural: true },
      { src: '/assets/portfolio/mariage-ceremonie.jpg', pos: '50% 38%', alt: 'Mariés joue contre joue sous l’arche florale' },
      { src: '/assets/portfolio/mariage-bouquet.jpg', alt: 'Bouquets levés par le cortège pendant la réception', wide: true },
      { src: '/assets/hero-mariage.jpg', alt: 'Couple de mariés dans une lumière dorée' },
      { src: '/assets/photo-mariage.jpg', alt: 'Mariés au coucher du soleil sur la Côte-Nord' },
    ],
  },
  {
    id: 'corporatif',
    label: 'Corporatif',
    lead: 'Des portraits et des événements qui donnent un visage à votre organisation.',
    photos: [
      { src: '/assets/portfolio/corporatif-portrait-studio.jpg', alt: 'Portrait professionnel en studio sur fond sombre' },
      { src: '/assets/portfolio/corporatif-portrait-fond-sable.jpg', alt: 'Portrait professionnel sur fond sable' },
      { src: '/assets/hero-corporatif.jpg', alt: 'Portrait corporatif en studio' },
      { src: '/assets/photo-corporatif.jpg', alt: 'Portrait professionnel sur fond coloré' },
      { src: '/assets/about-intro/cote-nord-audience.webp', alt: 'Public réuni lors d’un événement d’entreprise', wide: true },
    ],
  },
  {
    id: 'scolaire',
    label: 'Scolaire et sportif',
    lead: 'Finissants, portraits d’élèves et équipes sportives, du studio au plateau.',
    photos: [
      { src: '/assets/portfolio/scolaire-diplomee-uqac.jpg', alt: 'Diplômée de l’UQAC en toge, avec broderie florale et boucles perlées' },
      { src: '/assets/portfolio/scolaire-finissante-bibliotheque.jpg', alt: 'Finissante tenant son mortier devant une bibliothèque' },
      { src: '/assets/portfolio/scolaire-portrait-finissante.jpg', alt: 'Portrait de finissante en studio' },
      { src: '/assets/portfolio/scolaire-rentree.jpg', pos: '50% 6%', alt: 'Portrait de rentrée scolaire sur fond vert' },
      { src: '/assets/portfolio/sport-cheer-solo.jpg', alt: 'Portrait de cheerleading en lumière néon' },
      { src: '/assets/portfolio/sport-course.jpg', pos: '50% 32%', alt: 'Coureurs franchissant le parcours lors d’une course sur route' },
      { src: '/assets/school-premium.jpg', alt: 'Portraits scolaires naturels et joyeux', wide: true },
    ],
  },
  {
    id: 'culture',
    label: 'Culture et communautés',
    lead: 'Les gens d’ici, leurs traditions et leur musique.',
    photos: [
      { src: '/assets/portfolio/culture-aines-innus.jpg', alt: 'Aînés innus en tenue traditionnelle lors d’une cérémonie' },
      { src: '/assets/portfolio/culture-teueikan.jpg', alt: 'Aîné au teueikan devant un montage de perches' },
      { src: '/assets/portfolio/culture-guitariste.jpg', alt: 'Guitariste sur scène sous les projecteurs' },
      { src: '/assets/portfolio/culture-danse-amazigh.jpg', pos: '50% 34%', alt: 'Danseuse en tenue traditionnelle amazighe' },
      { src: '/assets/portfolio/culture-chanteuse.jpg', alt: 'Chanteuse en plein spectacle sur scène extérieure' },
      { src: '/assets/portfolio/culture-mocassins.jpg', alt: 'Homme présentant une paire de mocassins perlés', wide: true },
      { src: '/assets/portfolio/culture-scene-acrobate.jpg', alt: 'Artiste en performance sur scène devant le public', wide: true },
      { src: '/assets/about-intro/culture-innu.webp', alt: 'Portrait culturel d’une mère et de son enfant en régalia' },
    ],
  },
];


const ALL = CATEGORIES.flatMap((c) => c.photos);

export function RealisationsPage() {
  const [active, setActive] = useState('tout');
  const [open, setOpen] = useState(-1);
  const shown = active === 'tout' ? ALL : CATEGORIES.find((c) => c.id === active).photos;
  const lead = active === 'tout' ? 'Un aperçu de ce que je crée sur la Côte-Nord.' : CATEGORIES.find((c) => c.id === active).lead;

  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % shown.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + shown.length) % shown.length);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, shown.length]);

  return <SitePage current="/realisations">
    <section className="hv2-sw-hero">
      <div className="k" data-hv2>Réalisations — Côte-Nord</div>
      <h1 data-hv2>Des images <em>qui restent.</em></h1>
      <p data-hv2>{lead}</p>
      <nav className="hv2-chips" aria-label="Filtrer par catégorie">
        <button type="button" aria-pressed={active === 'tout'} onClick={() => setActive('tout')}>Tout</button>
        {CATEGORIES.map((c) => <button key={c.id} type="button" aria-pressed={active === c.id} onClick={() => setActive(c.id)}>{c.label}</button>)}
      </nav>
    </section>

    <section className="hv2-masonry" aria-label="Photos">
      {shown.map((p, i) => <button key={active + p.src} style={{ '--i': Math.min(i, 12) }} type="button" onClick={() => setOpen(i)} aria-label={`Agrandir : ${p.alt}`}>
        <img src={p.src} alt={p.alt} loading="lazy" decoding="async" />
      </button>)}
    </section>

    {open >= 0 && <div className="hv2-lb" role="dialog" aria-modal="true" aria-label={shown[open].alt} onClick={() => setOpen(-1)}>
      <img src={shown[open].src} alt={shown[open].alt} onClick={(e) => e.stopPropagation()} />
      <button type="button" className="x" aria-label="Fermer" onClick={() => setOpen(-1)}><X size={22} /></button>
      <button type="button" className="prev" aria-label="Photo précédente" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + shown.length) % shown.length); }}><CaretLeft size={26} /></button>
      <button type="button" className="next" aria-label="Photo suivante" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % shown.length); }}><CaretRight size={26} /></button>
    </div>}

    <section className="hv2-about-cta">
      <h2 data-hv2>Votre histoire mérite <em>d’être racontée.</em></h2>
      <a className="hv2-sw-btn" href="/contact" data-hv2>Me joindre</a>
    </section>
  </SitePage>;
}

export default RealisationsPage;

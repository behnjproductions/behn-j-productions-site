import { SitePage } from './SiteShell.jsx';
import { BRAND } from './brand.js';

// Page « Services » — nouveau design clair (décembre 2026).

const CHAPTERS = [
  {
    n: '01', id: 'photographie', title: 'Photographie', kicker: 'Mariages · Séances · Portraits · Événements',
    text: 'Des moments vrais, cadrés avec intention. Je prends le temps, je reste discret, et chaque image est retouchée à la main.',
    prices: [['Mariages', 'dès 850 $'], ['Séances photo', 'dès 125 $'], ['Portraits professionnels', '105 $'], ['Événements et entreprises', '160 $ / h']],
    imgs: ['/assets/photo-mariage.jpg', '/assets/photo-corporatif.jpg', '/assets/photo-evenement.jpg'],
    cta: ['Demander une séance', '/contact?type=Mariage'],
  },
  {
    n: '02', id: 'video', title: 'Vidéo', kicker: 'Production · Réalisation · Drone',
    text: 'Plus que des vidéos : des émotions en mouvement. Mariages, entreprises, promotions et récapitulatifs d’événements, du tournage au montage.',
    imgs: ['/assets/video-premium.jpg'],
    cta: ['Parler de ma vidéo', '/contact?type=Vid%C3%A9o'],
  },
  {
    n: '03', id: 'diffusion', title: 'Webdiffusion', kicker: 'En direct, sur toutes les plateformes',
    text: 'Votre événement diffusé en direct, en qualité professionnelle, pour ceux qui ne peuvent pas être dans la salle.',
    list: ['Colloques, congrès et conférences', 'Jeux sportifs, tournois et championnats', 'Assemblées générales et rencontres communautaires', 'Conseils municipaux et consultations publiques'],
    imgs: ['/assets/diffusion-web-premium.jpg'],
    cta: ['Planifier une webdiffusion', '/contact?type=Diffusion%20web'],
  },
  {
    n: '04', id: 'sites-web', title: 'Sites web', kicker: 'Création web · Design graphique · Identité visuelle',
    text: 'Un site qui vous ressemble, avec vos vraies photos, pensé pour être trouvé. Vitrine, Essentiel ou Signature.',
    prices: [['Vitrine', '900 $'], ['Essentiel', '1 500 $'], ['Signature', '1 800 $']],
    imgs: ['/assets/sites/danysa.webp'],
    cta: ['Voir les sites web', '/sites-web'],
  },
  {
    n: '05', id: 'systemes', title: 'Systèmes sur mesure', kicker: 'Automatisation · Intelligence assistée',
    text: 'Expliquez-moi une tâche en 30 minutes. Je vous livre un système qui la fait seul : courriels, soumissions, relances, rapports.',
    list: ['Courriels et réponses aux clients', 'Soumissions, relances et facturation', 'Rapports, documents et saisie de données', 'Contenu pour les réseaux sociaux'],
    imgs: ['/assets/design-premium.jpg'],
    cta: ['Découvrir', '/systemes-ia'],
  },
  {
    n: '06', id: 'ecoles', title: 'Écoles', kicker: 'Pour les écoles et les parents',
    text: 'Photos scolaires et finissants, avec un espace en ligne où les parents voient et commandent les photos de leur enfant.',
    imgs: ['/assets/school-premium.jpg'],
    cta: ['Ouvrir l’espace scolaire', BRAND.schoolPortal],
  },
];

export function ServicesPage() {
  return <SitePage current="/services">
    <section className="hv2-sw-hero">
      <div className="k" data-hv2>Services — Sept-Îles, Côte-Nord</div>
      <h1 data-hv2>Ce que je fais <em>pour vous.</em></h1>
      <p data-hv2>Photo, vidéo, webdiffusion, sites web et systèmes sur mesure. Prise de vue et retouche incluses, chaque fois.</p>
      <nav className="hv2-chips" aria-label="Aller au service" data-hv2>
        {CHAPTERS.map((c) => <a key={c.id} href={`#${c.id}`}>{c.title}</a>)}
      </nav>
    </section>

    {CHAPTERS.map((c, i) => <section key={c.id} id={c.id} className={i % 2 ? 'hv2-chap flip' : 'hv2-chap'} aria-labelledby={`${c.id}-t`}>
      <div className={c.imgs.length > 1 ? 'media trio' : 'media'} data-hv2>
        {c.imgs.map((src) => <img key={src} src={src} alt="" loading="lazy" decoding="async" />)}
      </div>
      <div className="txt">
        <span className="n" data-hv2>{c.n}</span>
        <div className="k" data-hv2>{c.kicker}</div>
        <h2 id={`${c.id}-t`} data-hv2>{c.title}</h2>
        <p data-hv2>{c.text}</p>
        {c.prices && <dl className="prices" data-hv2>{c.prices.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
        {c.list && <ul className="list" data-hv2>{c.list.map((l) => <li key={l}>{l}</li>)}</ul>}
        <a className="hv2-sw-btn" href={c.cta[1]} data-hv2>{c.cta[0]}</a>
      </div>
    </section>)}

    <section className="hv2-about-cta">
      <h2 data-hv2>Votre histoire mérite <em>d’être racontée.</em></h2>
      <a className="hv2-sw-btn" href="/contact" data-hv2>Me joindre</a>
    </section>
  </SitePage>;
}
export default ServicesPage;

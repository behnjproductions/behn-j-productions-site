import { useEffect, useRef, useState } from 'react';
import { List, X } from '@phosphor-icons/react';
import { ContactForm, PrivacyModal } from './ContactForm.jsx';
import { BRAND } from './brand.js';
import './home-v2.css';
import { NoelPopup } from './NoelPopup.jsx';

// Accueil — version de décembre 2026 approuvée par Behn (« nouvelle proposition »).
// L'ancienne page d'accueil reste récupérable dans l'historique Git.

const NAV = [['Accueil', '/'], ['Services', '#services'], ['Réalisations', '#realisations'], ['Sites web', '/sites-web'], ['À propos', '#a-propos']];

const TEAM = [['behn-j', 'Behn Jedy', 'Directeur de production'], ['danysa-regis-labbe', 'Danysa Régis-Labbé', 'Directrice adjointe'], ['leon-nyeningabo', 'Léon Nyeningabo', 'Assistant photographe']];

const RIBBON = "Chaque détail compte  ◆  Capter l'instant  ◆  Raconter votre histoire  ◆  Faire vivre l'émotion  ◆  ";

const SERVICES = [
  { title: 'Mariages', text: 'Du matin au dernier slow : préparatifs, cérémonie, photos de couple, soirée. Photo seule ou photo et vidéo.', label: 'À partir de', price: '850 $', note: 'Essentiel, 4 heures', type: 'Mariage' },
  { title: 'Séances photo', text: 'Couple, famille, maternité, finissants. On choisit le lieu ensemble, je m’occupe du reste.', label: 'À partir de', price: '125 $', note: '6 photos + 2 offertes', type: 'Famille' },
  { title: 'Portraits professionnels', text: 'Au studio ou dans vos bureaux, pour une personne ou toute une équipe, avec un éclairage de studio.', label: 'Une personne', price: '105 $', note: '3 photos retouchées', type: 'Corporatif / Institutionnel' },
  { title: 'Événements et entreprises', text: 'Colloques, fêtes de Noël, lancements. De 50 à 60 photos importantes par heure, livrées en 4 jours.', label: 'Tarif', price: '160 $ / h', note: 'Livraison exprès possible', type: 'Événement' },
  { title: 'Vidéo et webdiffusion', text: 'Vidéos récapitulatives, témoignages, captation multicaméra et webdiffusion de vos événements.', label: 'Sur', price: 'soumission', note: 'Selon le nombre de caméras', type: 'Diffusion web' },
];

const WORKS = [
  { img: 'fb-maternite-plage', title: 'Maternité', sub: 'Coucher de soleil, bord de mer', wide: true, pos: '60% 50%' },
  { img: 'fb-mariage-nb', title: 'Mariage', sub: 'En noir et blanc', pos: '50% 40%' },
  { img: 'fb-portrait-biblio', title: 'Portrait', sub: 'Séance en bibliothèque', pos: '50% 30%' },
  { img: 'fb-bord-de-mer', title: 'Portrait', sub: 'Bord de mer, Côte-Nord', pos: '50% 40%' },
  { img: 'fb-portrait-turquoise', title: 'Portrait', sub: 'Couleur et lumière', pos: '50% 30%' },
  { img: 'fb-scene-rouge', title: 'Spectacles', sub: 'Sur scène', wide: true, pos: '50% 50%' },
  { img: 'fb-automne', title: 'Séance', sub: 'Couleurs d’automne', pos: '50% 40%' },
  { img: 'fb-plage', title: 'Séance', sub: 'À la plage', wide: true, pos: '50% 50%' },
  { img: 'fb-scene-violet', title: 'Spectacles', sub: 'La lumière du soir', pos: '40% 50%' },
];

const CLIENTS = ['Innu Takuaikan Uashat mak Mani-utenam', 'Ville de Sept-Îles', 'UQAC', 'Rio Tinto', 'Chevrolet Sept-Îles', 'Chambre de commerce de Sept-Îles–Port-Cartier', 'Institut Tshakapesh', 'Métal 7 / Groupe M7', 'A&W Sept-Îles', 'Jeux Autochtones Inter-Bandes', 'L’Élyme des sables', 'NAPO Construction', 'Queen Elizabeth High School'];

function contactHref(type) { return `/contact?type=${encodeURIComponent(type)}#formulaire`; }

export function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [prefill, setPrefill] = useState('');
  const rootRef = useRef(null);
  const videoRef = useRef(null);
  const ribbonRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('js');

    // Video: lighter file on phones; poster only when motion is reduced.
    const video = videoRef.current;
    if (video && !reduce) {
      video.muted = true;
      video.src = window.matchMedia('(max-width: 900px)').matches ? '/assets/home/reel-720.mp4' : '/assets/home/reel-1080.mp4';
      const playing = video.play();
      if (playing && playing.catch) playing.catch(() => {});
    }

    // Reveals.
    const items = root.querySelectorAll('[data-hv2]');
    let observer;
    if ('IntersectionObserver' in window && !reduce) {
      observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
      }), { rootMargin: '0px 0px -6% 0px' });
      items.forEach((el) => observer.observe(el));
    } else items.forEach((el) => el.classList.add('in'));

    // Ribbon glides, a little faster while scrolling; header turns solid after the hero.
    let raf; let offset = 0; let velocity = 0; let lastY = window.scrollY;
    const onScroll = () => { const y = window.scrollY; velocity += y - lastY; lastY = y; };
    window.addEventListener('scroll', onScroll, { passive: true });
    const tick = () => {
      setSolid(window.scrollY > window.innerHeight * 0.8);
      if (!reduce && ribbonRef.current) {
        offset -= 0.6 + Math.min(4, Math.abs(velocity) * 0.04);
        if (offset < -1250) offset += 1250;
        ribbonRef.current.setAttribute('startOffset', offset.toFixed(1));
      }
      velocity *= 0.92;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onKey = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(raf); observer?.disconnect(); window.removeEventListener('scroll', onScroll); window.removeEventListener('keydown', onKey); };
  }, []);

  const chooseService = (type) => { setPrefill(type); document.getElementById('formulaire')?.scrollIntoView({ behavior: 'smooth' }); };

  return <div className="hv2" ref={rootRef}>
    <a className="hv2-skip" href="#accueil">Aller au contenu</a>
    <header className={solid || menuOpen ? 'hv2-top solid' : 'hv2-top'}>
      <a className="hv2-logo" href="/" aria-label="Behn J. Productions — Accueil">
        <img className="light" src="/assets/home/logo-white.png" alt="Behn J. Productions" />
        <img className="dark" src="/assets/behn-j-logo-transparent.png" alt="" />
      </a>
      <nav id="hv2-nav" className={menuOpen ? 'hv2-nav open' : 'hv2-nav'} aria-label="Navigation principale">
        {NAV.map(([title, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{title}</a>)}
        <a className="hv2-btn" href="#formulaire" onClick={() => setMenuOpen(false)}>Me joindre</a>
      </nav>
      <button className="hv2-menu" type="button" aria-expanded={menuOpen} aria-controls="hv2-nav" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={26} /> : <List size={26} />}</button>
    </header>

    <main>
      <section className="hv2-hero" id="accueil" aria-label="Accueil">
        <div className="hv2-media">
          <video ref={videoRef} muted loop playsInline preload="auto" poster="/assets/home/reel-poster.jpg" aria-label="Extraits vidéo d’un mariage filmé par Behn J. Productions" />
        </div>
        <h1 className="hv2-sr">Behn J. Productions — photographe et vidéaste à Sept-Îles, Côte-Nord</h1>
        <div className="hv2-cap"><b>Mariage Sebel</b><span>Côte-Nord, en vidéo</span></div>
        <div className="hv2-ribbon" aria-hidden="true">
          <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid meet">
            <defs><path id="hv2-path" d="M-140,250 C120,330 300,330 470,250 C640,170 760,110 960,150 C1160,190 1300,120 1580,60" /></defs>
            <use href="#hv2-path" className="draw" fill="none" stroke="#9F1204" strokeWidth="64" strokeLinecap="round" />
            <text dy="10"><textPath ref={ribbonRef} href="#hv2-path" startOffset="0">{RIBBON.repeat(3)}</textPath></text>
          </svg>
        </div>
        <div className="hv2-band" aria-hidden="true"><div>{RIBBON.repeat(4)}</div></div>
      </section>

      <section className="hv2-intro" aria-label="Présentation">
        <h2 data-hv2>Des images <em>qui vous ressemblent.</em></h2>
        <div>
          <p data-hv2>Je suis Behn Jedy, photographe et vidéaste à Sept-Îles. Mariages, portraits, entreprises, écoles et communautés de toute la Côte-Nord.</p>
          <p data-hv2>Presque personne n’est à l’aise devant un objectif. Alors je prends le temps, je reste discret, et je garde les moments vrais.</p>
          <p className="small" data-hv2>Studio au 416, avenue Iberville, Sept-Îles.</p>
        </div>
      </section>

      <a className="hv2-noel" href="#formulaire" onClick={() => setPrefill('Famille')} aria-label="Portraits de Noël aux Galeries Montagnaises, du 10 au 13 décembre 2026, dès 10 h. Sans réservation.">
        <span className="k">Portraits de Noël</span>
        <b>Galeries Montagnaises</b>
        <span>10–13 décembre 2026 · Dès 10 h · Sans réservation</span>
      </a>

      <section className="hv2-svc" id="services" aria-label="Services">
        <div className="lead">
          <div className="k" data-hv2>Services</div>
          <h2 data-hv2>Ce que je fais pour vous</h2>
          <p data-hv2>Prise de vue et retouche incluses, chaque fois.</p>
        </div>
        <div data-hv2>
          {SERVICES.map((s, i) => <details key={s.title} open={i === 0} onToggle={(event) => {
            if (event.currentTarget.open) event.currentTarget.parentElement.querySelectorAll('details').forEach((d) => { if (d !== event.currentTarget) d.open = false; });
          }}>
            <summary>{s.title}<span className="pm" aria-hidden="true" /></summary>
            <div className="body">
              <div><p>{s.text}</p><button type="button" className="hv2-link" onClick={() => chooseService(s.type)}>Demander ce service</button></div>
              <div className="price"><span>{s.label}</span><b>{s.price}</b><span>{s.note}</span></div>
            </div>
          </details>)}
        </div>
      </section>

      <section className="hv2-proj" id="realisations" aria-label="Réalisations">
        <div className="head">
          <h2 data-hv2>Réalisations</h2>
          <a className="hv2-more" href="/realisations" data-hv2>Voir toutes les réalisations <i /></a>
        </div>
        <div className="grid">
          {WORKS.map((w) => <a key={w.img} className={w.wide ? 'card wide' : 'card'} href="/realisations" data-hv2>
            <img src={`/assets/home/${w.img}.jpg`} alt={`${w.title}, ${w.sub}`} loading="lazy" decoding="async" style={{ objectPosition: w.pos }} />
            <span className="go" aria-hidden="true">→</span>
            <span className="t"><b>{w.title}</b><span>{w.sub}</span></span>
          </a>)}
        </div>
      </section>

      <section className="hv2-clients" aria-label="Ils me font confiance">
        <div className="cm">{[0, 1].map((copy) => <div key={copy} aria-hidden={copy === 1 ? 'true' : undefined}>
          {CLIENTS.map((c) => <span key={c}>{c}<i>◆</i></span>)}
        </div>)}</div>
      </section>

      <section className="hv2-rev" aria-label="Avis">
        <div className="ph" data-hv2><img src="/assets/about/about-action.webp" alt="Behn Jedy photographie un événement" loading="lazy" decoding="async" /></div>
        <div>
          <div className="stars" aria-label="5 étoiles sur Google" data-hv2>★★★★★</div>
          <blockquote data-hv2>« Il a vraiment pris le temps avec moi pour essayer plusieurs poses. »</blockquote>
          <div className="who" data-hv2>Jesse Robitaille, avis Google</div>
        </div>
      </section>


      <section className="hv2-about" id="a-propos" aria-labelledby="hv2-about-title">
        <div className="ph" data-hv2><img src="/assets/about/about-production.webp" alt="Behn Jedy avec sa caméra, en tournage" loading="lazy" decoding="async" /></div>
        <div className="txt">
          <div className="k" data-hv2>À propos</div>
          <h2 id="hv2-about-title" data-hv2>Une caméra. Une passion. <em>Une histoire.</em></h2>
          <p data-hv2>Tout a commencé en 2011, à La Vega, en République dominicaine. Mon groupe d’artistes avait des chansons et des idées, mais personne pour les mettre en images. J’ai pris la petite caméra Flip de mon père, et j’ai découvert une passion.</p>
          <p data-hv2>En 2013, j’ai fondé Cede Films. En 2024, avec l’appui essentiel de mon épouse, l’aventure est devenue Behn J. Productions, ici, au Canada.</p>
          <p data-hv2>Aujourd’hui, à Sept-Îles, j’accompagne familles, entreprises, écoles, artistes et organisations. Mon approche reste la même : créer un climat de confiance, capter l’émotion vraie et soigner chaque détail.</p>
          <div className="stats" data-hv2><span><b>13+</b>années d’expérience</span><span><b>200+</b>clients accompagnés</span></div>
          <div className="team" data-hv2>
            {TEAM.map(([img, name, role]) => <figure key={img}><img src={`/assets/team/${img}.webp`} alt={`${name}, ${role.toLowerCase()}`} loading="lazy" decoding="async" /><figcaption><b>{name}</b><span>{role}</span></figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="hv2-contact" id="formulaire" aria-labelledby="hv2-contact-title">
        <h2 id="hv2-contact-title" data-hv2>Parlons de <em>votre projet.</em></h2>
        <div className="cgrid">
          <div className="info">
            <a className="big" href={BRAND.phoneHref}>{BRAND.phone}</a>
            <span className="big">{BRAND.email}</span>
            <span>416, avenue Iberville, Sept-Îles (Québec)</span>
            <span>Je réponds moi-même.</span>
          </div>
          <ContactForm key={prefill} prefillType={prefill} onOpenPrivacy={() => setPrivacyOpen(true)} resetKey="home-contact" />
        </div>
        <svg className="wave" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true"><path d="M-40,140 C260,160 420,40 720,70 C1000,98 1160,20 1480,30" fill="none" stroke="#9F1204" strokeWidth="44" strokeLinecap="round" /></svg>
        <footer className="hv2-foot">
          <nav aria-label="Pages du site">
            <a href="/">Accueil</a><a href="/services">Services</a><a href="/realisations">Réalisations</a><a href="/sites-web">Sites web</a><a href="/systemes-ia">Systèmes IA</a><a href="#a-propos">À propos</a><a href={BRAND.schoolPortal}>Photos scolaires</a>
            <a href={BRAND.facebook}>Facebook</a><a href={BRAND.instagram}>Instagram</a>
            <button type="button" onClick={() => setPrivacyOpen(true)}>Confidentialité</button>
          </nav>
          <p>Behn Cedeno Jedy, faisant affaire sous Behn J. Productions · NEQ 2280834021 · 416, avenue Iberville, Sept-Îles (Québec) · {BRAND.email}</p>
          <p className="sig">Behn J. Productions — Chaque détail compte.</p>
        </footer>
      </section>
    </main>
    <NoelPopup onMore={() => chooseService('Famille')} />
    <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
  </div>;
}
export default App;

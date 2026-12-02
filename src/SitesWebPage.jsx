import { useEffect, useRef, useState } from 'react';
import { List, X } from '@phosphor-icons/react';
import { ContactForm, PrivacyModal } from './ContactForm.jsx';
import { BRAND } from './brand.js';
import './home-v2.css';
import { NoelPopup } from './NoelPopup.jsx';

// Page « Sites web » — l'offre web vit seule sur cette page (décision du 2 décembre 2026).

const NAV = [['Accueil', '/'], ['Services', '/#services'], ['Réalisations', '/#realisations'], ['Sites web', '/sites-web'], ['À propos', '/#a-propos']];

const PLANS = [
  { name: 'Vitrine', price: '900 $', lead: 'Une page, faite pour qu’on vous appelle.', items: ['Une page complète et fonctionnelle', 'Adaptée au téléphone', 'En ligne pendant 2 ans'] },
  { name: 'Essentiel', price: '1 500 $', lead: 'Quatre pages et vos propres photos.', items: ['Quatre pages', 'Une séance photo incluse', 'Adapté au téléphone', 'Formulaire de contact'] },
  { name: 'Signature', price: '1 800 $', lead: 'Tout inclus, pour être trouvé.', items: ['Quatre pages', 'Une séance photo incluse', 'Référencement complet sur Google', 'Réservation d’appels en ligne'], rec: true },
];

const WORK = [
  ['danysa', 'Danysa Coaching', 'danysacoaching.com', 'https://danysacoaching.com', 'Coaching, formations et vente du livre en ligne'],
  ['gnosys', 'Gnosys', 'gnosys.ca', 'https://gnosys.ca', 'Studio d’applications : clavier traducteur, régie de diffusion, films'],
  ['broadcast', 'Gnosys Broadcast', 'broadcast.gnosys.ca', 'https://broadcast.gnosys.ca', 'Page de lancement d’un logiciel pour Mac, avec tarifs'],
  ['vicky', 'Vicky Lelièvre — Services Conseils', 'vickylelievre.ca', 'https://vickylelievre.ca', 'Consultante en éducation, en français et en innu-aimun'],
  ['ecole', 'École Photo', 'behnjphotos.ca', 'https://behnjphotos.ca', 'Les parents commandent les photos scolaires en ligne'],
  ['studio', 'Gnosys Studio', 'studio.gnosys.ca', 'https://studio.gnosys.ca', 'Portfolio cinématique de films publicitaires'],
];

const STEPS = [
  ['01', 'On se parle', 'Vous m’expliquez votre entreprise, vos clients et ce que vous voulez qu’ils fassent en arrivant sur votre site.'],
  ['02', 'Je vous photographie', 'Vos vraies images, pas des photos de banque : vous, votre équipe, vos lieux, votre travail.'],
  ['03', 'Je construis votre site', 'Un design fait pour vous, jamais un gabarit. Vous le voyez avant qu’il soit en ligne.'],
  ['04', 'On ajuste ensemble', 'Le premier mois est inclus : deux rondes de corrections et une rencontre par semaine.'],
];

export function SitesWebPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('js');
    const items = root.querySelectorAll('[data-hv2]');
    let observer;
    if ('IntersectionObserver' in window && !reduce) {
      observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
      }), { rootMargin: '0px 0px -6% 0px' });
      items.forEach((el) => observer.observe(el));
    } else items.forEach((el) => el.classList.add('in'));
    const onKey = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { observer?.disconnect(); window.removeEventListener('keydown', onKey); };
  }, []);

  return <div className="hv2 hv2-page" ref={rootRef}>
    <a className="hv2-skip" href="#contenu">Aller au contenu</a>
    <header className="hv2-top solid">
      <a className="hv2-logo" href="/" aria-label="Behn J. Productions — Accueil">
        <img className="light" src="/assets/home/logo-white.png" alt="" />
        <img className="dark" src="/assets/behn-j-logo-transparent.png" alt="Behn J. Productions" />
      </a>
      <nav id="hv2-nav" className={menuOpen ? 'hv2-nav open' : 'hv2-nav'} aria-label="Navigation principale">
        {NAV.map(([title, href]) => <a key={href} href={href} aria-current={href === '/sites-web' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{title}</a>)}
        <a className="hv2-btn" href="#formulaire" onClick={() => setMenuOpen(false)}>Me joindre</a>
      </nav>
      <button className="hv2-menu" type="button" aria-expanded={menuOpen} aria-controls="hv2-nav" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={26} /> : <List size={26} />}</button>
    </header>

    <main id="contenu">
      <section className="hv2-sw-hero">
        <div className="k" data-hv2>Sites web — Sept-Îles, Côte-Nord</div>
        <h1 data-hv2>Votre site ne ressemblera <em>à aucun autre.</em></h1>
        <p data-hv2>Je suis photographe et je crée des sites web. Vos photos, vos textes et votre site sont faits par la même personne, pour vous. Celui-ci en est un exemple.</p>
        <div className="hv2-sw-cta" data-hv2>
          <a className="hv2-sw-btn" href="#forfaits">Voir les forfaits</a>
          <a className="hv2-more" href="#formulaire">Parler de mon site <i /></a>
        </div>
      </section>

      <section className="hv2-sw-work" aria-labelledby="sw-work-title">
        <div className="head">
          <h2 id="sw-work-title" data-hv2>Quelques sites <em>en ligne aujourd’hui.</em></h2>
          <p data-hv2>Chacun a sa propre allure. Aucun gabarit, aucune photo de banque.</p>
        </div>
        <div className="grid">
          {WORK.map(([id, name, host, url, desc]) => <a key={id} className="site" href={url} target="_blank" rel="noopener" data-hv2>
            <div className="frame">
              <div className="bar"><i /><i /><i /><span>{host}</span></div>
              <img src={`/assets/sites/${id}.webp`} alt={`Page d’accueil du site ${name}`} loading="lazy" width="1200" height="750" />
            </div>
            <b>{name}</b>
            <p>{desc}</p>
          </a>)}
        </div>
      </section>

      <section className="hv2-sw-plans" id="forfaits" aria-label="Forfaits">
        <div className="phead"><h2 data-hv2>Des forfaits <em>clairs.</em></h2><p data-hv2>Premier mois de corrections inclus.</p></div>
        {PLANS.map((p) => <article key={p.name} className={p.rec ? 'plan rec' : 'plan'} data-hv2>
          {p.rec && <span className="badge">Recommandé</span>}
          <span className="k">{p.name}</span>
          <b>{p.price}</b>
          <p>{p.lead}</p>
          <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </article>)}
        <p className="note" data-hv2>Paiement en deux versements : 50 % à la signature, 50 % à la mise en ligne.</p>
      </section>

      <section className="hv2-sw-steps" aria-label="Comment ça se passe">
        <h2 data-hv2>Comment ça se passe</h2>
        <ol>{STEPS.map(([n, t, d]) => <li key={n} data-hv2><span>{n}</span><b>{t}</b><p>{d}</p></li>)}</ol>
        <p className="note" data-hv2>Après le premier mois : 150 $ ouvre quatre semaines d’ajustements, puis 70 $ de l’heure.</p>
      </section>

      <section className="hv2-contact" id="formulaire" aria-labelledby="sw-contact-title">
        <h2 id="sw-contact-title" data-hv2>Parlons de <em>votre site.</em></h2>
        <div className="cgrid">
          <div className="info">
            <a className="big" href={BRAND.phoneHref}>{BRAND.phone}</a>
            <span className="big">{BRAND.email}</span>
            <span>416, avenue Iberville, Sept-Îles (Québec)</span>
            <span>Je réponds moi-même.</span>
          </div>
          <ContactForm prefillType="Sites web" onOpenPrivacy={() => setPrivacyOpen(true)} resetKey="sites-web-contact" />
        </div>
        <svg className="wave" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true"><path d="M-40,140 C260,160 420,40 720,70 C1000,98 1160,20 1480,30" fill="none" stroke="#9F1204" strokeWidth="44" strokeLinecap="round" /></svg>
        <footer className="hv2-foot">
          <nav aria-label="Pages du site">
            <a href="/">Accueil</a><a href="/services">Services</a><a href="/realisations">Réalisations</a><a href="/systemes-ia">Systèmes IA</a><a href="/#a-propos">À propos</a><a href={BRAND.schoolPortal}>Photos scolaires</a>
            <a href={BRAND.facebook}>Facebook</a><a href={BRAND.instagram}>Instagram</a>
            <button type="button" onClick={() => setPrivacyOpen(true)}>Confidentialité</button>
          </nav>
          <p>Behn Cedeno Jedy, faisant affaire sous Behn J. Productions · NEQ 2280834021 · 416, avenue Iberville, Sept-Îles (Québec) · {BRAND.email}</p>
          <p className="sig">Behn J. Productions — Chaque détail compte.</p>
        </footer>
      </section>
    </main>
    <NoelPopup />
    <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
  </div>;
}
export default SitesWebPage;

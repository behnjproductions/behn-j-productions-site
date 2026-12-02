import { useEffect, useRef, useState } from 'react';
import { List, X } from '@phosphor-icons/react';
import { PrivacyModal } from './ContactForm.jsx';
import { NoelPopup } from './NoelPopup.jsx';
import { SiteFooter } from './SiteFooter.jsx';
import './home-v2.css';
import { useLuxeMotion } from './motion.js';

// Page « À propos » — même design que l'accueil (décembre 2026), page à part entière.

const TEAM = [['behn-j', 'Behn Jedy', 'Directeur de production'], ['danysa-regis-labbe', 'Danysa Régis-Labbé', 'Directrice adjointe'], ['leon-nyeningabo', 'Léon Nyeningabo', 'Assistant photographe']];

const NAV = [['Accueil', '/'], ['Services', '/services'], ['Réalisations', '/realisations'], ['Sites web', '/sites-web'], ['À propos', '/a-propos']];

export function AProposPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const rootRef = useRef(null);
  useLuxeMotion(rootRef);

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return <div className="hv2 hv2-page" ref={rootRef}>
    <a className="hv2-skip" href="#contenu">Aller au contenu</a>
    <header className="hv2-top solid">
      <div className="hv2-brand">
        <a className="hv2-logo" href="/" aria-label="Behn J. Productions — Accueil">
          <img className="light" src="/assets/home/logo-white.png" alt="" />
          <img className="dark" src="/assets/behn-j-logo-transparent.png" alt="Behn J. Productions" />
        </a>
        <span className="hv2-tag" aria-hidden="true">Chaque détail compte</span>
      </div>
      <nav id="hv2-nav" className={menuOpen ? 'hv2-nav open' : 'hv2-nav'} aria-label="Navigation principale">
        {NAV.map(([title, href]) => <a key={href} href={href} aria-current={href === '/a-propos' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{title}</a>)}
        <a className="hv2-btn" href="/contact" onClick={() => setMenuOpen(false)}>Me joindre</a>
      </nav>
      <a className="hv2-btn hv2-btn-m" href="/contact">Me joindre</a>
      <button className="hv2-menu" type="button" aria-expanded={menuOpen} aria-controls="hv2-nav" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={26} /> : <List size={26} />}</button>
    </header>

    <main id="contenu">
      <section className="hv2-about" id="a-propos" aria-labelledby="hv2-about-title">
        <div className="ph" data-hv2><img src="/assets/about/about-production.webp" alt="Behn Jedy avec sa caméra, en tournage" decoding="async" /></div>
        <div className="txt">
          <div className="k" data-hv2>À propos</div>
          <h1 id="hv2-about-title" data-hv2>Une caméra. Une passion. <em>Une histoire.</em></h1>
          <p data-hv2>Tout a commencé en 2011, à La Vega, en République dominicaine. Mon groupe d’artistes avait des chansons et des idées, mais personne pour les mettre en images. J’ai pris la petite caméra Flip de mon père, et j’ai découvert une passion.</p>
          <p data-hv2>En 2013, j’ai fondé Cede Films. En 2024, avec l’appui essentiel de mon épouse, l’aventure est devenue Behn J. Productions, ici, au Canada.</p>
          <p data-hv2>Aujourd’hui, à Sept-Îles, j’accompagne familles, entreprises, écoles, artistes et organisations. Mon approche reste la même : créer un climat de confiance, capter l’émotion vraie et soigner chaque détail.</p>
          <div className="stats" data-hv2><span><b data-count="13" data-suffix="+">13+</b>années d’expérience</span><span><b data-count="200" data-suffix="+">200+</b>clients accompagnés</span></div>
          <div className="team" data-hv2>
            {TEAM.map(([img, name, role]) => <figure key={img}><img src={`/assets/team/${img}.webp`} alt={`${name}, ${role.toLowerCase()}`} loading="lazy" decoding="async" /><figcaption><b>{name}</b><span>{role}</span></figcaption></figure>)}
          </div>
        </div>
      </section>
      <section className="hv2-about-cta">
        <h2 data-hv2>Votre histoire mérite <em>d’être racontée.</em></h2>
        <a className="hv2-sw-btn" href="/contact" data-hv2>Me joindre</a>
      </section>
      <div className="hv2-about-foot"><SiteFooter onOpenPrivacy={() => setPrivacyOpen(true)} /></div>
    </main>
    <NoelPopup />
    <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
  </div>;
}
export default AProposPage;

import { useEffect, useRef, useState } from 'react';
import { List, X } from '@phosphor-icons/react';
import { PrivacyModal } from './ContactForm.jsx';
import { NoelPopup } from './NoelPopup.jsx';
import { SiteFooter } from './SiteFooter.jsx';
import './home-v2.css';

// Coquille commune des pages au nouveau design (décembre 2026) : en-tête, révélations, pied de page.
export const NAV = [['Accueil', '/'], ['Services', '/services'], ['Réalisations', '/realisations'], ['Sites web', '/sites-web'], ['À propos', '/a-propos']];

export function SiteHeader({ current, solid = true, menuOpen, setMenuOpen }) {
  return <header className={solid || menuOpen ? 'hv2-top solid' : 'hv2-top'}>
    <div className="hv2-brand">
      <a className="hv2-logo" href="/" aria-label="Behn J. Productions — Accueil">
        <img className="light" src="/assets/home/logo-white.png" alt="" />
        <img className="dark" src="/assets/behn-j-logo-transparent.png" alt="Behn J. Productions" />
      </a>
      <span className="hv2-tag" aria-hidden="true">Chaque détail compte</span>
    </div>
    <nav id="hv2-nav" className={menuOpen ? 'hv2-nav open' : 'hv2-nav'} aria-label="Navigation principale">
      {NAV.map(([title, href]) => <a key={href} href={href} aria-current={href === current ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{title}</a>)}
      <a className="hv2-btn" href="/contact" onClick={() => setMenuOpen(false)}>Me joindre</a>
    </nav>
    <a className="hv2-btn hv2-btn-m" href="/contact">Me joindre</a>
    <button className="hv2-menu" type="button" aria-expanded={menuOpen} aria-controls="hv2-nav" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={26} /> : <List size={26} />}</button>
  </header>;
}

export function useReveal(rootRef) {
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
    return () => observer?.disconnect();
  }, [rootRef]);
}

// Page complète : en-tête plein, contenu, pied de page Gnosys, barre de promotion, politique.
export function SitePage({ current, children, footerBg = 'var(--soft)' }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const rootRef = useRef(null);
  useReveal(rootRef);
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <div className="hv2 hv2-page" ref={rootRef}>
    <a className="hv2-skip" href="#contenu">Aller au contenu</a>
    <SiteHeader current={current} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
    <main id="contenu">{typeof children === 'function' ? children({ openPrivacy: () => setPrivacyOpen(true) }) : children}</main>
    <div className="hv2-page-foot" style={{ background: footerBg }}><SiteFooter onOpenPrivacy={() => setPrivacyOpen(true)} /></div>
    <NoelPopup />
    <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
  </div>;
}

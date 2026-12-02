import { useEffect, useRef, useState } from 'react';
import { List, X } from '@phosphor-icons/react';
import { BRAND } from './brand.js';
import { CONTACT_TYPES, ContactForm, PrivacyModal } from './ContactForm.jsx';
import { NoelPopup } from './NoelPopup.jsx';
import { SiteFooter } from './SiteFooter.jsx';
import './home-v2.css';

// Page « Contact » — même design que l'accueil (décembre 2026), page à part entière.

const NAV = [['Accueil', '/'], ['Services', '/#services'], ['Réalisations', '/#realisations'], ['Sites web', '/sites-web'], ['À propos', '/#a-propos']];

export function ContactPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [prefillType, setPrefillType] = useState('');
  const rootRef = useRef(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('type');
    if (CONTACT_TYPES.includes(requested)) setPrefillType(requested);
    rootRef.current.classList.add('js');
    rootRef.current.querySelectorAll('[data-hv2]').forEach((el) => el.classList.add('in'));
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
        {NAV.map(([title, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{title}</a>)}
        <a className="hv2-btn" href="/contact" aria-current="page" onClick={() => setMenuOpen(false)}>Me joindre</a>
      </nav>
      <a className="hv2-btn hv2-btn-m" href="#formulaire">Me joindre</a>
      <button className="hv2-menu" type="button" aria-expanded={menuOpen} aria-controls="hv2-nav" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={26} /> : <List size={26} />}</button>
    </header>

    <main id="contenu">
      <section className="hv2-contact hv2-contact-page" id="formulaire" aria-labelledby="contact-title">
        <div className="k" data-hv2>Contact — Sept-Îles, Côte-Nord</div>
        <h1 id="contact-title" data-hv2>Parlons de <em>votre projet.</em></h1>
        <div className="cgrid">
          <div className="info">
            <a className="big" href={BRAND.phoneHref}>{BRAND.phone}</a>
            <span className="big">{BRAND.email}</span>
            <span>416, avenue Iberville, Sept-Îles (Québec)</span>
            <span>Je réponds moi-même, en général dans la journée.</span>
            <span className="soc"><a href={BRAND.facebook}>Facebook</a> · <a href={BRAND.instagram}>Instagram</a></span>
          </div>
          <ContactForm key={prefillType} prefillType={prefillType} onOpenPrivacy={() => setPrivacyOpen(true)} resetKey="contact-page" />
        </div>
        <svg className="wave" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true"><path d="M-40,140 C260,160 420,40 720,70 C1000,98 1160,20 1480,30" fill="none" stroke="#9F1204" strokeWidth="44" strokeLinecap="round" /></svg>
        <SiteFooter onOpenPrivacy={() => setPrivacyOpen(true)} />
      </section>
    </main>
    <NoelPopup />
    <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
  </div>;
}
export default ContactPage;

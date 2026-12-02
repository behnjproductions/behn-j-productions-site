import { BRAND } from './brand.js';

// Pied de page style Gnosys : logo, trois colonnes de liens, ligne légale.
export function SiteFooter({ onOpenPrivacy }) {
  return <footer className="hv2-foot">
    <div className="cols">
      <a className="flogo" href="/" aria-label="Behn J. Productions — Accueil"><img src="/assets/behn-j-logo-transparent.png" alt="Behn J. Productions" loading="lazy" /></a>
      <nav aria-label="Services">
        <b>Services</b>
        <a href="/#services">Photographie</a>
        <a href="/#services">Vidéo et webdiffusion</a>
        <a href="/sites-web">Sites web</a>
        <a href="/systemes-ia">Systèmes IA</a>
        <a href={BRAND.schoolPortal}>Photos scolaires</a>
      </nav>
      <nav aria-label="Behn J. Productions">
        <b>Behn J. Productions</b>
        <a href="/#realisations">Réalisations</a>
        <a href="/#a-propos">À propos</a>
        <a href="/contact">Me joindre</a>
        <a href={BRAND.facebook}>Facebook</a>
        <a href={BRAND.instagram}>Instagram</a>
      </nav>
      <nav aria-label="Légal">
        <b>Légal</b>
        <button type="button" onClick={onOpenPrivacy}>Politique de confidentialité</button>
        <a href="/contact">{BRAND.email}</a>
        <a href={BRAND.phoneHref}>{BRAND.phone}</a>
      </nav>
    </div>
    <div className="legal">
      <p>Behn J. Productions est un nom d’entreprise de Behn Cedeno Jedy · NEQ 2280834021 · 416, avenue Iberville, Sept-Îles (Québec) G4R 2E2 · {BRAND.email}</p>
      <p>© 2026 Behn J. Productions — Chaque détail compte. Fait au Québec.</p>
    </div>
  </footer>;
}
export default SiteFooter;

import { useEffect, useState } from 'react';
import { X } from '@phosphor-icons/react';

// Barre de promotion fixée en bas au centre, sur toutes les pages au nouveau design.
// Pour une nouvelle offre : ajouter une entrée à PROMOS (dates en heure du Québec).
// La première promo active aujourd'hui s'affiche ; aucune promo active = aucune barre.
const PROMOS = [
  {
    id: 'noel-2026',
    start: '2026-11-01T00:00:00-05:00',
    end: '2026-12-14T00:00:00-05:00',
    kicker: 'Portraits de Noël',
    title: 'Galeries Montagnaises',
    details: '10 au 13 décembre · Dès 10 h · Sans réservation',
    img: '/assets/home/noel-popup.webp',
    type: 'Famille',
    cta: 'Plus d’infos',
  },
  {
    id: 'bal-2027',
    start: '2026-12-22T00:00:00-05:00',
    end: '2027-05-30T00:00:00-04:00',
    kicker: 'Bal des finissants 2027',
    title: 'Ta séance photo avant le bal',
    details: 'Places limitées le jour du bal',
    img: '/assets/v3/promo/bal-2027-vignette.webp',
    type: 'Bal de finissants',
    cta: 'Réserver',
  },
  // Exemple pour plus tard (remplir avec la vraie offre avant de l'activer) :
  // { id: 'finissants-uqac-2027', start: '2027-01-15T00:00:00-05:00', end: '2027-02-28T00:00:00-05:00',
  //   kicker: 'Finissants UQAC', title: '…', details: '…', img: '/assets/…', type: 'École', cta: 'Réserver' },
];

function activePromo() {
  const now = Date.now();
  return PROMOS.find((p) => now >= new Date(p.start).getTime() && now < new Date(p.end).getTime());
}

export function PromoBar({ onMore }) {
  const [promo, setPromo] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const p = activePromo();
    if (!p) return undefined;
    try { if (sessionStorage.getItem(`bjp-promo-${p.id}`)) return undefined; } catch { /* stockage indisponible */ }
    const t = setTimeout(() => { setPromo(p); requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true))); }, 1500);
    return () => clearTimeout(t);
  }, []);

  if (!promo) return null;
  const close = () => {
    setOpen(false);
    try { sessionStorage.setItem(`bjp-promo-${promo.id}`, '1'); } catch { /* rien */ }
    setTimeout(() => setPromo(null), 500);
  };

  return <><div className="hv2-xmas-space" aria-hidden="true" /><aside className={open ? 'hv2-xmas open' : 'hv2-xmas'} aria-label={promo.kicker}>
    <img src={promo.img} alt="" width="360" height="450" />
    <div className="txt">
      <span className="k">{promo.kicker}</span>
      <p><b>{promo.title}</b> · {promo.details}</p>
    </div>
    <a href={`/contact?type=${encodeURIComponent(promo.type)}`} onClick={(e) => { if (onMore) { e.preventDefault(); onMore(promo.type); } }}>{promo.cta} <i aria-hidden="true">→</i></a>
    <button type="button" className="x" onClick={close} aria-label="Fermer"><X size={16} /></button>
  </aside></>;
}

export const NoelPopup = PromoBar;
export default PromoBar;

import { useEffect, useState } from 'react';
import { X } from '@phosphor-icons/react';

// Carte « Portraits de Noël » — s'affiche 4 s après l'arrivée, une fois par visite,
// et disparaît d'elle-même après le 13 décembre 2026.
const END = new Date('2026-12-14T00:00:00-05:00');
const KEY = 'bjp-noel-2026-ferme';

export function NoelPopup({ onMore }) {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (Date.now() >= END.getTime()) return undefined;
    try { if (sessionStorage.getItem(KEY)) return undefined; } catch { /* stockage indisponible */ }
    const t = setTimeout(() => { setShow(true); requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true))); }, 4000);
    return () => clearTimeout(t);
  }, []);

  if (!show) return null;
  const close = () => {
    setOpen(false);
    try { sessionStorage.setItem(KEY, '1'); } catch { /* rien */ }
    setTimeout(() => setShow(false), 500);
  };
  const more = () => { close(); onMore?.(); };

  return <aside className={open ? 'hv2-xmas open' : 'hv2-xmas'} aria-label="Portraits de Noël">
    <img src="/assets/home/noel-popup.webp" alt="Portrait de famille devant un décor de Noël" width="360" height="450" />
    <div className="txt">
      <span className="k">Portraits de Noël</span>
      <b>Galeries Montagnaises</b>
      <p>10 au 13 décembre · Dès 10 h<br />Sans réservation</p>
      <a href="/#formulaire" onClick={(e) => { if (onMore) { e.preventDefault(); more(); } else close(); }}>Plus d’infos <i aria-hidden="true">→</i></a>
    </div>
    <button type="button" className="x" onClick={close} aria-label="Fermer"><X size={16} /></button>
  </aside>;
}
export default NoelPopup;

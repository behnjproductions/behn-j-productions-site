import { useEffect, useState } from 'react';
import { X } from '@phosphor-icons/react';

// Carte « Portraits de Noël » — s'affiche 1,5 s après l'arrivée, fixée en bas au centre pendant tout le défilement, une fois par visite,
// et disparaît d'elle-même après le 13 décembre 2026.
const END = new Date('2026-12-14T00:00:00-05:00');
const KEY = 'bjp-noel-2026-ferme';

export function NoelPopup({ onMore }) {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (Date.now() >= END.getTime()) return undefined;
    try { if (sessionStorage.getItem(KEY)) return undefined; } catch { /* stockage indisponible */ }
    const t = setTimeout(() => { setShow(true); requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true))); }, 1500);
    return () => clearTimeout(t);
  }, []);

  if (!show) return null;
  const close = () => {
    setOpen(false);
    try { sessionStorage.setItem(KEY, '1'); } catch { /* rien */ }
    setTimeout(() => setShow(false), 500);
  };
  const more = () => onMore?.();

  return <><div className="hv2-xmas-space" aria-hidden="true" /><aside className={open ? 'hv2-xmas open' : 'hv2-xmas'} aria-label="Portraits de Noël">
    <img src="/assets/home/noel-popup.webp" alt="" width="360" height="450" />
    <div className="txt">
      <span className="k">Portraits de Noël</span>
      <p><b>Galeries Montagnaises</b> · 10 au 13 décembre · Dès 10 h · Sans réservation</p>
    </div>
    <a href="/contact?type=Famille" onClick={(e) => { if (onMore) { e.preventDefault(); more(); } }}>Plus d’infos <i aria-hidden="true">→</i></a>
    <button type="button" className="x" onClick={close} aria-label="Fermer"><X size={16} /></button>
  </aside></>;
}
export default NoelPopup;

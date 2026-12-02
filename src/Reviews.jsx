import { useEffect, useState } from 'react';

// Avis Google réels (fiche Behn J productions, 5,0 · 7 avis, relevés le 2 décembre 2026).
// Textes repris tels quels, seules les fautes de frappe sont corrigées.
const REVIEWS = [
  ['Les photos sont vraiment belles, on voit toutes les émotions de la cérémonie. Merci Behn pour ton excellent travail professionnel.', 'Denis Maisonneuve'],
  ['Très belle expérience. Nous reprendrons Behn J. Productions. Très professionnel !', 'Vanessa Montigny'],
  ['Bon photographe. Il a vraiment pris le temps avec moi pour essayer plusieurs poses.', 'Jesse Robitaille'],
];
export const GOOGLE_PLACE = 'https://www.google.com/maps/place/Behn+J+productions/@50.2098374,-66.3765251,17z/data=!4m6!3m5!1s0x4c91dfd41b427ed7:0x9d646023fb581e09!8m2!3d50.2098374!4d-66.3765251';

export function Reviews() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % REVIEWS.length), 6500);
    return () => clearInterval(t);
  }, [paused]);
  return <section className="hv2-rev" aria-label="Avis Google" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)}>
    <div className="ph" data-hv2><img src="/assets/about/about-action.webp" alt="Behn Jedy photographie un événement" loading="lazy" decoding="async" /></div>
    <div>
      <div className="score" data-hv2><span className="stars" aria-hidden="true">★★★★★</span><b>5,0</b><span>· 7 avis Google</span></div>
      <div className="rq" aria-live="polite">
        {REVIEWS.map(([q, who], n) => <figure key={who} className={n === i ? 'on' : ''} aria-hidden={n !== i}>
          <blockquote>« {q} »</blockquote>
          <figcaption>{who}</figcaption>
        </figure>)}
      </div>
      <div className="dots" role="tablist" aria-label="Choisir un avis">
        {REVIEWS.map(([, who], n) => <button key={who} type="button" role="tab" aria-selected={n === i} aria-label={`Avis de ${who}`} onClick={() => setI(n)} />)}
      </div>
      <a className="hv2-more" href={GOOGLE_PLACE} target="_blank" rel="noopener">Lire tous les avis sur Google <i /></a>
    </div>
  </section>;
}
export default Reviews;

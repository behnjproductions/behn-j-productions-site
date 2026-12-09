import { useEffect, useRef, useState } from 'react';
import { BRAND } from '../brand.js';
import { CONTACT_TYPES, ContactForm, PrivacyModal } from '../ContactForm.jsx';
import { PromoBar } from '../NoelPopup.jsx';
import '../home-v2.css';
import './v3.css';

// Site v3 (décembre 2026) : en-tête, menu plein écran, contact et pied de page communs.

export function Arrow({ dir }) {
  return <i className={dir || undefined}><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><use href="#v3ar" /></svg></i>;
}

export function Btn({ href, children, ghost, dir, ...rest }) {
  return <a className={ghost ? 'btn g' : 'btn p'} href={href} {...rest}>{children}<Arrow dir={dir} /></a>;
}

const RM = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
const lenis = () => (typeof window !== 'undefined' ? window.__v3lenis : null);

export function scrollToEl(el) {
  if (!el) return;
  const l = lenis();
  if (l) l.scrollTo(el, { offset: -80, duration: 1.3 });
  else el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth' });
}

function count(b) {
  const n = +b.dataset.n, s = b.dataset.s || '';
  if (RM()) { b.textContent = n + s; return; }
  let t0;
  const f = (t) => { t0 ??= t; const p = Math.min((t - t0) / 1400, 1); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))) + s; if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

// Révélations au défilement, compteurs, mots qui s'allument, défilement doux et traînée du curseur.
function useV3Motion(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const reduced = RM();
    const cleanups = [];

    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      e.target.querySelectorAll('[data-n]').forEach(count);
    }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    const watch = () => root.querySelectorAll('.rv:not(.in)').forEach((el) => io.observe(el));
    root.querySelectorAll('.v3hero .rv').forEach((el, i) => { el.style.transitionDelay = `${i * 0.08}s`; });
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(root, { childList: true, subtree: true });
    cleanups.push(() => { io.disconnect(); mo.disconnect(); });

    const hd = root.querySelector('.hd');
    const words = root.querySelector('.words');
    const ws = words ? [...words.children] : [];
    const onScroll = () => {
      hd?.classList.toggle('s', window.scrollY > 30 || root.classList.contains('open'));
      if (!words) return;
      const r = words.getBoundingClientRect();
      const p = Math.min(Math.max((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35), 0), 1);
      const k = Math.round(p * ws.length);
      ws.forEach((s, i) => s.classList.toggle('on', reduced || i < k));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    cleanups.push(() => window.removeEventListener('scroll', onScroll));

    // Défilement doux (Lenis), chargé seulement si l'animation est permise.
    let raf = 0, dead = false;
    if (!reduced && !window.__v3lenis) {
      const start = () => {
        if (dead || !window.Lenis) return;
        const l = new window.Lenis({ lerp: 0.09 });
        window.__v3lenis = l;
        const loop = (t) => { l.raf(t); raf = requestAnimationFrame(loop); };
        raf = requestAnimationFrame(loop);
      };
      if (window.Lenis) start();
      else {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js';
        s.async = true;
        s.onload = start;
        document.head.appendChild(s);
      }
      cleanups.push(() => { dead = true; cancelAnimationFrame(raf); window.__v3lenis?.destroy(); window.__v3lenis = null; });
    }

    // Liens vers une section de la même page : défilement doux.
    const onClick = (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
      const id = decodeURIComponent(url.hash.slice(1));
      const el = id && id !== 'top' ? document.getElementById(id) : null;
      if (!el && id !== 'top' && url.hash) return;
      e.preventDefault();
      root.dispatchEvent(new CustomEvent('v3close'));
      if (el) scrollToEl(el);
      else { const l = lenis(); l ? l.scrollTo(0) : window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
      history.replaceState(null, '', url.hash && id !== 'top' ? url.hash : url.pathname + url.search);
    };
    root.addEventListener('click', onClick);
    cleanups.push(() => root.removeEventListener('click', onClick));

    // Arrivée avec une ancre (#contact, #forfaits…) : on se place sous l'en-tête.
    if (location.hash.length > 1) {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) setTimeout(() => { const y = el.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo(0, y); }, 60);
    }

    // Traînée ambrée derrière la souris.
    const cv = root.querySelector('.trail');
    if (cv && !reduced && window.matchMedia('(pointer:fine)').matches) {
      const c = cv.getContext('2d'), pts = [];
      let W, H, id;
      const rs = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; };
      rs();
      const mv = (e) => { pts.push({ x: e.clientX * devicePixelRatio, y: e.clientY * devicePixelRatio, l: 1 }); if (pts.length > 26) pts.shift(); };
      const dr = () => {
        c.clearRect(0, 0, W, H);
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i]; p.l -= 0.035; if (p.l <= 0) continue;
          c.beginPath(); c.arc(p.x, p.y, (2 + 5 * p.l * (i / pts.length)) * devicePixelRatio, 0, 7);
          c.fillStyle = `rgba(255,182,4,${0.55 * p.l * (i / pts.length)})`; c.fill();
        }
        id = requestAnimationFrame(dr);
      };
      window.addEventListener('resize', rs);
      window.addEventListener('pointermove', mv, { passive: true });
      id = requestAnimationFrame(dr);
      cleanups.push(() => { cancelAnimationFrame(id); window.removeEventListener('resize', rs); window.removeEventListener('pointermove', mv); });
    }

    return () => cleanups.forEach((f) => f());
  }, [rootRef]);
}

const SERVICE_LINKS = [['Mariages', '/services#photographie'], ['Séances photo', '/services#photographie'], ['Portraits professionnels', '/services#photographie'], ['Événements et entreprises', '/services#photographie'], ['Vidéo', '/services#video'], ['Webdiffusion', '/services#webdiffusion'], ['Sites web', '/sites-web'], ['Systèmes sur mesure', '/systemes-ia']];
const cat = (c) => `/realisations?cat=${encodeURIComponent(c)}`;
const FOR_WHO = [['Communautés autochtones', cat('Culture et communautés')], ['Entreprises et organismes', cat('Corporatif')], ['Écoles et finissants', cat('Scolaire et sportif')], ['Mariages et familles', cat('Mariages')], ['Artistes et festivals', cat('Culture et communautés')], ['Séances et portraits', cat('Séances')]];

function Menu({ onPrivacy }) {
  return <div className="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu principal"><div className="mn">
    <small>Navigation</small>
    <div className="mg">
      <div className="intro"><p className="big">Des images qui restent, <span>pour les gens d’ici.</span></p><i className="ln" /><p>Photo, vidéo, webdiffusion et sites web, depuis Sept-Îles, partout sur la Côte-Nord.</p></div>
      <div><h4>Découvrir</h4><ul>
        <li><a href="/">Accueil</a></li><li><a href="/realisations">Réalisations</a></li><li><a href="/a-propos">À propos</a></li>
        <li><a href="/a-propos#equipe">Rencontrez l’équipe</a></li><li><a href="/#approche">L’approche</a></li><li><a href="/contact">Contact</a></li>
      </ul></div>
      <div><h4>Services</h4><ul className="two">{SERVICE_LINKS.map(([t, h]) => <li key={t}><a href={h}>{t}</a></li>)}</ul>
        <a className="feat" href="/services#photographie"><img src="/assets/v3/sel_10.webp" alt="" loading="lazy" /><strong>Séances photo sur la Côte-Nord</strong><span>Réserver une séance, dès 125 $<i><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><use href="#v3ar" /></svg></i></span></a></div>
      <div><h4>Pour qui</h4><ul>{FOR_WHO.map(([t, h]) => <li key={t}><a href={h}>{t}</a></li>)}<li><a href={BRAND.schoolPortal}>Parents : photos scolaires</a></li></ul></div>
    </div>
    <div className="mbar">
      <div><span className="ico"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg></span><div><b>Ancré à Sept-Îles</b><small>Partout sur la Côte-Nord, en quelques minutes.</small></div></div>
      <div><span className="ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg></span><div><b>Livraison en 4 jours</b><small>Photos d’événement, ou dès le lendemain en express.</small></div></div>
      <div className="go"><p>Un projet en tête&nbsp;?</p><a href="/contact" data-popup><span><b>Démarrer un projet</b><small>Planifier un appel pour en discuter</small></span><i><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><use href="#v3ar" /></svg></i></a></div>
    </div>
    <div className="mft"><div><button type="button" onClick={onPrivacy}>Politique de confidentialité (Loi 25)</button><a href="/contact?type=Autre%20demande">Accès à vos renseignements</a></div><div><a href="/contact">{BRAND.email}</a><a href={BRAND.phoneHref}>{BRAND.phone}</a></div></div>
  </div></div>;
}

export function ContactSection({ title, intro, prefill }) {
  const [type, setType] = useState(prefill || '');
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('type');
    if (CONTACT_TYPES.includes(t)) setType(t);
  }, []);
  return <section className="ct" id="contact" aria-labelledby="ct-title"><div className="cbg" aria-hidden="true"><img src="/assets/v3/sel_12.webp" alt="" loading="lazy" /></div><div className="wrap">
    <div><h2 id="ct-title">{title || <>Un projet en tête&nbsp;? Parlons-en<span className="dot">.</span></>}</h2>
      <p className="cti">{intro || 'Une idée encore floue ou un mandat bien défini : on commence là où vous en êtes. Je réponds moi-même, en général dans la journée.'}</p>
      <div className="co">
        <div><span>Téléphone</span><a href={BRAND.phoneHref}><b>{BRAND.phone}</b></a></div>
        <div><span>Courriel</span><a href="#formulaire"><b>{BRAND.email}</b></a></div>
        <div><span>Studio</span><b>416, av. Iberville, Sept-Îles</b></div>
        <div><span>Horaire</span><b>Du lundi au samedi, sur rendez-vous</b></div>
        <div><span>Réseaux</span><b><a href={BRAND.facebook}>Facebook</a> · <a href={BRAND.instagram}>Instagram</a></b></div>
      </div></div>
    <div id="formulaire"><V3Form type={type} /></div>
  </div></section>;
}

// Le formulaire réel (Netlify project-contact + consentement), avec l'ouverture de la politique.
function V3Form({ type }) {
  return <ContactForm key={type} prefillType={type} onOpenPrivacy={() => window.dispatchEvent(new CustomEvent('v3privacy'))} resetKey={type} />;
}

function Footer({ onPrivacy }) {
  return <footer className="ft"><div className="wrap">
    <div className="fg">
      <div><img src="/assets/v3/logo-cream.png" alt="Behn J. Productions" width="900" height="444" loading="lazy" /><p>Photographie, vidéo, webdiffusion et sites web à Sept-Îles. Chaque détail compte.</p></div>
      <div><h4>Services</h4><ul><li><a href="/services#photographie">Photographie</a></li><li><a href="/services#video">Vidéo et webdiffusion</a></li><li><a href="/sites-web">Sites web</a></li><li><a href="/systemes-ia">Systèmes sur mesure</a></li><li><a href={BRAND.schoolPortal}>Photos scolaires</a></li></ul></div>
      <div><h4>Studio</h4><ul><li><a href="/realisations">Réalisations</a></li><li><a href="/a-propos">À propos</a></li><li><a href="/contact">Contact</a></li><li><a href={BRAND.facebook}>Facebook</a></li><li><a href={BRAND.instagram}>Instagram</a></li></ul></div>
      <div><h4>Légal</h4><ul><li><button type="button" onClick={onPrivacy}>Politique de confidentialité</button></li><li><a href="/contact?type=Autre%20demande">Accès à vos renseignements</a></li><li><a href={BRAND.phoneHref}>{BRAND.phone}</a></li></ul></div>
    </div>
    <div className="wm" aria-hidden="true">Behn J.</div>
    <div className="lg2"><span>© 2026 Behn J. Productions · NEQ 2280834021 · Chaque détail compte.</span><span>416, av. Iberville, Sept-Îles (Québec) G4R 2E2 · {BRAND.email}</span></div>
  </div></footer>;
}

export function V3Page({ children, home, contactTitle, contactIntro, noContact, prefill }) {
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const popRef = useRef(null);
  useV3Motion(rootRef);

  useEffect(() => {
    const root = rootRef.current;
    const close = () => setOpen(false);
    const priv = () => setPrivacy(true);
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    root.addEventListener('v3close', close);
    window.addEventListener('v3privacy', priv);
    window.addEventListener('keydown', key);
    return () => { root.removeEventListener('v3close', close); window.removeEventListener('v3privacy', priv); window.removeEventListener('keydown', key); };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    root.classList.toggle('open', open);
    root.querySelector('.hd')?.classList.toggle('s', open || window.scrollY > 30);
    const l = window.__v3lenis;
    if (open) { l?.stop(); const t = setTimeout(() => root.querySelector('#menu a')?.focus(), 500); return () => clearTimeout(t); }
    l?.start();
    return undefined;
  }, [open]);

  useEffect(() => {
    const d = popRef.current;
    if (!d) return undefined;
    if (formOpen && !d.open) { d.showModal(); window.__v3lenis?.stop(); }
    if (!formOpen && d.open) d.close();
    return undefined;
  }, [formOpen]);

  useEffect(() => {
    const onPop = (e) => { const a = e.target.closest('[data-popup]'); if (!a) return; e.preventDefault(); setOpen(false); setFormOpen(true); };
    const root = rootRef.current;
    root.addEventListener('click', onPop, true);
    return () => root.removeEventListener('click', onPop, true);
  }, []);

  return <div className="v3" ref={rootRef}>
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><symbol id="v3ar" viewBox="0 0 20 20"><path d="M6 14 14 6M7.5 6H14v6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></symbol></svg>
    <noscript><style>{'.v3 .rv{opacity:1!important;transform:none!important}.v3 .ph img{transform:none!important}.v3 .words span{color:inherit!important}'}</style></noscript>
    <a className="skip" href="#contenu">Aller au contenu</a>
    <header className="hd"><div className="wrap">
      <a className="lg" href={home ? '#top' : '/'} aria-label="Behn J. Productions, accueil"><img src="/assets/v3/logo.png" alt="Behn J. Productions" width="900" height="444" /></a>
      <nav aria-label="Actions"><a className="btn p call" href="/contact" aria-haspopup="dialog" onClick={(e) => { e.preventDefault(); setOpen(false); setFormOpen(true); }}>Contact<Arrow /></a>
        <button className="mb" type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}><span>{open ? 'Fermer' : 'Menu'}</span><b><span /><span /></b></button></nav>
    </div></header>
    <Menu onPrivacy={() => { setOpen(false); setPrivacy(true); }} />
    <main id="contenu">
      {children}
      {!noContact && <ContactSection title={contactTitle} intro={contactIntro} prefill={prefill} />}
    </main>
    <Footer onPrivacy={() => setPrivacy(true)} />
    <PromoBar />
    <canvas className="trail" aria-hidden="true" />
    {!formOpen && <PrivacyModal open={privacy} onClose={() => setPrivacy(false)} />}
    <dialog className="pop" ref={popRef} aria-labelledby="pop-title" data-lenis-prevent onClose={() => { setFormOpen(false); window.__v3lenis?.start(); }} onMouseDown={(e) => { if (e.target === e.currentTarget) setFormOpen(false); }}>
      <div className="popin">
        <button type="button" className="popx" onClick={() => setFormOpen(false)} aria-label="Fermer le formulaire"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        <h2 id="pop-title">Écrivez-moi<span className="dot">.</span></h2>
        <p className="popi">Quelques lignes suffisent. Je vous réponds moi-même, en général dans la journée.</p>
        <p className="popc"><a href={BRAND.phoneHref}>{BRAND.phone}</a><span>{BRAND.email}</span></p>
        {formOpen && <V3Form type="" />}
      </div>
      {formOpen && <PrivacyModal open={privacy} onClose={() => setPrivacy(false)} />}
    </dialog>
  </div>;
}

export function PageHero({ img, title, children, pos }) {
  return <header className="vh"><div className="bgi" aria-hidden="true"><img src={`/assets/v3/${img}.webp`} alt="" style={pos ? { objectPosition: pos } : undefined} /></div><div className="wrap">
    <a className="crumb" href="/"><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><use href="#v3ar" /></svg>Accueil</a>
    <h1>{title}<span className="dot">.</span></h1>
    {children}
  </div></header>;
}

export function Steps({ title = 'Comment ça se passe', items, note }) {
  return <section className="steps"><div className="wrap"><h2>{title}</h2><div className="sp">
    {items.map(([h, p]) => <div key={h}><h3>{h}</h3><p>{p}</p></div>)}
  </div>{note && <p className="pnote" style={{ color: '#CDBFB2' }}>{note}</p>}</div></section>;
}

import { useEffect } from 'react';

// « Que la page ait de la vie » — mouvements communs aux pages au nouveau design (décembre 2026).
// Tout est désactivé quand le visiteur demande moins d'animations (prefers-reduced-motion).
//  · apparitions au défilement, décalées entre éléments voisins
//  · images révélées par un rideau + léger zoom, puis parallaxe douce
//  · titres qui montent derrière un masque
//  · compteurs (13+, 200+) qui défilent
//  · barre de progression de lecture, en-tête qui se cache en descendant et revient en montant
//  · boutons « aimantés » et bulle « Voir » qui suit la souris sur les photos (ordinateur seulement)

const PARALLAX = '.hv2-chap .media img, .hv2-about .ph img, .hv2-rev .ph img, .hv2-proj .card img, .hv2-sw-work .frame img';

export function useLuxeMotion(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    root.classList.add('js');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = [...root.querySelectorAll('[data-hv2]')];
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'));
      return undefined;
    }
    root.classList.add('mo');
    const cleanups = [];

    // 1. Décalage entre voisins : chaque élément attend un peu son grand frère.
    const seen = new Map();
    items.forEach((el) => {
      const parent = el.parentElement;
      const n = seen.get(parent) || 0;
      seen.set(parent, n + 1);
      el.style.setProperty('--d', `${Math.min(n, 7) * 90}ms`);
    });

    // 2. Apparitions.
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
      const counter = entry.target.querySelectorAll('[data-count]');
      counter.forEach(countUp);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());

    // 3. Parallaxe douce + progression + en-tête.
    const imgs = [...root.querySelectorAll(PARALLAX)];
    imgs.forEach((img) => img.classList.add('px'));
    const bar = document.createElement('div');
    bar.className = 'hv2-progress';
    document.body.appendChild(bar);
    const header = root.querySelector('.hv2-top');
    const setHide = (on) => { if (on) root.dataset.hdr = 'hide'; else delete root.dataset.hdr; };
    let lastY = window.scrollY;
    let ticking = false;
    const frame = () => {
      ticking = false;
      const vh = window.innerHeight;
      imgs.forEach((img) => {
        const box = img.parentElement.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100) return;
        const p = (box.top + box.height / 2 - vh / 2) / vh; // -1 → 1
        img.style.translate = `0 ${(p * -6).toFixed(2)}%`;
      });
      const max = document.documentElement.scrollHeight - vh;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      const y = window.scrollY;
      if (header && y > lastY + 4 && y > vh * 0.9 && !header.querySelector('.hv2-nav.open')) setHide(true);
      if (y < lastY - 4 || y < vh * 0.5) setHide(false);
      lastY = y;
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    frame();
    cleanups.push(() => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); bar.remove(); setHide(false); });

    // 4. Souris : boutons aimantés + bulle « Voir » (seulement avec une vraie souris).
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const magnets = [...root.querySelectorAll('.hv2-btn, .hv2-sw-btn, .hv2-xmas a')];
      const onMove = (e) => {
        const b = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.translate = `${((e.clientX - b.left) / b.width - 0.5) * 10}px ${((e.clientY - b.top) / b.height - 0.5) * 8}px`;
      };
      const onLeave = (e) => { e.currentTarget.style.translate = ''; };
      magnets.forEach((m) => { m.addEventListener('pointermove', onMove); m.addEventListener('pointerleave', onLeave); });
      cleanups.push(() => magnets.forEach((m) => { m.removeEventListener('pointermove', onMove); m.removeEventListener('pointerleave', onLeave); }));

      const bubble = document.createElement('div');
      bubble.className = 'hv2-cursor';
      bubble.textContent = 'Voir';
      document.body.appendChild(bubble);
      let tx = 0; let ty = 0; let x = 0; let y = 0; let raf = 0;
      const loop = () => { x += (tx - x) * 0.18; y += (ty - y) * 0.18; bubble.style.transform = `translate(${x}px, ${y}px)`; raf = requestAnimationFrame(loop); };
      const onPointer = (e) => {
        tx = e.clientX; ty = e.clientY;
        const target = e.target.closest?.('.hv2-proj .card, .hv2-masonry button, .hv2-sw-work .site');
        bubble.classList.toggle('on', Boolean(target));
        if (target) bubble.textContent = target.matches('.hv2-sw-work .site') ? 'Visiter' : 'Voir';
      };
      window.addEventListener('pointermove', onPointer, { passive: true });
      raf = requestAnimationFrame(loop);
      cleanups.push(() => { window.removeEventListener('pointermove', onPointer); cancelAnimationFrame(raf); bubble.remove(); });
    }

    return () => cleanups.forEach((fn) => fn());
  }, [rootRef]);
}

function countUp(el) {
  const end = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const start = performance.now();
  const dur = 1400;
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = `${Math.round(end * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

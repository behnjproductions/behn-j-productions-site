import { useEffect, useRef, useState } from 'react';
import { Arrow, Btn, PageHero, Steps, V3Page } from './Site.jsx';
import { CLIENTS, GALLERY, HOME_SERVICES, IMG, PHOTOS, PLANS, PROJECTS, SERVICES, SITES } from './data.js';

const MANIFESTO = 'Je suis photographe avant tout. Depuis Sept-Îles, je raconte les gens d’ici : leurs fêtes, leurs fiertés, leurs entreprises et leurs communautés. Je cherche le regard vrai, la lumière juste, le moment que personne n’a vu venir. Parce que *chaque *détail *compte.';

const Logos = ({ hidden }) => CLIENTS.map(([f, n]) => <img key={f + (hidden ? 'h' : '')} src={`/assets/v3/logos/${f}.png`} alt={hidden ? '' : n} aria-hidden={hidden || undefined} loading="lazy" />);
const Figs = ({ list, hidden }) => list.map((i) => <figure key={i + (hidden ? 'h' : '')}><img src={IMG(i)} alt={hidden ? '' : 'Photo du portfolio Behn J. Productions'} aria-hidden={hidden || undefined} loading="lazy" /></figure>);

export function HomeV3() {
  return <V3Page home>
    <div id="top" />
    <div className="first"><div className="hbg" aria-hidden="true"><img src={IMG('sel_10')} alt="" fetchPriority="high" /></div>
      <section className="v3hero"><div className="wrap">
        <div>
          <h1 className="rv">Chaque détail compte<span className="dot">.</span></h1>
          <p className="lead rv">Photographe et vidéaste à Sept-Îles, je raconte vos événements, vos gens et vos communautés avec un regard cinématographique et humain. Photo, vidéo, webdiffusion&nbsp;: un seul interlocuteur, du premier appel à la livraison.</p>
          <div className="ctas rv"><Btn href="#contact" data-popup>Démarrer un projet</Btn><Btn href="#realisations" ghost dir="d">Voir les réalisations</Btn></div>
        </div>
        <div className="side rv"><span className="tag">Côte-Nord, Québec</span>
          {/* Avant la promo du bal : <figure className="reel"><img src={IMG('fb_11')} alt="Chanteur innu sur scène au Festival Innu Nikamu, veste traditionnelle brodée" /><small><b>Festival Innu Nikamu</b>Couverture photo · scène et artistes</small></figure> */}
          <a className="reel" href="/contact?type=Bal%20de%20finissants"><img src="/assets/v3/promo/bal-2027-hero.webp" alt="Finissante en robe rouge près d’une décapotable, séance photo avant le bal" /><small><b>Bal des finissants 2027</b>Ta séance photo avant le bal</small></a>
          <div className="panel rv">
            <div><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2" /><circle cx="17" cy="9" r="2.4" /><path d="M3 19a6 6 0 0 1 12 0M14.5 19a4.5 4.5 0 0 1 7-3.7" /></svg><b data-n="200" data-s="+">200+</b><span>clients accompagnés</span></div>
            <div><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg><b>2013</b><span>dans l’image depuis</span></div>
            <div><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg><b data-n="4" data-s=" j">4 j</b><span>pour livrer vos photos</span></div>
          </div>
        </div>
      </div></section>
      <section className="svc" aria-label="Services"><ul>
        <li><a href="/services#photographie"><svg viewBox="0 0 24 24"><path d="M3 8h3l2-3h8l2 3h3v11H3z" /><circle cx="12" cy="13" r="4" /></svg>Photographie</a></li>
        <li><a href="/services#video"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg>Vidéo et récaps</a></li>
        <li><a href="/services#webdiffusion"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2" /><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" /></svg>Webdiffusion</a></li>
        <li><a href="/services#photographie"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>Portraits corporatifs</a></li>
        <li><a href="/services#ecoles"><svg viewBox="0 0 24 24"><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></svg>Finissants</a></li>
        <li><a href="/sites-web"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M7 6.5h.01M10 6.5h.01" /></svg>Sites web</a></li>
      </ul></section>
      <section className="mq" aria-label="Ils nous font confiance"><p>Ils nous font confiance</p><div className="mqv"><div className="t"><Logos /><Logos hidden /></div></div><span className="bl" aria-hidden="true" /><span className="orn" aria-hidden="true"><svg viewBox="0 0 30 20"><path d="M4 7h4l2-3h10l2 3h4v10H4z" /><circle cx="15" cy="12" r="3.4" /></svg></span></section>
    </div>

    <section className="man" id="approche"><div className="wrap">
      <div className="ph rv"><img src={IMG('l/behn-camera')} alt="Behn Jedy avec sa caméra, en tournage" loading="lazy" /></div>
      <div>
        <p className="words">{MANIFESTO.split(' ').map((t, i) => t.startsWith('*') ? <span key={i} className="g">{t.slice(1)} </span> : <span key={i}>{t} </span>)}</p>
        <p className="sig"><b>Behn Jedy</b> — fondateur, Behn J. Productions</p>
      </div>
    </div></section>

    <section className="sv" id="services"><div className="wash" aria-hidden="true"><img src={IMG('sel_12')} alt="" loading="lazy" /></div><div className="wrap">
      <div className="top"><div><h2>Tout ce qu’il faut pour être vu, au bon niveau.</h2></div><p>Un événement, une équipe à présenter, un moment de vie&nbsp;: je m’occupe de la prise de vue jusqu’à la livraison, avec la postproduction complète incluse.</p></div>
      <div className="sg">{HOME_SERVICES.map(([i, h, p, pr, href]) => i
        ? <a key={h} className="sc" href={href}><img src={IMG(i)} alt="" loading="lazy" /><div><span className="pr">{pr}</span><h3>{h}</h3><p>{p}</p></div></a>
        : <a key={h} className="sc w" href={href}><div className="mock"><i /><img src={IMG('l/site-danysa')} alt="" loading="lazy" /></div><div><span className="pr">{pr}</span><h3>{h}</h3><p>{p}</p></div></a>)}</div>
    </div></section>

    <section className="rl" id="realisations"><div className="wrap">
      <div className="top"><div><h2>Des projets vécus de l’intérieur.</h2></div><Btn href="/realisations" ghost dir="r">Toutes les réalisations</Btn></div>
      <div className="zz">{PROJECTS.map(([i, c, h, p, l, f]) => <a key={h} className={l ? 'pj l rv' : 'pj rv'} href={`/realisations?cat=${encodeURIComponent(f)}`}><div className="ph" data-c={c}><img src={IMG(i)} alt={h} loading="lazy" /></div><h3>{h}<Arrow /></h3><p>{p}</p></a>)}</div>
    </div></section>

    <section className="gl" id="galerie" aria-label="Galerie">
      <div className="wrap top"><h2>Sur le terrain, au plus près.</h2><p>Scènes, coulisses, portraits : un aperçu de ce que je vis avec mes clients, saison après saison.</p></div>
      <div className="row"><div className="t"><Figs list={GALLERY.slice(0, 6)} /><Figs list={GALLERY.slice(0, 6)} hidden /></div></div>
      <div className="row rev"><div className="t"><Figs list={GALLERY.slice(6)} /><Figs list={GALLERY.slice(6)} hidden /></div></div>
    </section>

    <section className="balp" aria-label="Séances photo avant le bal"><div className="wrap">
      <a className="rv" href="/contact?type=Bal%20de%20finissants"><picture><source media="(max-width: 760px)" srcSet="/assets/v3/promo/bal-2027-mobile.webp" width="1080" height="1350" /><img src="/assets/v3/promo/bal-2027-web.webp" width="1920" height="1080" loading="lazy" alt="Bal des finissants 2027 : ta séance photo avant le bal. Réserve ta date, places limitées le jour du bal." /></picture></a>
    </div></section>

    <section className="bn"><div className="wrap">
      <h2>Proche, rapide, et exigeant sur l’image.</h2>
      <div className="bg">
        <div className="bx im rv"><img src={IMG('sel_06')} alt="Portrait d’une femme en tenue traditionnelle au bord du fleuve" loading="lazy" /><div><h3>Ancré à Sept-Îles</h3><p>Sur place en quelques minutes, partout sur la Côte-Nord.</p></div></div>
        <div className="bx q"><span className="stars" aria-label="5 étoiles sur 5">★★★★★</span><blockquote>«&nbsp;Bon photographe. Il a vraiment pris le temps avec moi pour essayer plusieurs poses.&nbsp;»</blockquote><p>Jesse Robitaille · avis Google</p></div>
        <div className="bx s"><b className="n">4 j</b><div><h3>Livraison</h3><p>Vos photos d’événement en 4 jours, ou dès le lendemain en option express.</p></div></div>
        <div className="bx"><h3>Un seul interlocuteur</h3><p>Photo, vidéo, webdiffusion et site web&nbsp;: la même vision du début à la fin.</p></div>
        <div className="bx"><h3>Votre galerie privée</h3><p>Choisissez vos favorites en ligne, à votre rythme, avec un code d’accès.</p></div>
        <div className="bx s"><h3>Postproduction incluse</h3><p>Retouches et étalonnage compris dans le tarif, pour un résultat final professionnel.</p></div>
      </div>
    </div></section>
  </V3Page>;
}

export function ServicesV3() {
  return <V3Page>
    <PageHero img="sel_13" title="Services"><p>De la prise de vue à la livraison, un seul interlocuteur et la postproduction complète incluse. Chaque mandat commence par un appel pour bien comprendre votre besoin.</p></PageHero>
    <div className="wrap sl">{SERVICES.map(([id, i, h, p, list, c, href]) => <article className="si" id={id} key={id}>
      <div className="ph rv"><img src={IMG(i)} alt={h} loading="lazy" /></div>
      <div><h2>{h}</h2><p>{p}</p><ul>{list.map(([a, b]) => <li key={a}><span>{a}</span>{b && <b>{b}</b>}</li>)}</ul>
        <div className="ctas"><Btn href={href} ghost>{c}</Btn>{id === 'ecoles' && <Btn href="https://behnjphotos.ca" ghost>Espace parents</Btn>}</div></div>
    </article>)}</div>
    <Steps items={[['On se parle', 'Un appel ou un courriel pour comprendre votre événement, vos gens et vos objectifs.'], ['Une soumission claire', 'Vous recevez une proposition détaillée, sans surprise, à approuver avant de commencer.'], ['Le jour J', 'Je suis sur place, discret et attentif, pour saisir les moments qui comptent.'], ['La livraison', 'Photos et vidéos retouchées, livrées dans votre galerie privée en ligne.']]} />
  </V3Page>;
}

export function RealisationsV3() {
  const cats = ['Tout', ...new Set(PHOTOS.map((p) => p[1]))];
  const [cur, setCur] = useState('Tout');
  const [li, setLi] = useState(0);
  const lb = useRef(null);
  const shown = cur === 'Tout' ? PHOTOS : PHOTOS.filter((p) => p[1] === cur);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get('cat');
    if (c && cats.includes(c)) setCur(c);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const show = (n) => setLi((n + shown.length) % shown.length);
  const open = (n) => { setLi(n); lb.current?.showModal(); window.__v3lenis?.stop(); };
  const pick = (c) => { setCur(c); const u = new URL(location.href); if (c === 'Tout') u.searchParams.delete('cat'); else u.searchParams.set('cat', c); history.replaceState(null, '', u); };
  const cur0 = shown[li] || shown[0];

  return <V3Page>
    <PageHero img="sel_14" title="Réalisations"><p>Festivals, scènes, séances et mariages : une sélection de mon travail sur la Côte-Nord. Touchez une photo pour l’agrandir.</p></PageHero>
    <div className="wrap">
      <div className="flt" role="group" aria-label="Filtrer par catégorie">{cats.map((c) => <button key={c} type="button" aria-pressed={c === cur} onClick={() => pick(c)}>{c}<span>{c === 'Tout' ? PHOTOS.length : PHOTOS.filter((p) => p[1] === c).length}</span></button>)}</div>
      <div className="ms" key={cur}>{shown.map(([i, c], n) => <button key={i} type="button" aria-label={`Agrandir : ${c}`} style={{ animationDelay: `${Math.min(n, 12) * 0.04}s` }} onClick={() => open(n)}><img src={IMG(i)} alt={c} loading="lazy" /></button>)}</div>
    </div>
    <dialog className="lb" ref={lb} aria-label="Photo agrandie" onClose={() => window.__v3lenis?.start()} onKeyDown={(e) => { if (e.key === 'ArrowRight') show(li + 1); if (e.key === 'ArrowLeft') show(li - 1); }}>
      <figure><img src={IMG(cur0[0])} alt={cur0[1]} /><figcaption>{cur0[1]} · {li + 1} / {shown.length}</figcaption></figure>
      <button type="button" className="x" onClick={() => lb.current?.close()}>Fermer</button>
      <button type="button" className="pv" aria-label="Photo précédente" onClick={() => show(li - 1)}><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><use href="#v3ar" /></svg></button>
      <button type="button" className="nx" aria-label="Photo suivante" onClick={() => show(li + 1)}><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><use href="#v3ar" /></svg></button>
    </dialog>
  </V3Page>;
}

export function AProposV3() {
  return <V3Page contactTitle={<>Votre histoire mérite d’être racontée<span className="dot">.</span></>}>
    <PageHero img="l/behn-action" title="Une caméra. Une passion. Une histoire" />
    <section className="ab"><div className="wrap">
      <div className="ph rv"><img src={IMG('l/behn-camera')} alt="Behn Jedy avec sa caméra, en tournage" loading="lazy" /></div>
      <div><h2>Je m’appelle Behn Jedy.</h2>
        <p>Tout a commencé en 2011, à La Vega, en République dominicaine. Mon groupe d’artistes avait des chansons et des idées, mais personne pour les mettre en images. J’ai pris la petite caméra Flip de mon père, et j’ai découvert une passion.</p>
        <p>En 2013, j’ai fondé Cede Films. En 2024, avec l’appui essentiel de mon épouse, l’aventure est devenue Behn J. Productions, ici, au Canada.</p>
        <p>Aujourd’hui, à Sept-Îles, j’accompagne familles, entreprises, écoles, artistes et organisations. Mon approche reste la même : créer un climat de confiance, capter l’émotion vraie et soigner chaque détail.</p>
        <div className="abst rv"><div><b data-n="13" data-s="+">13+</b><span>années d’expérience</span></div><div><b data-n="200" data-s="+">200+</b><span>clients accompagnés</span></div></div>
      </div>
    </div></section>
    <section className="team" id="equipe"><div className="wrap"><h2>L’équipe<span className="dot">.</span></h2><div className="tg">
      {[['team-behn', 'Behn Jedy', 'Directeur de production'], ['team-danysa', 'Danysa Régis-Labbé', 'Directrice adjointe'], ['team-leon', 'Léon Nyeningabo', 'Assistant photographe']].map(([i, n, r]) => <figure className="rv" key={i}><div className="ph"><img src={IMG('l/' + i)} alt={`${n}, ${r.toLowerCase()}`} loading="lazy" /></div><figcaption><b>{n}</b><span>{r}</span></figcaption></figure>)}
    </div></div></section>
  </V3Page>;
}

export function SitesWebV3() {
  return <V3Page prefill="Sites web" contactTitle={<>Parlons de votre site<span className="dot">.</span></>} contactIntro="Dites-moi ce que fait votre entreprise et ce que vous voulez que vos clients fassent en arrivant sur votre site. Je vous réponds moi-même, avec une proposition claire.">
    <PageHero img="l/systemes" title="Votre site ne ressemblera à aucun autre"><p>Je suis photographe et je crée des sites web. Vos photos, vos textes et votre site sont faits par la même personne, pour vous. Celui-ci en est un exemple.</p><div className="ctas" style={{ marginTop: 26 }}><Btn href="#forfaits" dir="d">Voir les forfaits</Btn><Btn href="#contact" ghost>Parler de mon site</Btn></div></PageHero>
    <section className="sw"><div className="wrap"><div className="top"><h2>Quelques sites en ligne aujourd’hui<span className="dot">.</span></h2><p>Chacun a sa propre allure. Aucun gabarit, aucune photo de banque.</p></div>
      <div className="sg2">{SITES.map(([k, n, d, u, p]) => <a className="site" key={k} href={u} target="_blank" rel="noopener"><div className="frame"><div className="bar"><i /><i /><i /><span>{d}</span></div><img src={IMG('l/site-' + k)} alt={`Page d’accueil du site ${n}`} loading="lazy" width="1200" height="750" /></div><b>{n}</b><p>{p}</p></a>)}</div>
    </div></section>
    <section className="plans" id="forfaits"><div className="wrap"><h2>Des forfaits clairs<span className="dot">.</span></h2>
      <div className="pg">{PLANS.map(([n, p, l, it, r]) => <article key={n} className={r ? 'plan rec' : 'plan'}>{r && <span className="badge">Recommandé</span>}<span className="k">{n}</span><b>{p}</b><p>{l}</p><ul>{it.map((x) => <li key={x}>{x}</li>)}</ul></article>)}</div>
      <p className="pnote"><b>Option séance photo professionnelle : + 250 $</b>, pour des images de vous et de votre entreprise, à ajouter à n’importe quel forfait.</p>
      <p className="pnote">Après la période incluse, l’hébergement est de 12 $ par mois. Nom de domaine aux frais du client. Premier mois de corrections inclus. Paiement en deux versements : 50 % à la signature, 50 % à la mise en ligne. Taxes non applicables.</p></div></section>
    <Steps items={[['On se parle', 'Vous m’expliquez votre entreprise, vos clients et ce que vous voulez qu’ils fassent en arrivant sur votre site.'], ['Vos images', 'Vos photos, ou une séance avec moi en option : vous, votre équipe, vos lieux, votre travail. Jamais de photos de banque.'], ['Je construis votre site', 'Un design fait pour vous, jamais un gabarit. Vous le voyez avant qu’il soit en ligne.'], ['On ajuste ensemble', 'Le premier mois est inclus : deux rondes de corrections et une rencontre par semaine.']]} note="Après le premier mois : 150 $ ouvre quatre semaines d’ajustements, puis 70 $ de l’heure." />
  </V3Page>;
}

export function ContactV3() {
  return <V3Page contactTitle={<>Écrivez-moi<span className="dot">.</span></>}>
    <PageHero img="sel_12" title="Parlons de votre projet"><p>Photo, vidéo, webdiffusion ou site web : racontez-moi ce que vous avez en tête. Studio au 416, av. Iberville, à Sept-Îles, sur rendez-vous du lundi au samedi.</p><div className="ctas" style={{ marginTop: 26 }}><Btn href="#formulaire" dir="d">Remplir le formulaire</Btn><Btn href="tel:+15144584730" ghost>514 458-4730</Btn></div></PageHero>
  </V3Page>;
}

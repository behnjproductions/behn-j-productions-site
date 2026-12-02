# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Durable brand/site decisions

- The client gallery and administration area use the approved September 15, 2026 cinematic hybrid: charcoal/ivory surfaces, large editorial client typography, an immersive photo viewer and a numbered thumbnail strip. The user approved the combination of displayed concepts 1 and 3. Preserve actual photographs and existing gallery/admin workflows.
- The gallery's exact tagline is « Chaque détail compte ». The private gallery/admin identity uses Cormorant Garamond display typography and Inter interface text; the public marketing site's Anton/Alice typography remains separate.

- Brand palette: red #9F1204 and yellow-orange #FFB604; Anton headings and Alice body text.
- Premium marketing site and school platform remain separate products.
- Marketing site destination: behnjproductions.ca. School platform destination: behnjphotos.ca.
- Official contact email: contact@behnjphoto.com.
- Contact buttons and displayed email links must open the website's contact form, with a matching service preselected where relevant; do not launch an external mail app. The live Netlify form is `project-contact`, with notifications to the official contact email. Keep the static form declaration in `index.html` aligned with the React fields.
- Facebook portfolio URL: https://www.facebook.com/share/1P2sLfxUaz/?mibextid=wwXIfr
- Portfolio imagery is stored as individual files so each photograph can be replaced independently.

- Mobile should preserve the cinematic desktop hierarchy: all three hero images remain visible, media chapters stay full-bleed, and photography cards use touch-friendly horizontal scroll.
- A dedicated “Ils nous font confiance” section follows the testimonial and names ITUM, Ville de Sept-Îles, Chambre de commerce de Sept-Îles–Port-Cartier, Rio Tinto, and Métal 7.
- The school section uses Behn J. Productions’ own family student portraits with the existing cinematic red-and-yellow treatment; do not substitute stock children.
- The Diffusion web chapter includes four priority live-streaming markets: colloquia/conferences, sports, general/community assemblies, and municipal/public consultations.

- On mobile, keep the hero copy noticeably higher over the corporate portrait (around chest level), and bias the event image crop toward the singer so the performer remains visible.
- The marketing site includes a French-Canadian privacy policy modal linked from the footer and a required privacy-consent checkbox in the contact form.
- On desktop, the hero wedding and corporate portraits are biased upward within their image files so the subjects appear lower and their full heads remain visible; the event musician framing stays unchanged.
- Use the brand red divider between every main content section.
- The marketing site should feel visibly alive and cinematic: staggered hero entrance, clear scroll reveals, subtle image depth, and premium microinteractions, while remaining smooth and restrained on mobile.
- The About page begins with an editorial introduction inspired by the approved Canva reference: a wide documentary photograph, an oversized red “À propos” title, a concise company description, and a four-image portfolio strip before the founder biography. Use Behn J. Productions' own photographs for this section.
- The About page includes a “Notre équipe” section after the founder story with Behn J. (directeur de production), Danysa Régis-Labbé (directrice adjointe), and Léon Nyeningabo (assistant photographe), using their supplied portraits.

- October 1 collection categories: independent FULL SIZE, RÉSEAUX SOCIAUX and NOIR & BLANC uploads in one collection; no photo pairing required. Existing photos default to FULL SIZE. Preserve collection cover and favorites across category changes; downloads use the selected category.

- October 6 school collections: École retains selection/download modes and uses collection → group → student → photos. Admin must offer back navigation to create more groups/students. Families receive an individual private student link that exposes only that student’s photos and selections.

- Selection-mode admin shows one upload section, PHOTOS À SÉLECTIONNER, with all existing photos regardless of stored category. Download mode retains its three categories.

- School group cards accept photo drops directly without opening the student. Bind each upload and retry to the drop target, retain proof protection, and refresh per-student counts.

- November 1, 2026 client gallery redesign (approved canvas « Galerie BJP — nouvelle version »): the gallery after the password screen is cinematic dark (#0F0D0C ground, ivory text, garnet #9F1204 actions, amber #FFB604 for hearts/selection). Cover photo full-bleed with the title bottom-left (never over faces), sticky bar with section pills and pill actions (Favoris, Diaporama, Télécharger), masonry grid keeping each photo's real proportions, floating selection bar with a progress bar against the package, viewer with thumbnail strip and a per-photo « Note pour Behn » retouch note, thank-you screen with the Google review invitation. The ivory password entrance stays unchanged.
- Sections (e.g. Cérémonie · Soirée · Équipe) are thematic groups inside a collection, independent from the FULL SIZE / RÉSEAUX SOCIAUX / NOIR & BLANC categories. The section bar appears only when a collection has at least two sections. Retouch notes are sent with the selection and stored in the selection note with real filenames.


- November 1, 2026 phone downloads: on touch devices that can share files, the download panel's main action is « Enregistrer dans ma galerie » (Web Share with image files → iOS/Android « Enregistrer l'image », straight into the Photos app). Batches of 25 web / 10 high-resolution photos; the ZIP stays available as a secondary link. Desktop keeps the ZIP flow unchanged.

- November 2, 2026: new « Systèmes IA » service (custom AI systems that learn a client's task and run it alone). Dedicated page /systemes-ia, chapter 05 on /services (Écoles is now 06), link in the home nav and footers, and « Systèmes IA » option in the contact form. Its CTAs open the site's contact form with « Systèmes IA » preselected.
- November 2, 2026 (approved by the user): the whole site uses the floating capsule header from the Systèmes IA mockup — rounded pill, dark glass, logo separated by a hairline, Plus Jakarta Sans links, red gradient CTA, phone hidden in the header. On phones: logo + CTA on subpages, logo + menu button with a full-width rounded dropdown on the home page. The /systemes-ia page keeps its own black/red design (Plus Jakarta Sans) inside the standard site header and footer, with an interactive problem → system examples section (#exemples).

- November 2, 2026: /systemes-ia keeps its hero intact. Extend its deep black, intense red, white and charcoal identity below the hero, with restrained red glows, dark cards, connection lines, smooth reveals and hover; preserve all copy, commercial structure and contact routes. Respect reduced motion and keyboard access.

- November 3, 2026: temporary Christmas homepage approved for official repository: Christmas hero with supplied portrait, event December 10–13, 2026 at Galeries Montagnaises in Sept-Îles from 10 h, no reservation required; then Nos services, inline contact form, and a thin group wedding photo strip (desktop object-position 50% 52%). Earlier homepage remains recoverable in Git history. Jingle Bells instrumental attempts autoplay with first-interaction fallback and a silence control. Preserve all other routes and gallery workflows.

- November 6, 2026: homepage uses the user-approved editorial luxury mockup with official red/yellow logo, ivory navigation, emotional family hero, refined Christmas ribbon, three services cards, and dark contact/footer. Homepage display type is Cormorant Garamond; other routes retain their existing typography. Preserve the production contact form, consent, and every route.

- December 2, 2026 (approved by the user): new homepage « nouvelle proposition » inspired by acemedia.tv. Photographer first: full-screen hero video (Sebel wedding reel, 5 clips, no children) with a red/garnet tint layer and a curved garnet ribbon carrying « Chaque détail compte ◆ Capter l'instant ◆ Raconter votre histoire ◆ Faire vivre l'émotion »; intro « Des images qui vous ressemblent » in first person (Behn Jedy); Christmas portraits band; services accordion with « à partir de » prices; Réalisations grid with Behn's edited Facebook photos; scrolling garnet client band; Google review; website packages (Vitrine 900 $, Essentiel 1 500 $, Signature 1 800 $); dark contact section using the production `project-contact` form; Gnosys-style footer with legal line. White ground, Plus Jakarta Sans (light + italic accents), garnet #9F1204 and amber #FFB604. Styles live in src/home-v2.css scoped under .hv2; reveals use data-hv2 (not data-reveal). Never use clips from Hommes Sept-Îles, Vicky Lelièvre or Kukum projects on the homepage.

- December 2, 2026: the user no longer wants the Boutique. /boutique is removed from routes and from every page footer and redirects to / (301). BoutiquePage.jsx and boutique.css stay in the repo but are unused; worker/index.js and its Sites test were left intact as instructed above.
- December 2, 2026: the website offer lives only on its own page /sites-web (SitesWebPage.jsx: hero « Votre site ne ressemblera à aucun autre », Vitrine 900 $ / Essentiel 1 500 $ / Signature 1 800 $ packages, four steps, revision policy, contact form preselected on « Sites web »). The homepage no longer has a websites section; its menu and footer link to /sites-web.
- December 2, 2026 (user): no black sections on the new pages — the contact/footer section is light (cream #FAF7F3, garnet accents). « À propos » lives inside the homepage (#a-propos: story, 13+ / 200+, team of three); nav links point to #a-propos. Christmas bar fixed bottom-centre until Dec 13, 2026 (src/NoelPopup.jsx).
- December 2, 2026 (user): contact is important and also has its own page. /contact (ContactPage.jsx) now uses the new light design (header, « Parlons de votre projet », project-contact form, ?type= prefill, footer). Every « Me joindre » button goes to /contact; it is garnet, always visible, and also shown next to the menu button on phones. The homepage keeps its own contact section too. « Chaque détail compte » sits beside the logo; Services comes right after the hero; Réalisations grid is 4 columns of square cards.
- December 2, 2026 (user): Gnosys-style footer on the new pages (src/SiteFooter.jsx): logo, three link columns (Services · Behn J. Productions · Légal), hairline, legal line with NEQ and address, © line. Light, never black.
- December 2, 2026 (user, later the same night): « À propos » has its own page again, /a-propos (AProposPage.jsx rewritten in the new light design: photo, story, 13+ / 200+, team of three, « Votre histoire mérite d’être racontée » CTA to /contact, Gnosys-style footer). It is no longer a homepage section; every nav/footer link points to /a-propos. Homepage: hero → Services → Réalisations → clients → review → contact (the intro and the Christmas band were removed at the user’s request). Footer legal line is centred and does not show the owner’s personal name.
- December 2, 2026 (user approved « hacemos todos »): /services, /realisations and /systemes-ia use the shared new shell (src/SiteShell.jsx: SiteHeader, SitePage, useReveal; nav Accueil · Services · Réalisations · Sites web · À propos + « Me joindre »). /services = six numbered chapters with prices and CTAs to /contact?type=…; /realisations = filter chips, masonry of every individual photo (incl. « Récentes » Facebook images), light lightbox; /systemes-ia keeps its approved dark body inside the new header/footer (ask the user before making it light). Homepage hero shows a visible line « Photographe et vidéaste à Sept-Îles. »; reviews are a rotating set of three real Google reviews (src/Reviews.jsx, 5,0 · 7 avis, link to the Google listing) — never invent reviews. og-image.jpg redone (hero still + logo, ?v=2026-12 in index.html). The promo bar (src/NoelPopup.jsx → PromoBar) reads a dated PROMOS list; add an entry for the next offer. In new copy write « intelligence assistée », not « IA ».

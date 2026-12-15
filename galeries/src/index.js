/**
 * Behn J. Productions — API des galeries client.
 *
 * Ce Worker est le seul morceau de code qui touche aux photos (R2) et aux
 * données (D1). Le site public, hébergé chez Netlify, lui parle par /api/*.
 * Tout ce qui protège une galerie vit ici : le navigateur du client ne reçoit
 * jamais un mot de passe ni une adresse de fichier devinable.
 */

const SESSION_HOURS = 24 * 30; // Un client garde son accès un mois.
const ADMIN_HOURS = 12;
const MAX_FAILS = 10; // Essais de mot de passe ratés tolérés par 15 minutes.
const MAX_ORIGINAL_BYTES = 75 * 1024 * 1024;
const ORIGINAL_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
// Certains navigateurs n'envoient pas de type MIME utilisable pour un JPEG/PNG/WebP
// pourtant valide (Content-Type vide ou générique) : on retombe sur l'extension du
// nom de fichier, comme le fait déjà le panneau d'administration avant l'envoi.
const ORIGINAL_EXT_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
function resolveOriginalType(file) {
  if (Object.hasOwn(ORIGINAL_TYPES, file.type)) return file.type;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  return ORIGINAL_EXT_TYPES[ext] || null;
}

// Un Worker du forfait gratuit ne dispose que de 10 ms de calcul par requête :
// un PBKDF2 à 120 000 tours le dépasse et la requête est coupée. 4 000 tours
// tiennent dans le budget. La vraie défense reste la limite d'essais
// ci-dessus — sans elle, aucun nombre de tours ne sauve un mot de passe court.
const PBKDF2_ROUNDS = 4000;

/* ------------------------------------------------------------------ outils */

const enc = new TextEncoder();

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}

// Comparaison à temps constant : ne révèle rien à qui mesure le temps de réponse.
function safeEqual(a, b) {
  const x = enc.encode(a || '');
  const y = enc.encode(b || '');
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

async function makeToken(secret, scope, hours) {
  const exp = Date.now() + hours * 3600 * 1000;
  const body = `${scope}.${exp}`;
  return `${body}.${await hmac(secret, body)}`;
}

async function readToken(secret, scope, token) {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [tokenScope, exp, sig] = parts;
  if (tokenScope !== scope) return false;
  if (!Number(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(secret, `${tokenScope}.${exp}`));
}

// Mot de passe : jamais stocké en clair. PBKDF2 + sel aléatoire.
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PBKDF2_ROUNDS, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$${PBKDF2_ROUNDS}$${b64url(salt)}$${b64url(bits)}`;
}

async function checkPassword(password, stored) {
  if (!stored) return false;
  const [scheme, iterations, salt, expected] = stored.split('$');
  if (scheme !== 'pbkdf2') return false;
  const raw = Uint8Array.from(atob(salt.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: raw, iterations: Number(iterations), hash: 'SHA-256' }, key, 256);
  return safeEqual(b64url(bits), expected);
}

function cookies(request) {
  const out = {};
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function setCookie(name, value, hours) {
  const age = Math.round(hours * 3600);
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${value ? age : 0}; HttpOnly; Secure; SameSite=Lax`;
}

const id = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16);

const slugify = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

const galleryMode = (collection) => collection.mode === 'download' ? 'download' : 'selection';
const validMode = (mode) => mode === 'selection' || mode === 'download';

function downloadFilename(photo) {
  let filename = String(photo.filename || `photo-${photo.id}.jpg`).split(/[\\/]/).pop()
    .replace(/[\u0000-\u001f\u007f]/g, '').trim() || `photo-${photo.id}.jpg`;
  // Match the stored file format, including older web copies (always JPEG).
  const extension = photo.original_key ? photo.original_key.match(/\.(jpg|png|webp)$/)?.[1] : 'jpg';
  if (extension && !new RegExp(`\\.${extension === 'jpg' ? 'jpe?g' : extension}$`, 'i').test(filename)) {
    filename = `${filename.replace(/\.[^.]+$/, '') || `photo-${photo.id}`}.${extension}`;
  }
  return filename;
}

function downloadDisposition(photo) {
  const filename = downloadFilename(photo);
  const ascii = filename.normalize('NFKD').replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

/* --------------------------------------------------------- limite d'essais */

async function tooManyFails(env, scope, ip) {
  const since = Date.now() - 15 * 60 * 1000;
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE scope = ? AND ip = ? AND at > ?')
    .bind(scope, ip, since).first();
  return (row?.n || 0) >= MAX_FAILS;
}

async function noteFail(env, scope, ip) {
  await env.DB.batch([
    env.DB.prepare('INSERT INTO login_attempts (scope, ip, at) VALUES (?, ?, ?)').bind(scope, ip, Date.now()),
    env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(Date.now() - 24 * 3600 * 1000),
  ]);
}

/* ------------------------------------------------------------------ accès */

// Le jeton de session voyage de trois façons : cookie (cas normal), en-tête
// (appels JavaScript) ou paramètre ?t= (balises <img>, qui ne peuvent pas
// porter d'en-tête). Netlify relaie /api/* au Worker et tous les chemins
// restent valables, quelle que soit la façon dont l'hébergeur traite les
// cookies d'un domaine relayé.
function tokenFrom(request, cookieName) {
  const url = new URL(request.url);
  return cookies(request)[cookieName]
    || request.headers.get('x-bjp-token')
    || url.searchParams.get('t')
    || '';
}

const isAdmin = (request, env) => readToken(env.SESSION_SECRET, 'admin', tokenFrom(request, 'bjp_admin'));

const galleryCookieName = (collectionId) => `bjp_g_${collectionId.slice(0, 12)}`;
// Retire only Metal 7 sessions created before name collection at entry.
const gallerySessionScope = (collection) => `g:${collection.id}${collection.student_id ? ':student:' + collection.student_id : ''}${collection.slug === 'metal-7' ? ':named-v1' : ''}`;

async function canSee(request, env, collection) {
  if (await isAdmin(request, env)) return true; // aperçu du photographe
  if (collection.status !== 'publié') return false;
  if (collection.collection_type === 'school' && !collection.student_id) return false;
  if (!collection.password_hash) return true;
  return readToken(env.SESSION_SECRET, gallerySessionScope(collection), tokenFrom(request, galleryCookieName(collection.student_id || collection.id)));
}

async function studentDelivery(env, studentId, collectionId) {
  if (!studentId) return null;
  try {
    return await env.DB.prepare("SELECT student_id FROM school_deliveries WHERE student_id = ? AND collection_id = ? AND enabled = 1").bind(studentId, collectionId).first();
  } catch (error) {
    if (/no such table: school_deliveries/i.test(String(error?.message || error))) return null;
    throw error;
  }
}
async function deliveredPhotos(env, collectionId, studentId) {
  return env.DB.prepare(`SELECT p.id, p.filename, d.width, d.height, p.position, d.original_key, p.category, p.student_id
    FROM photos p JOIN school_delivery_photos d ON d.photo_id = p.id AND d.student_id = p.student_id
    WHERE p.collection_id = ? AND p.student_id = ? ORDER BY p.position, p.created_at`).bind(collectionId, studentId).all();
}
async function getCollection(env, slug) {
  if (slug.startsWith('eleve-')) {
    const student = await env.DB.prepare('SELECT s.id, s.name, s.link_key, g.name AS group_name, g.collection_id FROM school_students s JOIN school_groups g ON g.id = s.group_id WHERE s.link_key = ?').bind(slug.slice(6)).first();
    if (!student) return null;
    const parent = await env.DB.prepare('SELECT * FROM collections WHERE id = ?').bind(student.collection_id).first();
    if (!parent || parent.collection_type !== 'school') return null;
    const delivery = await studentDelivery(env, student.id, parent.id);
    return { ...parent, ...(delivery ? { mode: 'download', delivery_active: true } : {}), slug, client: student.name, title: student.group_name, cover_key: null, student_id: student.id };
  }
  return env.DB.prepare('SELECT * FROM collections WHERE slug = ?').bind(slug).first();
}

const PHOTO_COLUMNS = 'id, filename, width, height, position, original_key, category, student_id';
// La colonne `section` arrive avec migrations/0007_photo_sections.sql. Tant
// qu'elle n'est pas appliquée, la galerie fonctionne comme avant, sans sections.
const missingSection = (error) => /no such column: section/i.test(String(error?.message || error));
const listPhotos = async (env, collectionId, studentId = null) => {
  if (await studentDelivery(env, studentId, collectionId)) return deliveredPhotos(env, collectionId, studentId);
  const where = `WHERE collection_id = ?${studentId ? ' AND student_id = ?' : ''} ORDER BY position, created_at`;
  const binds = studentId ? [collectionId, studentId] : [collectionId];
  try {
    return await env.DB.prepare(`SELECT ${PHOTO_COLUMNS}, section FROM photos ${where}`).bind(...binds).all();
  } catch (error) {
    if (!missingSection(error)) throw error;
    return env.DB.prepare(`SELECT ${PHOTO_COLUMNS} FROM photos ${where}`).bind(...binds).all();
  }
};
const cleanSection = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 60) || null;

/* ------------------------------------------------------------------ courriel */

// Renvoie l'etat de l'envoi ('envoye' ou la raison de l'echec). Cet etat est
// enregistre avec la selection : le panneau doit pouvoir dire si le courriel
// est parti, plutot que d'echouer en silence.
async function sendSelectionEmail(env, collection, photos, note) {
  if (!env.RESEND_API_KEY) return 'non configure : le secret RESEND_API_KEY manque au Worker';
  if (!env.MAIL_FROM || !env.MAIL_TO) return 'non configure : MAIL_FROM ou MAIL_TO manque au Worker';
  const url = `${env.SITE_ORIGIN}/galerie/${collection.slug}`;
  const list = photos.map((p) => `<li>${escapeHtml(p.filename || p.id)}</li>`).join('');

  // Au-delà du forfait, chaque photo est facturée : le total est calculé ici
  // pour qu'il soit dans le courriel, prêt à reporter sur la facture.
  const included = collection.max_picks || 0;
  const price = collection.extra_price ?? 25;
  const extras = included ? Math.max(0, photos.length - included) : 0;
  const supplement = extras
    ? `<p style="padding:12px 14px;background:#fdf6e6;border-left:3px solid #ffb604"><strong>${extras} photo${extras > 1 ? 's' : ''} au-delà du forfait</strong> (${included} incluses) — ${extras} × ${price} $ = <strong>${extras * price} $ CAD à facturer</strong></p>`
    : '';

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#1a1a1a;line-height:1.55">
      <h2 style="margin:0 0 4px">Nouvelle sélection reçue</h2>
      <p style="margin:0 0 18px;color:#666">${escapeHtml(collection.client)}${collection.title ? ` — ${escapeHtml(collection.title)}` : ''}</p>
      <p><strong>${photos.length}</strong> photo${photos.length > 1 ? 's' : ''} choisie${photos.length > 1 ? 's' : ''} :</p>
      <ol>${list}</ol>
      ${supplement}
      ${note ? `<p><strong>Message du client :</strong><br>${escapeHtml(note).replace(/\n/g, '<br>')}</p>` : ''}
      <p><a href="${url}">Ouvrir la galerie</a></p>
    </div>`;
  const text = `${collection.client} — ${photos.length} photo(s) choisie(s)\n\n`
    + photos.map((p) => p.filename || p.id).join('\n')
    + (extras ? `\n\n${extras} au-dela du forfait (${included} incluses) : ${extras} x ${price} $ = ${extras * price} $ CAD a facturer` : '')
    + (note ? `\n\nMessage : ${note}` : '')
    + `\n\n${url}`;

  const subject = extras
    ? `Sélection — ${collection.client} (${photos.length} photos, ${extras * price} $ à facturer)`
    : `Sélection — ${collection.client} (${photos.length} photos)`;

  let response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO], subject, html, text }),
    });
  } catch (error) {
    return `Resend injoignable : ${String((error && error.message) || error)}`;
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    let detail = body.slice(0, 300);
    try { detail = JSON.parse(body).message || detail; } catch { /* reponse non JSON */ }
    return `refusé par Resend (${response.status}) : ${detail}`;
  }
  return 'envoyé';
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function countProtectedPhotos(env, photos) {
  if (env.BUCKET.list) {
    const keys = new Set(); let cursor;
    do {
      const page = await env.BUCKET.list({ prefix: 'proofs/', limit: 1000, ...(cursor ? { cursor } : {}) });
      for (const item of page.objects) keys.add(item.key);
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return photos.filter((p) => keys.has(`proofs/${p.id}.jpg`)).length;
  }
  const checks = await Promise.all(photos.map((p) => env.BUCKET.get(`proofs/${p.id}.jpg`)));
  return checks.filter(Boolean).length;
}

/* ------------------------------------------------------------------ routes */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const ip = request.headers.get('cf-connecting-ip') || 'inconnu';

    if (!env.SESSION_SECRET || !env.ADMIN_PASSWORD) {
      return json({ error: 'Worker non configuré : ajoutez les secrets ADMIN_PASSWORD et SESSION_SECRET.' }, 503);
    }

    // Requêtes venues directement d'un autre domaine (tests, aperçu).
    const origin = request.headers.get('origin');
    const cors = origin && (origin === env.SITE_ORIGIN || origin.endsWith('.netlify.app') || origin.startsWith('http://localhost'))
      ? {
        'access-control-allow-origin': origin,
        'access-control-allow-credentials': 'true',
        'access-control-allow-headers': 'content-type,x-bjp-token',
        'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      }
      : {};
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    try {
      const response = await route(request, env, url, path, ip);
      for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
      return response;
    } catch (error) {
      const response = json({ error: 'Erreur interne', detail: String(error && error.message || error) }, 500);
      for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
      return response;
    }
  },
};

async function route(request, env, url, path, ip) {
  const { method } = request;
  const segments = path.split('/').filter(Boolean); // ['api', ...]
  if (segments[0] !== 'api') return json({ error: 'Introuvable' }, 404);
  const [, section, ...rest] = segments;

  /* ---------- santé ---------- */
  if (section === 'sante') return json({ ok: true });

  /* ---------- photos ---------- */
  if (section === 'photo' && method === 'GET') {
    if (rest.length > 2 || (rest[1] && rest[1] !== 'download')) return json({ error: 'Introuvable' }, 404);
    if (/^cover-[a-zA-Z0-9-]+$/.test(rest[0] || '')) {
      const owner = await env.DB.prepare('SELECT * FROM collections WHERE cover_key = ?').bind(rest[0]).first();
      if (!owner || rest.length !== 1) return new Response('Introuvable', { status: 404 });
      const admin = await isAdmin(request, env);
      if (!admin && (owner.collection_type === 'school' || !(await canSee(request, env, owner)))) return new Response('Accès refusé', { status: 403 });
      const object = await env.BUCKET.get(`covers/${rest[0]}.jpg`);
      return object ? new Response(object.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store' } }) : new Response('Introuvable', { status: 404 });
    }
    let photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ?').bind(rest[0]).first();
    if (!photo) return new Response('Introuvable', { status: 404 });
    let collection = await env.DB.prepare('SELECT * FROM collections WHERE id = ?').bind(photo.collection_id).first();
    if (collection?.collection_type === 'school' && !(await isAdmin(request, env))) {
      const studentSlug = url.searchParams.get('eleve') || '';
      const scoped = studentSlug.startsWith('eleve-') ? await getCollection(env, studentSlug) : null;
      if (!scoped || scoped.id !== collection.id || scoped.student_id !== photo.student_id) return new Response('Accès refusé', { status: 403 });
      collection = scoped;
      if (collection.delivery_active) {
        const finalPhoto = await env.DB.prepare(`SELECT d.r2_key, d.thumb_key, d.original_key, d.width, d.height
          FROM school_delivery_photos d JOIN photos p ON p.id = d.photo_id AND p.student_id = d.student_id
          WHERE d.student_id = ? AND d.photo_id = ? AND p.collection_id = ?`).bind(collection.student_id, photo.id, collection.id).first();
        if (!finalPhoto) return new Response("Accès refusé", { status: 403 });
        photo = { ...photo, ...finalPhoto };
      }
    }
    if (!collection || !(await canSee(request, env, collection))) return new Response('Accès refusé', { status: 403 });

    const download = rest[1] === 'download';
    if (download && galleryMode(collection) !== 'download') {
      return json({ error: 'Le téléchargement n’est pas activé pour cette galerie.' }, 403);
    }
    const quality = download ? url.searchParams.get('quality') : null;
    if (download && env.DOWNLOAD_EMAIL_REQUIRED === 'true' && !(await isAdmin(request, env))) {
      const downloadId = url.searchParams.get('d') || '';
      const record = downloadId ? await env.DB.prepare('SELECT * FROM download_requests WHERE id = ? AND collection_id = ?').bind(downloadId, collection.id).first() : null;
      const signed = url.searchParams.get('dt') || '';
      if (!record || !(await readToken(env.SESSION_SECRET, `download:${downloadId}`, signed)) || record.student_id !== (collection.student_id || null) || !JSON.parse(record.photo_ids).includes(photo.id) || record.quality !== (quality || 'original')) return json({error:'Indiquez votre nom et votre courriel avant de télécharger.'},403);
    }

    if (quality !== null && quality !== 'original' && quality !== 'social') {
      return json({ error: 'Choisissez la qualité originale ou la version pour les réseaux sociaux.' }, 400);
    }
    if (quality === 'original' && !photo.original_key) {
      return json({ error: 'Le fichier original n’est pas disponible pour cette photo. Choisissez la version pour les réseaux sociaux.' }, 409);
    }
    const downloadOriginal = quality !== 'social' && Boolean(photo.original_key);
    const key = download ? (downloadOriginal ? photo.original_key : photo.r2_key)
      : url.searchParams.get('s') === 'web' ? photo.r2_key : (photo.thumb_key || photo.r2_key);
    // Toute galerie « Pour sélectionner » montre la version filigranée (proof).
    // École : la preuve est obligatoire. Collection standard : si une ancienne
    // photo n'a pas encore de preuve, on garde l'image web pour ne pas briser la galerie.
    const protectedSelection = env.PROOF_REQUIRED === 'true' && galleryMode(collection) !== 'download' && !download && !(await isAdmin(request, env));
    const wantsProof = protectedSelection || url.searchParams.get('s') === 'proof';
    let object = await env.BUCKET.get(wantsProof ? `proofs/${photo.id}.jpg` : key);
    if (!object && wantsProof && collection.collection_type !== 'school') object = await env.BUCKET.get(key);
    if (!object) return new Response('Introuvable', { status: 404 });
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('cache-control', download || protectedSelection || collection.delivery_active ? 'private, no-store' : 'private, max-age=31536000, immutable');
    if (download) {
      headers.set('content-disposition', downloadDisposition(downloadOriginal ? photo : { ...photo, original_key: null }));
      headers.set('x-content-type-options', 'nosniff');
    }
    return new Response(object.body, { headers });
  }

  /* ---------- galerie du client ---------- */
  if (section === 'galerie') {
    const slug = rest[0];
    const collection = slug ? await getCollection(env, slug) : null;
    if (!collection) return json({ error: 'Galerie introuvable' }, 404);
    if (collection.collection_type === 'school' && !collection.student_id && !(await isAdmin(request, env))) return json({ error: 'Utilisez le lien privé de votre élève.' }, 403);

    // Only the deliberately chosen cover is visible before authentication.
    if (rest[1] === 'cover' && rest.length === 2 && method === 'GET') {
      if (collection.status !== 'publié' || collection.collection_type === 'school' || !collection.cover_key) return new Response('Introuvable', {status:404});
      let key;
      if (collection.cover_key.startsWith('cover-')) key = `covers/${collection.cover_key}.jpg`;
      else {
        const photo = await env.DB.prepare('SELECT r2_key FROM photos WHERE id = ? AND collection_id = ?').bind(collection.cover_key, collection.id).first();
        key = photo?.r2_key;
      }
      if (!key) return new Response('Introuvable', {status:404});
      const object = await env.BUCKET.get(key);
      if (!object) return new Response('Introuvable', {status:404});
      return new Response(object.body, {headers:{'content-type':object.httpMetadata?.contentType || 'image/jpeg','cache-control':'no-store'}});
    }

    if (rest[1] === 'download-request' && rest.length === 2 && method === 'POST') {
      if (!(await canSee(request, env, collection)) || galleryMode(collection) !== 'download') return json({error:'Accès refusé'},403);
      const body = await request.json().catch(() => null);
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({error:'Indiquez un courriel valide.'},400);
      if (!['full','advanced','social','bw'].includes(body.category) || !['original','social'].includes(body.quality) || !Array.isArray(body.photoIds) || !body.photoIds.length || body.photoIds.length > 5000) return json({error:'Choisissez les photos à télécharger.'},400);
      const {results: all} = await listPhotos(env,collection.id,collection.student_id);
      const wanted = new Set(body.photoIds);
      const chosen = all.filter(p => wanted.has(p.id) && (p.category || 'full') === body.category);
      if (chosen.length !== wanted.size || (body.quality === 'original' && chosen.some(p => !p.original_key))) return json({error:'Photos indisponibles.'},400);
      const downloadId = id();
      await env.DB.prepare('INSERT INTO download_requests(id,collection_id,student_id,email,photo_ids,category,quality) VALUES (?,?,?,?,?,?,?)').bind(downloadId,collection.id,collection.student_id || null,email,JSON.stringify(chosen.map(p=>p.id)),body.category,body.quality).run();
      let status = 'not_configured';
      if (env.RESEND_API_KEY && env.MAIL_FROM && env.MAIL_TO) {
        try {
          const text = `Demande de téléchargement\nGalerie : ${collection.client} (${collection.slug})\nCourriel : ${email}\nCatégorie : ${body.category}\nQualité : ${body.quality}\nPhotos : ${chosen.map(p=>p.filename || p.id).join(', ')}\nCette notification confirme la demande, pas l’enregistrement final sur l’appareil.`;
          const response = await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:`Bearer ${env.RESEND_API_KEY}`,'content-type':'application/json','Idempotency-Key':`download-${downloadId}`},body:JSON.stringify({from:env.MAIL_FROM,to:[env.MAIL_TO],subject:`Téléchargement demandé — ${collection.client} (${chosen.length} photos)`,text})});
          status = response.ok ? 'accepted' : 'failed';
        } catch { status = 'failed'; }
      }
      await env.DB.prepare('UPDATE download_requests SET notification_status = ? WHERE id = ?').bind(status,downloadId).run();
      return json({downloadId,token:await makeToken(env.SESSION_SECRET,`download:${downloadId}`,2),notificationStatus:status},201);
    }

    // Entrée par mot de passe
    if (rest[1] === 'session' && method === 'POST') {
      const scope = `g:${collection.id}`;
      if (await tooManyFails(env, scope, ip)) {
        return json({ error: 'Trop d’essais. Réessayez dans quinze minutes.' }, 429);
      }
      const body = await request.json().catch(() => ({}));
      if (collection.slug === 'metal-7' && (typeof body.employeeName !== 'string' || !body.employeeName.trim() || body.employeeName.length > 120)) {
        return json({ error: 'Veuillez actualiser la page et saisir votre prénom et votre nom.' }, 400);
      }
      if (!(await checkPassword(String(body.password || ''), collection.password_hash))) {
        await noteFail(env, scope, ip);
        await new Promise((r) => setTimeout(r, 400));
        return json({ error: 'Mot de passe incorrect.' }, 401);
      }
      const token = await makeToken(env.SESSION_SECRET, gallerySessionScope(collection), SESSION_HOURS);
      return json({ ok: true, token }, 200, { 'set-cookie': setCookie(galleryCookieName(collection.student_id || collection.id), token, SESSION_HOURS) });
    }

    // Envoi de la sélection
    if (rest[1] === 'selection' && method === 'POST') {
      if (!(await canSee(request, env, collection))) return json({ error: collection.slug === 'metal-7'
        ? 'Votre session a expiré. Rechargez la page pour entrer votre nom et votre mot de passe.'
        : 'Accès refusé' }, 403);
      if (galleryMode(collection) === 'download') {
        return json({ error: 'Cette galerie est destinée au téléchargement. Aucune sélection n’est à confirmer.' }, 409);
      }
      const body = await request.json().catch(() => ({}));
      const wanted = Array.isArray(body.photoIds) ? body.photoIds.slice(0, 500).map(String) : [];
      if (!wanted.length) return json({ error: 'Aucune photo choisie.' }, 400);

      const { results: photos } = await listPhotos(env, collection.id, collection.student_id);
      const chosen = photos.filter((p) => wanted.includes(p.id));
      if (!chosen.length) return json({ error: 'Photos introuvables.' }, 400);
      if (collection.student_id && wanted.some((pid) => !chosen.some((p) => p.id === pid))) return json({ error: 'Ces photos n’appartiennent pas à cet élève.' }, 400);

      const baseNote = String(body.note || '').slice(0, 2000);
      const photoNotes = body.photoNotes && typeof body.photoNotes === 'object' ? body.photoNotes : {};
      const retouches = chosen
        .map((p) => [p, String(photoNotes[p.id] || '').replace(/\s+/g, ' ').trim().slice(0, 500)])
        .filter(([, text]) => text)
        .map(([p, text]) => `- ${p.filename || p.id} : ${text}`);
      const note = [baseNote, retouches.length ? `Notes de retouche :\n${retouches.join('\n')}` : '']
        .filter(Boolean).join('\n\n').slice(0, 8000);
      // La selection est enregistree d'abord : meme si le courriel echoue, le
      // choix du client n'est jamais perdu.
      const saved = await env.DB
        .prepare('INSERT INTO selections (collection_id, photo_ids, note, student_id) VALUES (?, ?, ?, ?)')
        .bind(collection.id, JSON.stringify(chosen.map((p) => p.id)), note || null, collection.student_id || null).run();
      const emailStatus = await sendSelectionEmail(env, collection, chosen, note)
        .catch((error) => `erreur interne : ${String((error && error.message) || error)}`);
      const selectionId = saved?.meta?.last_row_id;
      if (selectionId) {
        await env.DB.prepare('UPDATE selections SET email_status = ? WHERE id = ?')
          .bind(emailStatus, selectionId).run().catch(() => {});
      }
      return json({ ok: true, count: chosen.length });
    }

    // Lecture de la galerie
    if (!rest[1] && method === 'GET') {
      const open = await canSee(request, env, collection);
      const base = {
        slug: collection.slug,
        client: collection.client,
        title: collection.title,
        date: collection.event_date,
        collectionType: collection.collection_type || 'standard',
        mode: galleryMode(collection),
        entranceCover: collection.status === 'publié' && collection.collection_type !== 'school' && collection.cover_key ? `/api/galerie/${encodeURIComponent(collection.slug)}/cover` : null,
        downloadEmailRequired: env.DOWNLOAD_EMAIL_REQUIRED === 'true',
        downloadsEnabled: galleryMode(collection) === 'download',
        maxPicks: collection.max_picks,
        extraPrice: collection.extra_price ?? 25,
      };
      if (!open) {
        const exists = collection.status === 'publié';
        return json({ ...base, locked: true, exists }, exists ? 200 : 404);
      }
      const { results: photos } = await listPhotos(env, collection.id, collection.student_id);
      const last = await env.DB
        .prepare(`SELECT photo_ids, submitted_at FROM selections WHERE collection_id = ?${collection.student_id ? ' AND student_id = ?' : ''} ORDER BY id DESC LIMIT 1`)
        .bind(...(collection.student_id ? [collection.id, collection.student_id] : [collection.id])).first();
      return json({
        ...base,
        locked: false,
        draft: collection.status !== 'publié',
        cover: collection.cover_key || photos[0]?.id || null,
        photos: photos.map((p) => ({ id: p.id, category: p.category || 'full', section: p.section || null, w: p.width, h: p.height,
          ...(collection.collection_type === 'school' ? { filename: p.filename } : {}),
          ...(galleryMode(collection) === 'download' ? { filename: p.filename, downloadFilename: downloadFilename(p), downloadQuality: p.original_key ? 'original' : 'web' } : {}),
        })),
        submitted: galleryMode(collection) === 'selection' && last ? { at: last.submitted_at, ids: JSON.parse(last.photo_ids) } : null,
      });
    }

    return json({ error: 'Introuvable' }, 404);
  }

  /* ---------- administration ---------- */
  if (section !== 'admin') return json({ error: 'Introuvable' }, 404);

  // Ouverture de session (seule route admin accessible sans cookie)
  if (rest[0] === 'session') {
    if (method === 'POST') {
      if (await tooManyFails(env, 'admin', ip)) {
        return json({ error: 'Trop d’essais. Réessayez dans quinze minutes.' }, 429);
      }
      const body = await request.json().catch(() => ({}));
      if (!safeEqual(String(body.password || ''), env.ADMIN_PASSWORD)) {
        await noteFail(env, 'admin', ip);
        await new Promise((r) => setTimeout(r, 400));
        return json({ error: 'Mot de passe incorrect.' }, 401);
      }
      const token = await makeToken(env.SESSION_SECRET, 'admin', ADMIN_HOURS);
      return json({ ok: true, token }, 200, { 'set-cookie': setCookie('bjp_admin', token, ADMIN_HOURS) });
    }
    if (method === 'DELETE') return json({ ok: true }, 200, { 'set-cookie': setCookie('bjp_admin', '', 0) });
    if (method === 'GET') return json({ ok: await isAdmin(request, env) });
  }

  if (!(await isAdmin(request, env))) return json({ error: 'Accès réservé' }, 401);

  /* ---------- liste et création ---------- */
  if (rest[0] === 'collections' && rest.length === 1) {
    if (method === 'GET') {
      const { results } = await env.DB.prepare(`
        SELECT c.*, (SELECT COUNT(*) FROM photos p WHERE p.collection_id = c.id) AS photo_count,
               (SELECT COUNT(*) FROM selections s WHERE s.collection_id = c.id) AS selection_count,
               (SELECT p.id FROM photos p WHERE p.collection_id = c.id ORDER BY p.position, p.created_at LIMIT 1) AS first_photo_id
        FROM collections c ORDER BY c.created_at DESC`).all();
      return json({ collections: results.map(publicShape) });
    }

    if (method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (body.collectionType !== undefined && !['standard', 'school'].includes(body.collectionType)) return json({ error: 'Type de collection invalide.' }, 400);
      if (body.mode !== undefined && !validMode(body.mode)) return json({ error: 'Choisissez « Sélection » ou « Téléchargement ».' }, 400);
      const client = String(body.client || '').trim();
      if (!client) return json({ error: 'Le nom du client est obligatoire.' }, 400);

      let slug = slugify(body.slug || client);
      if (!slug) slug = `galerie-${id().slice(0, 6)}`;
      if (await getCollection(env, slug)) slug = `${slug}-${id().slice(0, 4)}`;

      const password = String(body.password || '').trim();
      const row = {
        id: id(),
        slug,
        client,
        title: String(body.title || '').trim() || null,
        event_date: body.eventDate || null,
        mode: body.mode ?? 'selection',
        collection_type: body.collectionType ?? 'standard',
        max_picks: Number(body.maxPicks) > 0 ? Number(body.maxPicks) : null,
        extra_price: Number(body.extraPrice) >= 0 ? Number(body.extraPrice) : 25,
        password_hash: password ? await hashPassword(password) : null,
      };
      await env.DB.prepare(`INSERT INTO collections (id, slug, client, title, event_date, status, max_picks, extra_price, password_hash, mode, collection_type)
        VALUES (?, ?, ?, ?, ?, 'brouillon', ?, ?, ?, ?, ?)`)
        .bind(row.id, row.slug, row.client, row.title, row.event_date, row.max_picks, row.extra_price, row.password_hash, row.mode, row.collection_type).run();
      return json({ collection: publicShape({ ...row, status: 'brouillon', photo_count: 0, selection_count: 0 }) }, 201);
    }
  }

  /* ---------- une collection ---------- */
  if (rest[0] === 'collections' && rest[1]) {
    const collection = await getCollection(env, rest[1]);
    if (collection?.student_id) return json({ error: 'Utilisez la collection scolaire pour administrer cet élève.' }, 400);
    if (!collection) return json({ error: 'Collection introuvable' }, 404);
    const action = rest[2];

    if (action === 'groups' || action === 'students') {
      if (collection.collection_type !== 'school') return json({ error: 'Cette collection n’est pas scolaire.' }, 400);
      if (method !== 'POST') return json({ error: 'Méthode non permise.' }, 405);
      const body = await request.json().catch(() => ({}));
      const name = String(body.name || '').trim();
      if (!name || name.length > 120) return json({ error: 'Indiquez un nom de 1 à 120 caractères.' }, 400);
      const entityId = id();
      if (action === 'groups') {
        await env.DB.prepare('INSERT INTO school_groups (id, collection_id, name) VALUES (?, ?, ?)').bind(entityId, collection.id, name).run();
        return json({ group: { id: entityId, name, collectionId: collection.id } }, 201);
      }
      const group = await env.DB.prepare('SELECT id FROM school_groups WHERE id = ? AND collection_id = ?').bind(String(body.groupId || ''), collection.id).first();
      if (!group) return json({ error: 'Groupe introuvable dans cette collection.' }, 404);
      const linkKey = crypto.randomUUID().replace(/-/g, '');
      await env.DB.prepare('INSERT INTO school_students (id, group_id, name, link_key) VALUES (?, ?, ?, ?)').bind(entityId, group.id, name, linkKey).run();
      return json({ student: { id: entityId, name, groupId: group.id, slug: `eleve-${linkKey}` } }, 201);
    }

    if (!action && method === 'GET') {
      let groups = [], students = [];
      if (collection.collection_type === 'school') {
        groups = (await env.DB.prepare('SELECT id, name FROM school_groups WHERE collection_id = ? ORDER BY created_at, id').bind(collection.id).all()).results;
        students = (await env.DB.prepare("SELECT s.id, s.name, 'eleve-' || s.link_key AS slug, s.group_id AS groupId FROM school_students s JOIN school_groups g ON g.id = s.group_id WHERE g.collection_id = ? ORDER BY s.created_at, s.id").bind(collection.id).all()).results;
      }
      const { results: photos } = await listPhotos(env, collection.id, collection.student_id);
      const { results: selections } = await env.DB
        .prepare('SELECT * FROM selections WHERE collection_id = ? ORDER BY id DESC LIMIT 500')
        .bind(collection.id).all();
      const downloads = env.DOWNLOAD_EMAIL_REQUIRED === 'true' ? (await env.DB.prepare('SELECT id,email,category,quality,notification_status,created_at,photo_ids FROM download_requests WHERE collection_id = ? ORDER BY created_at DESC LIMIT 500').bind(collection.id).all()).results : [];
      const byId = new Map(photos.map((p) => [p.id, p]));
      return json({
        collection: publicShape(collection),
        groups, students, downloads,
        photos: photos.map((p) => ({ id: p.id, studentId: p.student_id || null, category: p.category || 'full', section: p.section || null, filename: p.filename, downloadFilename: downloadFilename(p), w: p.width, h: p.height, downloadQuality: p.original_key ? 'original' : 'web' })),
        selections: selections.map((s) => {
          const ids = JSON.parse(s.photo_ids);
          return {
            at: s.submitted_at,
            studentId: s.student_id || null,
            note: s.note,
            emailStatus: s.email_status || null,
            photos: ids.map((pid) => ({ id: pid, filename: byId.get(pid)?.filename || pid })),
          };
        }),
      });
    }

    if (!action && method === 'PATCH') {
      const body = await request.json().catch(() => ({}));
      if (body.collectionType !== undefined && !['standard', 'school'].includes(body.collectionType)) return json({ error: 'Type de collection invalide.' }, 400);
      if (body.mode !== undefined && !validMode(body.mode)) return json({ error: 'Choisissez « Sélection » ou « Téléchargement ».' }, 400);
      const sets = [];
      const values = [];
      const put = (column, value) => { sets.push(`${column} = ?`); values.push(value); };

      if (body.client !== undefined) put('client', String(body.client).trim());
      if (body.title !== undefined) put('title', String(body.title).trim() || null);
      if (body.eventDate !== undefined) put('event_date', body.eventDate || null);
      if (body.mode !== undefined) put('mode', body.mode);
      if (body.collectionType === 'standard' && collection.collection_type === 'school') {
        const hasGroups = await env.DB.prepare('SELECT id FROM school_groups WHERE collection_id = ? LIMIT 1').bind(collection.id).first();
        if (hasGroups) return json({ error: 'Cette collection contient des groupes scolaires et doit conserver le type École.' }, 409);
      }
      if (body.collectionType !== undefined) put('collection_type', body.collectionType);
      if (body.maxPicks !== undefined) put('max_picks', Number(body.maxPicks) > 0 ? Number(body.maxPicks) : null);
      if (body.extraPrice !== undefined) put('extra_price', Number(body.extraPrice) >= 0 ? Number(body.extraPrice) : 25);
      if (env.PROOF_REQUIRED === 'true' && collection.collection_type === 'school' && (body.mode || galleryMode(collection)) !== 'download' && body.status === 'publié') {
        const { results: photos } = await listPhotos(env, collection.id);
        if (await countProtectedPhotos(env, photos) !== photos.length) return json({ error: 'Protégez toutes les photos avant de publier la galerie de sélection.' }, 409);
      }
      if (body.status !== undefined) put('status', body.status === 'publié' ? 'publié' : 'brouillon');
      if (body.cover !== undefined) put('cover_key', body.cover || null);
      if (body.password !== undefined) {
        const password = String(body.password).trim();
        put('password_hash', password ? await hashPassword(password) : null);
      }
      if (body.slug !== undefined) {
        const next = slugify(body.slug);
        if (!next) return json({ error: 'Adresse invalide.' }, 400);
        const taken = await getCollection(env, next);
        if (taken && taken.id !== collection.id) return json({ error: 'Cette adresse est déjà prise.' }, 409);
        put('slug', next);
      }
      if (!sets.length) return json({ error: 'Rien à modifier.' }, 400);

      values.push(collection.id);
      await env.DB.prepare(`UPDATE collections SET ${sets.join(', ')} WHERE id = ?`).bind(...values).run();
      const fresh = await env.DB.prepare('SELECT * FROM collections WHERE id = ?').bind(collection.id).first();
      return json({ collection: publicShape(fresh) });
    }

    if (!action && method === 'DELETE') {
      const { results: photos } = await env.DB.prepare('SELECT id, r2_key, thumb_key, original_key FROM photos WHERE collection_id = ?')
        .bind(collection.id).all();
      const keys = photos.flatMap((p) => [p.r2_key, p.thumb_key, p.original_key, `proofs/${p.id}.jpg`]).filter(Boolean);
      for (let i = 0; i < keys.length; i += 500) await env.BUCKET.delete(keys.slice(i, i + 500));
      await env.DB.batch([
        env.DB.prepare('DELETE FROM selections WHERE collection_id = ?').bind(collection.id),
        env.DB.prepare('DELETE FROM photos WHERE collection_id = ?').bind(collection.id),
        ...(collection.collection_type === 'school' ? [
          env.DB.prepare('DELETE FROM school_students WHERE group_id IN (SELECT id FROM school_groups WHERE collection_id = ?)').bind(collection.id),
          env.DB.prepare('DELETE FROM school_groups WHERE collection_id = ?').bind(collection.id),
        ] : []),
        env.DB.prepare('DELETE FROM collections WHERE id = ?').bind(collection.id),
      ]);
      return json({ ok: true });
    }

    if (action === 'proof-status' && method === 'GET') {
      const { results: photos } = await listPhotos(env, collection.id);
      const protectedCount = await countProtectedPhotos(env, photos);
      return json({ total: photos.length, protected: protectedCount, missing: photos.length - protectedCount });
    }

    if (action === 'proof' && rest[3] && method === 'POST') {
      const photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ?').bind(rest[3]).first();
      if (!photo || photo.collection_id !== collection.id) return json({ error: 'Photo introuvable.' }, 404);
      const form = await request.formData(); const proof = form.get('proof');
      if (!(proof instanceof File) || proof.type !== 'image/jpeg' || !proof.size || proof.size > 3 * 1024 * 1024) return json({ error: 'Aperçu JPEG invalide.' }, 400);
      await env.BUCKET.put(`proofs/${photo.id}.jpg`, proof.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
      return json({ ok: true });
    }

    if (action === 'cover' && method === 'POST') {
      const form = await request.formData();
      const image = form.get('image');
      if (!(image instanceof File) || image.type !== 'image/jpeg' || !image.size || image.size > 10 * 1024 * 1024) return json({ error: 'Choisissez une image JPEG de 10 Mo ou moins.' }, 400);
      const cover = `cover-${id()}`;
      await env.BUCKET.put(`covers/${cover}.jpg`, image.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
      await env.DB.prepare('UPDATE collections SET cover_key = ? WHERE id = ?').bind(cover, collection.id).run();
      if (collection.cover_key?.startsWith('cover-')) await env.BUCKET.delete(`covers/${collection.cover_key}.jpg`);
      return json({ collection: publicShape({ ...collection, cover_key: cover }) });
    }

    /* ---------- sections : classer des photos (ex. Cérémonie, Soirée) ---------- */
    if (action === 'sections' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const ids = Array.isArray(body.photoIds) ? [...new Set(body.photoIds.map(String))].slice(0, 2000) : [];
      if (!ids.length) return json({ error: 'Choisissez au moins une photo.' }, 400);
      const section = cleanSection(body.section);
      try {
        for (let i = 0; i < ids.length; i += 90) {
          const chunk = ids.slice(i, i + 90);
          await env.DB.prepare(`UPDATE photos SET section = ? WHERE collection_id = ? AND id IN (${chunk.map(() => '?').join(',')})`)
            .bind(section, collection.id, ...chunk).run();
        }
      } catch (error) {
        if (missingSection(error)) return json({ error: 'Les sections ne sont pas encore activées : appliquez la migration 0007_photo_sections.sql.' }, 409);
        throw error;
      }
      return json({ ok: true, section, count: ids.length });
    }

    /* ---------- original envoyé à part, en flux direct ----------
       Le fichier passe tel quel vers R2 sans être analysé par le Worker :
       un gros original lu avec formData() dépassait la limite de 10 ms de
       calcul du forfait gratuit (erreur 503 « exceededCpu »). */
    if (action === 'photos' && rest[3] && rest[4] === 'original' && method === 'PUT') {
      const photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ?').bind(rest[3]).first();
      if (!photo || photo.collection_id !== collection.id) return json({ error: 'Photo introuvable.' }, 404);
      const type = resolveOriginalType({ type: (request.headers.get('content-type') || '').split(';')[0].trim(), name: url.searchParams.get('name') || '' });
      if (!type) return json({ error: 'L’original doit être une image JPEG, PNG ou WebP.' }, 400);
      const size = Number(request.headers.get('content-length') || 0);
      if (!request.body || !size || size > MAX_ORIGINAL_BYTES) return json({ error: 'L’original doit contenir une image de 75 Mo ou moins.' }, 413);
      const originalKey = `collections/${collection.id}/${photo.id}-original.${ORIGINAL_TYPES[type]}`;
      await env.BUCKET.put(originalKey, request.body, { httpMetadata: { contentType: type } });
      if (photo.original_key && photo.original_key !== originalKey) await env.BUCKET.delete(photo.original_key);
      await env.DB.prepare('UPDATE photos SET original_key = ? WHERE id = ?').bind(originalKey, photo.id).run();
      return json({ ok: true, downloadQuality: 'original' });
    }

    /* ---------- téléversement d'une photo ---------- */
    if (action === 'photos' && method === 'POST') {
      const form = await request.formData();
      const studentId = form.get('studentId') || null;
      if (collection.collection_type === 'school' && !studentId) return json({ error: 'Choisissez un élève avant d’ajouter des photos.' }, 400);
      if (studentId) {
        const student = await env.DB.prepare('SELECT s.id FROM school_students s JOIN school_groups g ON g.id = s.group_id WHERE s.id = ? AND g.collection_id = ?').bind(String(studentId), collection.id).first();
        if (collection.collection_type !== 'school' || !student) return json({ error: 'Élève introuvable dans cette collection.' }, 400);
      }
      const category = form.get('category') || 'full';
      if (!['full', 'advanced', 'social', 'bw'].includes(category)) return json({ error: 'Catégorie invalide.' }, 400);
      const web = form.get('web');
      const thumb = form.get('thumb');
      const original = form.get('original');
      if (!(web instanceof File)) return json({ error: 'Fichier manquant.' }, 400);
      if (original !== null) {
        if (!(original instanceof File) || !resolveOriginalType(original)) {
          return json({ error: 'L’original doit être une image JPEG, PNG ou WebP.' }, 400);
        }
        if (!original.size || original.size > MAX_ORIGINAL_BYTES) return json({ error: 'L’original doit contenir une image de 75 Mo ou moins.' }, 413);
      }

      const photoId = id();
      const webKey = `collections/${collection.id}/${photoId}-web.jpg`;
      const thumbKey = `collections/${collection.id}/${photoId}-thumb.jpg`;
      const originalKey = original instanceof File ? `collections/${collection.id}/${photoId}-original.${ORIGINAL_TYPES[resolveOriginalType(original)]}` : null;
      await env.BUCKET.put(webKey, web.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
      if (thumb instanceof File) {
        await env.BUCKET.put(thumbKey, thumb.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
      }
      if (originalKey) await env.BUCKET.put(originalKey, original.stream(), { httpMetadata: { contentType: resolveOriginalType(original) } });

      const next = await env.DB.prepare('SELECT COALESCE(MAX(position), 0) + 1 AS n FROM photos WHERE collection_id = ?')
        .bind(collection.id).first();
      const section = cleanSection(form.get('section'));
      const values = [photoId, collection.id, webKey, thumb instanceof File ? thumbKey : null,
        String(form.get('filename') || '').slice(0, 200) || null,
        Number(form.get('width')) || null, Number(form.get('height')) || null, next.n, originalKey, category, studentId];
      const insert = (withSection) => env.DB.prepare(`INSERT INTO photos (id, collection_id, r2_key, thumb_key, filename, width, height, position, original_key, category, student_id${withSection ? ', section' : ''})
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${withSection ? ', ?' : ''})`)
        .bind(...values, ...(withSection ? [section] : [])).run();
      if (section) {
        try { await insert(true); }
        catch (error) { if (!missingSection(error)) throw error; await insert(false); }
      } else await insert(false);

      return json({ photo: { id: photoId, studentId, category, section, filename: form.get('filename'), w: Number(form.get('width')) || null, h: Number(form.get('height')) || null,
        downloadFilename: downloadFilename({ id: photoId, filename: form.get('filename'), original_key: originalKey }),
        downloadQuality: originalKey ? 'original' : 'web' } }, 201);
    }
  }

  /* ---------- suppression d'une photo ---------- */
  if (rest[0] === 'photos' && rest[1] && method === 'DELETE') {
    const photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ?').bind(rest[1]).first();
    if (!photo) return json({ error: 'Photo introuvable' }, 404);
    await env.BUCKET.delete([photo.r2_key, photo.thumb_key, photo.original_key, `proofs/${photo.id}.jpg`].filter(Boolean));
    await env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(photo.id).run();
    await env.DB.prepare('UPDATE collections SET cover_key = NULL WHERE cover_key = ?').bind(photo.id).run();
    return json({ ok: true });
  }

  return json({ error: 'Introuvable' }, 404);
}

function publicShape(row) {
  return {
    id: row.id,
    slug: row.slug,
    client: row.client,
    title: row.title,
    date: row.event_date,
    status: row.status,
    mode: galleryMode(row),
    collectionType: row.collection_type || 'standard',
    downloadsEnabled: galleryMode(row) === 'download',
    maxPicks: row.max_picks,
    extraPrice: row.extra_price ?? 25,
    // Tant que personne n'a choisi d'étoile de couverture, la première photo
    // ajoutée sert de repère visuel dans la liste des collections.
    cover: row.cover_key || row.first_photo_id || null,
    hasPassword: Boolean(row.password_hash),
    photoCount: row.photo_count ?? undefined,
    selectionCount: row.selection_count ?? undefined,
    createdAt: row.created_at,
  };
}

// Point d'entrée unique vers l'API des galeries (Worker Cloudflare).
// En production, Netlify relaie /api/* vers le Worker : pour le visiteur tout
// se passe sur behnjproductions.ca.
//
// Le jeton de session est gardé à deux endroits : un cookie posé par le Worker
// et une copie locale renvoyée en en-tête. Les deux chemins mènent au même
// contrôle côté serveur; garder la copie locale évite toute surprise si
// l'hébergeur relaie les cookies autrement.

let active = { key: null, token: null };

const storeKey = (key) => `bjp-tok-${key}`;

function read(key) {
  try { return window.localStorage.getItem(storeKey(key)); } catch { return null; }
}

export function useSession(key) {
  active = { key, token: read(key) };
}

export function saveSession(key, token) {
  active = { key, token: token || null };
  try {
    if (token) window.localStorage.setItem(storeKey(key), token);
    else window.localStorage.removeItem(storeKey(key));
  } catch { /* navigation privée */ }
}

export function clearSession(key) {
  saveSession(key, null);
}

export async function api(path, options = {}) {
  const headers = { ...options.headers };
  if (active.token) headers['x-bjp-token'] = active.token;
  if (options.body && !(options.body instanceof FormData)) headers['content-type'] = 'application/json';

  // Large multipart originals bypass Netlify's request-size limit. Local uploads
  // stay on the development proxy; the same admin token authenticates both.
  const directUpload = options.body instanceof FormData && options.method === 'POST'
    && /^\/admin\/collections\/[^/]+\/(?:photos|cover)$/.test(path)
    && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
  if (directUpload && !active.token) throw new Error('Reconnectez-vous avant d’envoyer les photos.');
  const endpoint = directUpload ? `https://bjp-galeries.behnjedy.workers.dev/api${path}` : `/api${path}`;
  const response = await fetch(endpoint, { ...options, credentials: directUpload ? 'omit' : 'include', headers,
    signal: options.signal || (options.body instanceof FormData ? AbortSignal.timeout(300000) : undefined) });

  let data = null;
  try { data = await response.json(); } catch { /* réponse vide */ }

  if (!response.ok) {
    const message = data && data.error
      ? (data.detail ? `${data.error} : ${data.detail}` : data.error)
      : `Erreur ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function photoUrl(photoId, size = 'thumb') {
  const token = active.token ? `&t=${encodeURIComponent(active.token)}` : '';
  const studentSlug = active.key?.startsWith('g:eleve-') ? active.key.slice(2) : '';
  const student = studentSlug ? `&eleve=${encodeURIComponent(studentSlug)}` : '';
  return `/api/photo/${photoId}?s=${size}${token}${student}`;
}

let watermarkLogo;
function loadWatermarkLogo() {
  if (!watermarkLogo) watermarkLogo = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { watermarkLogo = null; reject(new Error('Logo du filigrane introuvable.')); };
    img.src = '/assets/v3/logo-cream.png';
  });
  return watermarkLogo;
}

/**
 * Réduit une photo dans le navigateur avant l'envoi : le fichier d'origine
 * reste inchangé. On prépare une version web et une vignette pour garder
 * l'affichage léger; le mode téléchargement peut aussi envoyer l'original.
 */
export async function prepareImage(file, maxSide, quality, watermark = false) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  if (watermark === 'logo') {
    const logo = await loadWatermarkLogo();
    // Logo dans le tiers inférieur (sur le torse) pour ne pas cacher les visages.
    const logoWidth = Math.min(width * 0.55, height * 0.8);
    const logoHeight = logoWidth * (logo.height / logo.width);
    const logoY = Math.min(height * 0.8 - logoHeight / 2, height * 0.97 - logoHeight);
    context.save();
    context.globalAlpha = 0.1;
    context.shadowColor = 'rgba(0,0,0,0)';
    context.shadowBlur = Math.max(4, logoWidth * 0.02);
    context.drawImage(logo, (width - logoWidth) / 2, logoY, logoWidth, logoHeight);
    context.restore();
  } else if (watermark) {
    const barHeight = Math.max(24, height * 0.045);
    const y = height * 0.68 - barHeight / 2;
    context.fillStyle = 'rgba(159,18,4,0.65)';
    context.fillRect(0, y, width, barHeight);
    const text = 'PHOTO NON RETOUCHÉE • POUR SÉLECTION UNIQUEMENT';
    let fontSize = Math.min(barHeight * 0.55, width / 28);
    context.font = `bold ${fontSize}px Arial`;
    while (context.measureText(text).width > width * 0.94) { fontSize -= 0.5; context.font = `bold ${fontSize}px Arial`; }
    context.fillStyle = '#fff'; context.textAlign = 'center'; context.textBaseline = 'middle';
    context.fillText(text, width / 2, y + barHeight / 2);
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  return { blob, width, height };
}

/**
 * Envoie l'original d'une photo déjà créée, en flux direct vers le Worker
 * (requête PUT avec le fichier brut). Le Worker n'a rien à décoder : c'est ce
 * qui évite l'erreur 503 « exceededCpu » sur les gros fichiers.
 */
export async function uploadOriginal(path, file, type) {
  const local = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (!local && !active.token) throw new Error('Reconnectez-vous avant d’envoyer les photos.');
  const base = local ? `/api${path}` : `https://bjp-galeries.behnjedy.workers.dev/api${path}`;
  const headers = { 'content-type': type || file.type || 'application/octet-stream' };
  if (active.token) headers['x-bjp-token'] = active.token;
  const response = await fetch(`${base}?name=${encodeURIComponent(file.name)}`, {
    method: 'PUT', body: file, headers, credentials: local ? 'include' : 'omit', signal: AbortSignal.timeout(300000),
  });
  let data = null;
  try { data = await response.json(); } catch { /* réponse vide */ }
  if (!response.ok) {
    const error = new Error((data && data.error) || `Erreur ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

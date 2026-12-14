import { PHOTO_CATEGORIES, categoryPhotos } from './gallery-categories.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, CaretLeft, Check, Copy, DownloadSimple, EnvelopeSimple, Image as ImageIcon, Lock,
  MagnifyingGlass, Plus, SignOut, Star, Trash, UploadSimple, Warning, X,
  ArrowLeft, DotsThree, Eye, GearSix, LinkSimple, FolderSimple, FolderSimplePlus, ShieldCheck, ArrowsLeftRight,
} from '@phosphor-icons/react';
import { api, clearSession, photoUrl, prepareImage, saveSession, useSession } from './api.js';
import './admin-cinema.css';
import './admin-studio.css';

const SESSION_TYPES = ['Mariage', 'Corporatif', 'Famille', 'Maternité', 'Nouveau-né', 'Portrait', 'Couple', 'Événement', 'Scolaire', 'Immobilier'];

function SessionTitle({ value, onChange, disabled = false }) {
  const [custom, setCustom] = useState(() => Boolean(value && !SESSION_TYPES.includes(value)));
  return <div className="adm-session-title">
    <label><span>Titre de la séance <small>facultatif</small></span>
      <select value={custom ? 'custom' : value} disabled={disabled} onChange={(event) => {
        const next = event.target.value;
        setCustom(next === 'custom');
        onChange({ target: { value: next === 'custom' ? '' : next } });
      }}>
        <option value="">Choisir un type de séance</option>
        {SESSION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
        <option value="custom">Autre — titre personnalisé</option>
      </select>
    </label>
    {custom && <label>Titre personnalisé
      <input value={value} onChange={onChange} disabled={disabled} placeholder="p. ex. : Mariage au Vieux-Quai" />
    </label>}
  </div>;
}

const WEB_SIDE = 2000;   // côté le plus long de la version web
const COVER_SIDE = 3200;
const THUMB_SIDE = 700;  // côté le plus long de la vignette
const ORIGINAL_MAX_BYTES = 75 * 1024 * 1024;
const DOWNLOAD_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
// Certains navigateurs (et certains exports macOS/Windows) ne remplissent pas
// file.type pour un JPEG ou un PNG pourtant valide : on retombe sur
// l'extension du nom de fichier avant de refuser l'envoi.
const DOWNLOAD_EXT_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
function resolvedDownloadType(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  return DOWNLOAD_TYPES.has(file.type) ? file.type : DOWNLOAD_EXT_TYPES[ext] || null;
}

function downloadFileIssue(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const type = resolvedDownloadType(file);
  if (!type) return `n'est pas reconnu comme JPEG, PNG ou WebP (format détecté : ${file.type || 'inconnu, à partir de .' + (ext || '?')})`;
  if (!file.size) return 'est vide';
  if (file.size > ORIGINAL_MAX_BYTES) return `pèse ${(file.size / (1024 * 1024)).toFixed(1)} Mo, la limite est de 75 Mo`;
  return null;
}

const modeLabel = (mode) => mode === 'download' ? 'Pour télécharger' : 'Pour sélectionner';

function GalleryMode({ value, onChange, collectionType, onTypeChange, disabled = false }) {
  const school = collectionType === 'school';
  const chooseMode = (event) => {
    onTypeChange({ target: { value: 'standard' } });
    onChange(event);
  };
  const choices = (nested = false) => <div className="adm-mode-choice__options">
    {['selection', 'download'].map((mode) => <label key={mode} className={(nested || !school) && value === mode ? 'is-selected' : ''}>
      <input type="radio" name={nested ? 'school-mode' : 'collection-experience'} value={mode} checked={(nested || !school) && value === mode} onChange={nested ? onChange : chooseMode} />
      <span><strong>{modeLabel(mode)}</strong><span>{mode === 'selection' ? 'Le client choisit ses photos et confirme sa sélection.' : 'Le client télécharge les photos livrées, sans envoyer de sélection.'}</span></span>
    </label>)}
    {!nested && <label className={school ? 'is-selected' : ''}>
      <input type="radio" name="collection-experience" value="school" checked={school} onChange={onTypeChange} />
      <span><strong>École</strong><span>Une collection scolaire pour sélectionner ou télécharger les photos.</span></span>
    </label>}
  </div>;
  return <fieldset className="adm-mode-choice" disabled={disabled}>
    <legend>Que doit faire le client?</legend>
    {choices()}
    {school && <fieldset className="adm-mode-choice adm-school-choice"><legend>École — choisissez l’expérience</legend>{choices(true)}</fieldset>}
    {value === 'download' && <p className="adm-hint">Toutes les photos de cette galerie seront accessibles au téléchargement.</p>}
  </fieldset>;
}

function WebCopiesNotice({ count }) {
  if (!count) return null;
  return <p className="adm-download-notice"><Warning size={18} /><span>{count} photo{count > 1 ? 's' : ''} {count > 1 ? 'ont seulement une version web' : 'a seulement une version web'} (2 000 px maximum). Cette version sera proposée au téléchargement. Ajoutez les fichiers finaux pour livrer leur pleine résolution.</span></p>;
}

const slugify = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function formatDate(value) {
  if (!value) return 'Sans date';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
}

function useCopy() {
  const [copied, setCopied] = useState('');
  const copy = (text, tag) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(tag);
      setTimeout(() => setCopied(''), 1800);
    });
  };
  return [copied, copy];
}

/* ------------------------------------------------------------- connexion --- */

function Login({ onIn }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/admin/session', { method: 'POST', body: JSON.stringify({ password }) });
      saveSession('admin', data.token);
      onIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="admin-cinema adm-login">
      <header className="adm-login__masthead">
        <a className="adm-wordmark" href="/">BEHN J. PRODUCTIONS</a>
        <span className="adm-studio-label">Espace studio</span>
      </header>
      <main className="adm-login__layout">
        <div className="adm-login__intro">
          <p className="adm-eyebrow">L’art de livrer vos images</p>
          <h1>Votre regard.<br /><em>Votre studio.</em></h1>
          <p>Un espace pour vos collections,<br />et les instants qui comptent.</p>
          <span className="adm-login__signature">Photographie &amp; films</span>
        </div>
        <form className="adm-login__panel" onSubmit={submit}>
          <div className="adm-login__icon" aria-hidden="true"><Lock size={21} weight="light" /></div>
          <p className="adm-eyebrow">Accès privé</p>
          <h2>Bienvenue au studio.</h2>
          <p className="adm-login__description">Retrouvez vos galeries et les sélections de vos clients.</p>
          <label>Mot de passe
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe" autoFocus autoComplete="current-password" required />
          </label>
          {error && <p className="adm-error" role="alert">{error}</p>}
          <button className="adm-primary" type="submit" disabled={busy || !password}>
            {busy ? 'Vérification…' : 'Entrer dans le studio'} <ArrowRight size={20} />
          </button>
        </form>
      </main>
      <footer className="adm-login__footer"><span>Behn J. Productions</span><span>Administration des galeries</span></footer>
    </div>
  );
}

/* --------------------------------------------------------------- la liste --- */

function CollectionList({ collections, onOpen, onNew, onDelete, query, setQuery }) {
  const [filter, setFilter] = useState('all');
  const shown = collections
    .filter((c) => filter === 'all' || (filter === 'selection' ? c.mode !== 'download' : c.mode === 'download'))
    .filter((c) => `${c.client} ${c.title || ''}`.toLowerCase().includes(query.toLowerCase()));
  const waiting = collections.filter((c) => c.selectionCount > 0).length;
  return (
    <div className="st-list">
      <header className="st-list__head">
        <div><h1>Collections</h1><p>{collections.length} collection{collections.length === 1 ? '' : 's'}{waiting > 0 ? ` · ${waiting} sélection${waiting > 1 ? 's' : ''} reçue${waiting > 1 ? 's' : ''}` : ''}</p></div>
        <button className="st-btn st-btn--primary" type="button" onClick={onNew}><Plus size={18} weight="bold" /> Nouvelle collection</button>
      </header>
      <div className="st-list__bar">
        <div className="st-tabs" role="tablist">
          {[['all', 'Toutes'], ['selection', 'Sélection'], ['download', 'Livraison']].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? 'is-active' : ''} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
        <label className="st-search"><MagnifyingGlass size={17} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher" aria-label="Rechercher une collection" />
        </label>
      </div>
      {shown.length === 0 ? (
        <button type="button" className="st-empty" onClick={onNew}>
          <ImageIcon size={34} weight="light" />
          <strong>{collections.length === 0 ? 'Créez votre première collection' : 'Aucun résultat'}</strong>
          {collections.length === 0 && <span>Ajoutez vos photos et envoyez le lien à votre client.</span>}
        </button>
      ) : (
        <div className="st-cards">
          {shown.map((c) => (
            <article className="st-card" key={c.id}>
              <button type="button" className="st-card__cover" onClick={() => onOpen(c.slug)} aria-label={`Ouvrir ${c.client}`}>
                {c.cover ? <img src={photoUrl(c.cover)} alt="" loading="lazy" /> : <span><ImageIcon size={30} weight="thin" /></span>}
                {c.selectionCount > 0 && <b className="st-card__flag"><Check size={12} weight="bold" /> Sélection reçue</b>}
              </button>
              <div className="st-card__body">
                <h2><button type="button" onClick={() => onOpen(c.slug)}>{c.client}</button></h2>
                <p><i className={c.status === 'publié' ? 'is-live' : ''} />{c.status === 'publié' ? 'Publiée' : 'Brouillon'} · {c.photoCount} photo{c.photoCount === 1 ? '' : 's'} · {c.collectionType === 'school' ? 'École' : c.mode === 'download' ? 'Livraison' : 'Sélection'}</p>
              </div>
              <button type="button" className="st-card__del" onClick={() => onDelete(c)} aria-label={`Supprimer ${c.client}`} title="Supprimer"><Trash size={15} /></button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- création --- */

function NewCollection({ onCancel, onCreate }) {
  const [form, setForm] = useState({ client: '', title: '', eventDate: '', password: '', collectionType: 'standard', mode: 'selection', maxPicks: '', extraPrice: '25' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const slug = slugify(form.client);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onCreate(form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="st-new">
      <button className="st-back" type="button" onClick={onCancel}><ArrowLeft size={16} /> Collections</button>
      <form className="st-new__card" onSubmit={submit}>
        <h1>Nouvelle collection</h1>
        <label className="st-field">Nom de la collection
          <input value={form.client} onChange={set('client')} placeholder="p. ex. : Famille Tremblay" required autoFocus />
        </label>
        <div className="st-row">
          <SessionTitle value={form.title} onChange={set('title')} disabled={busy} />
          <label className="st-field"><span>Date <small>facultatif</small></span>
            <input type="date" value={form.eventDate} onChange={set('eventDate')} />
          </label>
        </div>
        <GalleryMode collectionType={form.collectionType} onTypeChange={set('collectionType')} value={form.mode} onChange={set('mode')} disabled={busy} />
        <details className="st-more">
          <summary>Options avancées</summary>
          <label className="st-field"><span>Mot de passe <small>facultatif</small></span>
            <input value={form.password} onChange={set('password')} placeholder="Vide = accès avec le lien seulement" />
          </label>
          {form.mode === 'selection' && <div className="st-row">
            <label className="st-field"><span>Photos incluses <small>facultatif</small></span>
              <input type="number" min="1" value={form.maxPicks} onChange={set('maxPicks')} placeholder="p. ex. : 15" />
            </label>
            <label className="st-field">Photo supplémentaire ($)
              <input type="number" min="0" value={form.extraPrice} onChange={set('extraPrice')} placeholder="25" />
            </label>
          </div>}
        </details>
        {slug && <p className="st-hint">Lien : behnjproductions.ca/galerie/{slug}</p>}
        {error && <p className="st-alert" role="alert">{error}</p>}
        <div className="st-new__foot"><button className="st-btn" type="button" onClick={onCancel}>Annuler</button><button className="st-btn st-btn--primary" type="submit" disabled={busy}>{busy ? 'Création…' : 'Créer la collection'}</button></div>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------- éditeur --- */

function SchoolNavigator({ data, groupId, studentId, onGroup, onStudent, onCreate, onAddFiles, upload, busy }) {
  const [name, setName] = useState('');
  const [dropStudent, setDropStudent] = useState(null);
  const group = data.groups?.find((g) => g.id === groupId);
  const student = data.students?.find((s) => s.id === studentId);
  const students = (data.students || []).filter((s) => s.groupId === groupId);
  const create = async (event) => {
    event.preventDefault();
    if (await onCreate(group ? 'students' : 'groups', name)) setName('');
  };
  return <section className="adm-school" aria-label="Organisation scolaire">
    <nav className="adm-school__breadcrumbs" aria-label="Navigation scolaire">
      <button className="adm-back" type="button" disabled={busy} onClick={() => { onGroup(null); onStudent(null); setName(''); }}>Tous les groupes</button>
      {group && <><span>›</span><button className="adm-back" type="button" disabled={busy} onClick={() => { onStudent(null); setName(''); }}>{group.name}</button></>}
      {student && <><span>›</span><span>{student.name}</span></>}
    </nav>
    <div className="adm-section-heading"><div><p className="adm-eyebrow">École · {student ? 'Les photos de l’élève' : group ? 'Les élèves du groupe' : 'Les groupes de la collection'}</p><h2>{student?.name || group?.name || 'Les groupes'}</h2></div></div>
    {student ? <button className="adm-ghost" type="button" disabled={busy} onClick={() => onStudent(null)}><CaretLeft size={17} /> Retour au groupe</button> : <>
      <form className="adm-school__create adm-settings" onSubmit={create}>
        <label>{group ? 'Nom de l’élève' : 'Nom du groupe'}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required disabled={busy} placeholder={group ? 'p. ex. : Ana Tremblay' : 'p. ex. : Groupe 101'} /></label>
        <button className="adm-primary" type="submit" disabled={busy || !name.trim()}><Plus size={17} /> {group ? 'Créer un élève' : 'Créer un groupe'}</button>
      </form>
      <div className="adm-school__cards">
        {(group ? students : data.groups || []).map((item) => <button className={`adm-school__card ${dropStudent === item.id ? 'is-dragging' : ''}`} type="button" key={item.id} disabled={busy}
          onDragOver={(event) => { if (!group) return; event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = busy ? 'none' : 'copy'; if (!busy) setDropStudent(item.id); }}
          onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDropStudent(null); }}
          onDrop={(event) => { if (!group) return; event.preventDefault(); event.stopPropagation(); setDropStudent(null); if (!busy) onAddFiles(event.dataTransfer.files, 'full', item.id); }} onClick={() => { setName(''); group ? onStudent(item.id) : onGroup(item.id); }}>
          <strong>{item.name}</strong><span>{group ? `${data.photos.filter((p) => p.studentId === item.id).length} photo${data.photos.filter((p) => p.studentId === item.id).length === 1 ? '' : 's'}` : `${(data.students || []).filter((s) => s.groupId === item.id).length} élèves`}</span><span>{group ? 'Ouvrir l’élève →' : 'Ouvrir le groupe →'}</span>
          {group && <span className="adm-school__drop-hint">{upload?.studentId === item.id ? `${upload.done} / ${upload.total} photos traitées · ${upload.saved} enregistrées` : 'Glissez les photos ici'}</span>}
        </button>)}
      </div>
      {(group ? students : data.groups || []).length === 0 && <p className="adm-hint">{group ? 'Créez le premier élève de ce groupe.' : 'Créez votre premier groupe, puis ajoutez ses élèves.'}</p>}
    </>}
  </section>;
}

function Editor({ slug, onBack, onChanged }) {
  const [data, setData] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [upload, setUpload] = useState(null); // { done, total }
  const [uploadFailures, setUploadFailures] = useState([]);
  const [uploadResult, setUploadResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [proofProgress, setProofProgress] = useState('');
  const [proofStamp, setProofStamp] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [settings, setSettings] = useState(false);
  const [groupId, setGroupId] = useState(null);
  const [studentId, setStudentId] = useState(null);
  const [copied, copy] = useCopy();
  const inputRef = useRef({});
  const coverInputRef = useRef(null);
  const uploadRef = useRef(false);
  const savingRef = useRef(false);
  // Sections thématiques (ex. Cérémonie · Soirée) : la galerie client les affiche en onglets.
  const [sectionName, setSectionName] = useState('');
  const sectionRef = useRef('');
  sectionRef.current = sectionName;
  const [picked, setPicked] = useState(() => new Set());
  const [pane, setPane] = useState('photos'); // photos | selections | downloads | settings
  const [activeSet, setActiveSet] = useState(null);
  const [extraSets, setExtraSets] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const mainInputRef = useRef(null);
  const togglePicked = (photoId) => setPicked((previous) => { const next = new Set(previous); if (next.has(photoId)) next.delete(photoId); else next.add(photoId); return next; });

  const reload = useCallback(async () => {
    try { setData(await api(`/admin/collections/${slug}`)); } catch (err) { setError(err.message); }
  }, [slug]);
  useEffect(() => { reload(); }, [reload]);

  const patch = async (body) => {
    if (uploadRef.current || savingRef.current) return null;
    savingRef.current = true;
    setSaving(true);
    try {
      const { collection } = await api(`/admin/collections/${slug}`, { method: 'PATCH', body: JSON.stringify(body) });
      setData((d) => ({ ...d, collection }));
      onChanged(collection);
      return collection;
    } catch (err) { setError(err.message); return null; }
    finally { savingRef.current = false; setSaving(false); }
  };

  const addFiles = useCallback(async (files, category = 'full', targetStudentId = studentId) => {
    if (uploadRef.current || savingRef.current || !data) return;
    if (data.collection.collectionType === 'school' && !data.students?.some((s) => s.id === targetStudentId)) { setError('Choisissez un élève de cette collection avant d’ajouter des photos.'); return; }
    const images = [...files];
    if (!images.length) return;
    const downloadMode = true; // Preserve supplied final files in every category.
    if (downloadMode) {
      let invalidMessage = null;
      for (const file of images) {
        const issue = downloadFileIssue(file);
        if (issue) { invalidMessage = `${file.name} : ${issue}.`; break; }
      }
      if (invalidMessage) { setError(invalidMessage); return; }
    }
    uploadRef.current = true;
    setError('');
    setUploadFailures([]);
    setUploadResult(null);
    setUpload({ done: 0, saved: 0, failed: 0, total: images.length, category, studentId: targetStudentId });

    // Envoyer les photos en parallèle (par lots) plutôt qu'une à la fois : la
    // majorité du temps est passée à attendre le réseau, alors traiter plusieurs
    // fichiers en même temps utilise beaucoup mieux la connexion et accélère
    // nettement l'envoi de grandes séries de photos.
    const UPLOAD_CONCURRENCY = 3;
    let doneCount = 0;
    let savedCount = 0;
    const failures = [];
    let nextIndex = 0;
    const uploadOne = async (file) => {
      let photoSaved = false;
      try {
        const web = await prepareImage(file, WEB_SIDE, 0.82);
        const thumb = await prepareImage(file, THUMB_SIDE, 0.75);
        const form = new FormData();
        form.append('filename', file.name);
        form.append('category', category);
        if (data.collection.collectionType === 'school') form.append('studentId', targetStudentId);
        else if (sectionRef.current.trim()) form.append('section', sectionRef.current.trim());
        form.append('width', String(web.width));
        form.append('height', String(web.height));
        form.append('web', web.blob, 'web.jpg');
        form.append('thumb', thumb.blob, 'thumb.jpg');
        if (downloadMode) {
          // Le navigateur ne rapporte pas toujours le bon type MIME (file.type)
          // même pour un JPEG/PNG/WebP valide : on renvoie le fichier avec le type
          // déduit de son extension, sinon le serveur le refuse malgré l'aperçu
          // qui, lui, se fie à l'extension.
          const correctedType = resolvedDownloadType(file);
          const original = correctedType && correctedType !== file.type
            ? new File([file], file.name, { type: correctedType })
            : file;
          form.append('original', original, file.name);
        }
        const result = await api(`/admin/collections/${slug}/photos`, { method: 'POST', body: form });
        photoSaved = true;
        savedCount += 1;
        if (data.collection.mode !== 'download') {
          const proof = await prepareImage(file, 1200, 0.78, data.collection.collectionType === 'school' ? true : 'logo');
          const proofForm = new FormData(); proofForm.append('proof', proof.blob, 'proof.jpg');
          await api(`/admin/collections/${slug}/proof/${result.photo.id}`, { method: 'POST', body: proofForm });
        }
      } catch (err) {
        failures.push({ file, category, studentId: targetStudentId, retryable: !photoSaved, message: err.message });
        setUploadFailures([...failures]);
      }
      doneCount += 1;
      setUpload({ done: doneCount, saved: savedCount, failed: failures.length, total: images.length, category, studentId: targetStudentId });
    };
    const worker = async () => {
      while (nextIndex < images.length) {
        const file = images[nextIndex];
        nextIndex += 1;
        await uploadOne(file);
      }
    };
    await Promise.all(Array.from({ length: Math.min(UPLOAD_CONCURRENCY, images.length) }, worker));

    uploadRef.current = false;
    setUpload(null);
    setUploadResult(`${savedCount} / ${images.length} photos enregistrées${failures.length ? ` · ${failures.length} erreurs` : ''}`);
    reload();
  }, [slug, reload, data, studentId]);

  const protectPhotos = async () => {
    if (uploadRef.current || savingRef.current) return;
    savingRef.current = true; setSaving(true); setError('');
    try {
      for (let i = 0; i < data.photos.length; i++) {
        const photo = data.photos[i]; setProofProgress(`${i + 1} / ${data.photos.length}`);
        const response = await fetch(photoUrl(photo.id, 'web'), { credentials: 'include' });
        if (!response.ok) throw new Error('Impossible de lire la photo.');
        const proof = await prepareImage(await response.blob(), 1200, 0.78, school ? true : 'logo');
        const form = new FormData(); form.append('proof', proof.blob, 'proof.jpg');
        await api(`/admin/collections/${slug}/proof/${photo.id}`, { method: 'POST', body: form });
      }
      setProofProgress(`${data.photos.length} photos protégées`);
      setProofStamp(Date.now());
    } catch (err) { setError(err.message); }
    finally { savingRef.current = false; setSaving(false); }
  };

  const verifyProofs = async () => {
    if (uploadRef.current || savingRef.current) return;
    savingRef.current = true; setSaving(true); setError('');
    try {
      const status = await api(`/admin/collections/${slug}/proof-status`);
      setProofProgress(`${status.protected} / ${status.total} photos protégées · ${status.missing} manquante(s)`);
    } catch (err) { setError(err.message); }
    finally { savingRef.current = false; setSaving(false); }
  };

  const uploadCover = async (file) => {
    if (!file || uploadRef.current || savingRef.current) return;
    const issue = downloadFileIssue(file);
    if (issue) { setError(issue); return; }
    savingRef.current = true; setSaving(true); setError('');
    try {
      const image = await prepareImage(file, COVER_SIDE, 0.92);
      if (!image.blob || image.blob.size > 10 * 1024 * 1024) throw new Error('La couverture dépasse 10 Mo. Choisissez un JPEG plus léger.');
      const form = new FormData(); form.append('image', image.blob, 'cover.jpg');
      const { collection } = await api(`/admin/collections/${slug}/cover`, { method: 'POST', body: form });
      setData((d) => ({ ...d, collection: { ...d.collection, cover: collection.cover } }));
      onChanged(collection);
    } catch (err) { setError(err.message); }
    finally { savingRef.current = false; setSaving(false); }
  };

  const createSchoolEntity = async (kind, name) => {
    if (uploadRef.current || savingRef.current) return false;
    savingRef.current = true;
    setSaving(true); setError('');
    try {
      const result = await api(`/admin/collections/${slug}/${kind}`, { method: 'POST', body: JSON.stringify({ name: name.trim(), ...(kind === 'students' ? { groupId } : {}) }) });
      await reload();
      if (kind === 'groups') { setGroupId(result.group.id); setStudentId(null); }
      else setStudentId(result.student.id);
      return true;
    } catch (err) { setError(err.message); return false; }
    finally { savingRef.current = false; setSaving(false); }
  };

  const assignSection = async (section) => {
    if (!picked.size || uploadRef.current || savingRef.current) return;
    savingRef.current = true; setSaving(true); setError('');
    try {
      await api(`/admin/collections/${slug}/sections`, { method: 'POST', body: JSON.stringify({ photoIds: [...picked], section }) });
      setPicked(new Set());
      await reload();
    } catch (err) { setError(err.message); }
    finally { savingRef.current = false; setSaving(false); }
  };
  const removePhoto = async (photo) => {
    if (!window.confirm(`Retirer ${photo.filename || 'cette photo'} de la galerie?`)) return;
    try {
      await api(`/admin/photos/${photo.id}`, { method: 'DELETE' });
      reload();
    } catch (err) { setError(err.message); }
  };

  const removeCollection = async () => {
    const c = data.collection;
    if (!window.confirm(`Supprimer définitivement la galerie de ${c.client} et ses ${data.photos.length} photos?`)) return;
    try {
      await api(`/admin/collections/${slug}`, { method: 'DELETE' });
      onBack(true);
    } catch (err) { setError(err.message); }
  };

  if (!data) return <p className="adm-empty">{error || 'Chargement…'}</p>;

  const c = data.collection;
  const school = c.collectionType === 'school';
  const student = data.students?.find((s) => s.id === studentId);
  const visiblePhotos = school ? data.photos.filter((p) => p.studentId === studentId && studentId) : data.photos;
  const sectionsInUse = [...new Set(data.photos.map((p) => p.section).filter(Boolean))];
  const link = `${window.location.origin}/galerie/${student?.slug || c.slug}`;
  const preview = new URLSearchParams(window.location.search).get('apercu') === 'clair' ? '?apercu=clair' : '';
  const downloadMode = c.mode === 'download';
  const webPhotoCount = visiblePhotos.filter((p) => p.downloadQuality !== 'original').length;
  const selectionEntries = combineSelections(school ? data.selections.filter((s) => s.studentId === studentId && studentId) : data.selections, c.slug === 'metal-7');

  if (!school) {
    const sets = downloadMode
      ? PHOTO_CATEGORIES.map((cat) => ({ id: cat.id, label: cat.label.charAt(0) + cat.label.slice(1).toLowerCase(), count: categoryPhotos(data.photos, cat.id).length }))
      : [{ id: '', label: 'Toutes les photos', count: data.photos.length },
        ...[...new Set([...sectionsInUse, ...extraSets])].map((name) => ({ id: name, label: name, count: data.photos.filter((p) => p.section === name).length }))];
    const currentSet = activeSet ?? (downloadMode ? 'full' : '');
    const setPhotos = downloadMode ? categoryPhotos(data.photos, currentSet) : currentSet ? data.photos.filter((p) => p.section === currentSet) : data.photos;
    const currentLabel = sets.find((x) => x.id === currentSet)?.label || 'Toutes les photos';
    const busy = Boolean(upload) || saving;
    const chooseSet = (id) => { setActiveSet(id); setPane('photos'); setPicked(new Set()); if (!downloadMode) setSectionName(id); };
    const sendFiles = (files) => addFiles(files, downloadMode ? currentSet : 'full');
    const newSet = () => {
      const name = window.prompt('Nom de la nouvelle section (ex. Cérémonie, Soirée)');
      if (!name || !name.trim()) return;
      const clean = name.trim().slice(0, 60);
      setExtraSets((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
      chooseSet(clean);
    };
    const selectionCount = selectionEntries.length;
    return (
      <div className="st-editor">
        <aside className="st-ed-side">
          <button className="st-back" type="button" onClick={() => onBack(false)}><ArrowLeft size={16} /> Collections</button>
          <button className="st-cover" type="button" onClick={() => coverInputRef.current?.click()} disabled={busy} title="Changer la photo de couverture">
            {c.cover ? <img src={photoUrl(c.cover)} alt="" /> : <span><ImageIcon size={28} weight="thin" /> Ajouter une couverture</span>}
            <em>Changer la couverture</em>
          </button>
          <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { uploadCover(e.target.files?.[0]); e.target.value = ''; }} />
          <h1 className="st-ed-title">{c.client}</h1>
          <p className="st-ed-sub">{[c.title, formatDate(c.date)].filter(Boolean).join(' · ') || 'Collection privée'}</p>

          <p className="st-side-label">{downloadMode ? 'Dossiers de livraison' : 'Sections'}</p>
          <nav className="st-sets" aria-label="Sections de la collection">
            {sets.map((x) => (
              <button key={x.id || 'all'} type="button" className={pane === 'photos' && currentSet === x.id ? 'is-active' : ''} onClick={() => chooseSet(x.id)}>
                <FolderSimple size={17} /> <span>{x.label}</span> <small>{x.count}</small>
              </button>
            ))}
            {!downloadMode && <button type="button" className="st-sets__add" onClick={newSet}><FolderSimplePlus size={17} /> <span>Nouvelle section</span></button>}
          </nav>

          <p className="st-side-label">Collection</p>
          <nav className="st-sets">
            {!downloadMode && <button type="button" className={pane === 'selections' ? 'is-active' : ''} onClick={() => setPane('selections')}><Check size={17} /> <span>Sélections reçues</span> {selectionCount > 0 ? <b>{selectionCount}</b> : <small>0</small>}</button>}
            {data.downloads?.length > 0 && <button type="button" className={pane === 'downloads' ? 'is-active' : ''} onClick={() => setPane('downloads')}><DownloadSimple size={17} /> <span>Téléchargements</span> <small>{data.downloads.length}</small></button>}
            <button type="button" className={pane === 'settings' ? 'is-active' : ''} onClick={() => setPane('settings')}><GearSix size={17} /> <span>Réglages</span></button>
          </nav>
        </aside>

        <section className="st-ed-main"
          onDragOver={(e) => { if (pane !== 'photos') return; e.preventDefault(); setDropActive(true); }}
          onDragLeave={(e) => { if (e.currentTarget.contains(e.relatedTarget)) return; setDropActive(false); }}
          onDrop={(e) => { if (pane !== 'photos') return; e.preventDefault(); setDropActive(false); if (!busy) sendFiles(e.dataTransfer.files); }}>
          <header className="st-topbar">
            <button type="button" className={`st-status ${c.status === 'publié' ? 'is-live' : ''}`} disabled={busy}
              onClick={() => patch({ status: c.status === 'publié' ? 'brouillon' : 'publié' })} title={c.status === 'publié' ? 'Cliquer pour dépublier' : 'Cliquer pour publier'}>
              <i /> {c.status === 'publié' ? 'Publiée' : 'Brouillon'}
            </button>
            <span className="st-mode">{downloadMode ? 'Livraison' : 'Sélection'}{c.hasPassword ? <> · <Lock size={12} /> mot de passe</> : ''}</span>
            <div className="st-topbar__actions">
              <a className="st-btn" href={`/galerie/${c.slug}${preview}`} target="_blank" rel="noreferrer"><Eye size={17} /> Aperçu</a>
              <button className="st-btn st-btn--dark" type="button" onClick={() => copy(link, 'lien')}>
                {copied === 'lien' ? <><Check size={17} weight="bold" /> Lien copié</> : <><LinkSimple size={17} /> Partager</>}
              </button>
              <div className="st-menu">
                <button className="st-btn st-btn--icon" type="button" aria-label="Plus d’options" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}><DotsThree size={22} weight="bold" /></button>
                {menuOpen && <div className="st-menu__list" role="menu" onClick={() => setMenuOpen(false)}>
                  {!downloadMode && <button type="button" role="menuitem" disabled={busy} onClick={protectPhotos}><ShieldCheck size={17} /> Appliquer le filigrane à toutes les photos</button>}
                  {!downloadMode && <button type="button" role="menuitem" disabled={busy} onClick={verifyProofs}><ShieldCheck size={17} /> Vérifier le filigrane</button>}
                  <button type="button" role="menuitem" onClick={() => setPane('settings')}><GearSix size={17} /> Réglages</button>
                  <button type="button" role="menuitem" className="is-danger" disabled={busy} onClick={removeCollection}><Trash size={17} /> Supprimer la collection</button>
                </div>}
              </div>
            </div>
          </header>

          {error && <p className="st-alert" role="alert">{error} <button type="button" onClick={() => setError('')} aria-label="Fermer"><X size={14} /></button></p>}
          {proofProgress && <p className="st-note" role="status"><ShieldCheck size={16} /> {proofProgress}</p>}
          {uploadFailures.length > 0 && <div className="st-alert" role="alert">
            <div>{uploadFailures.map((failure, index) => <p key={index}>{failure.file.name} : {failure.message}</p>)}</div>
            {!upload && uploadFailures.some((f) => f.retryable) && <button type="button" className="st-btn" disabled={saving} onClick={() => { const failed = uploadFailures.filter((f) => f.retryable); addFiles(failed.map((f) => f.file), failed[0].category, failed[0].studentId); }}>Réessayer</button>}
          </div>}

          {pane === 'photos' && <>
            <div className="st-toolbar">
              <div><h2>{currentLabel}</h2><p>{setPhotos.length} photo{setPhotos.length === 1 ? '' : 's'}{!downloadMode && ' · filigrane automatique'}</p></div>
              <button className="st-btn st-btn--primary" type="button" disabled={busy} onClick={() => mainInputRef.current?.click()}><Plus size={18} weight="bold" /> Ajouter des photos</button>
              <input ref={mainInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={busy}
                onChange={(e) => { sendFiles(e.target.files); e.target.value = ''; }} />
            </div>

            {setPhotos.length === 0 ? (
              <button type="button" className="st-empty" disabled={busy} onClick={() => mainInputRef.current?.click()}>
                <UploadSimple size={34} weight="light" />
                <strong>Glissez vos photos ici</strong>
                <span>ou cliquez pour les choisir · JPEG, PNG, WebP</span>
              </button>
            ) : (
              <div className="st-grid">
                {setPhotos.map((p) => (
                  <figure key={p.id} className={`${picked.has(p.id) ? 'is-picked' : ''} ${c.cover === p.id ? 'is-cover' : ''}`}>
                    <img src={`${photoUrl(p.id, !downloadMode ? 'proof' : 'thumb')}${!downloadMode ? `&v=${proofStamp}` : ''}`} alt={p.filename || ''} loading="lazy" />
                    {!downloadMode && <button type="button" className="st-tile__pick" onClick={() => togglePicked(p.id)} aria-pressed={picked.has(p.id)} aria-label={`Sélectionner ${p.filename || 'la photo'}`}><Check size={13} weight="bold" /></button>}
                    <div className="st-tile__tools">
                      <button type="button" onClick={() => patch({ cover: p.id })} aria-label="Définir comme couverture" title="Couverture"><Star size={15} weight={c.cover === p.id ? 'fill' : 'regular'} /></button>
                      <button type="button" onClick={() => removePhoto(p)} aria-label={`Retirer ${p.filename || 'la photo'}`} title="Retirer"><Trash size={15} /></button>
                    </div>
                    <figcaption>{p.filename}{p.section && currentSet === '' ? <span>{p.section}</span> : null}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </>}

          {pane === 'selections' && <div className="st-pane">
            {selectionEntries.length > 0 ? <Selection entries={selectionEntries} collection={c} copied={copied} copy={copy} />
              : <div className="st-empty st-empty--static"><Check size={30} weight="light" /><strong>Aucune sélection reçue</strong><span>Quand votre client enverra son choix, il apparaîtra ici avec ses commentaires.</span></div>}
          </div>}

          {pane === 'downloads' && <div className="st-pane"><h2 className="st-pane__title">Téléchargements</h2><div style={{ overflowX: 'auto' }}><table className="st-table"><thead><tr><th>Date</th><th>Courriel</th><th>Dossier</th><th>Photos</th></tr></thead><tbody>{data.downloads.map((d) => <tr key={d.id}><td>{d.created_at} UTC</td><td>{d.email}</td><td>{PHOTO_CATEGORIES.find((x) => x.id === d.category)?.label || d.category}</td><td>{JSON.parse(d.photo_ids).length}</td></tr>)}</tbody></table></div></div>}

          {pane === 'settings' && <div className="st-pane">
            <Settings collection={c} onSave={patch} onDelete={removeCollection} disabled={busy} webPhotoCount={webPhotoCount} />
          </div>}

          {pane === 'photos' && picked.size > 0 && !downloadMode && (
                <div className="st-pickbar">
                  <span>{picked.size} sélectionnée{picked.size > 1 ? 's' : ''}</span>
                  <label className="st-move"><ArrowsLeftRight size={16} />
                    <select value="" disabled={busy} onChange={(e) => { if (e.target.value === '__none') assignSection(''); else if (e.target.value) assignSection(e.target.value); }}>
                      <option value="">Déplacer vers…</option>
                      {sets.filter((x) => x.id).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                      <option value="__none">Aucune section</option>
                    </select>
                  </label>
                  <button type="button" className="st-btn" onClick={() => setPicked(new Set())}>Annuler</button>
                </div>
          )}
          {dropActive && <div className="st-dropzone" aria-hidden="true"><UploadSimple size={40} weight="light" /><strong>Déposez pour ajouter à « {currentLabel} »</strong></div>}

          {upload && <div className="st-upload" role="status">
            <div className="st-upload__head"><strong>Envoi des photos</strong><span>{upload.done} / {upload.total}</span></div>
            <div className="st-upload__bar"><i style={{ width: `${(upload.done / upload.total) * 100}%` }} /></div>
            {upload.failed > 0 && <small>{upload.failed} erreur{upload.failed > 1 ? 's' : ''}</small>}
          </div>}
          {!upload && uploadResult && <div className="st-upload is-done" role="status"><div className="st-upload__head"><strong><Check size={15} weight="bold" /> {uploadResult}</strong><button type="button" onClick={() => setUploadResult(null)} aria-label="Fermer"><X size={14} /></button></div></div>}
        </section>
      </div>
    );
  }


  return (
    <div className="adm-editor">
      <div className="adm-editor__navigation">
        <button className="adm-back" type="button" onClick={() => onBack(false)}><CaretLeft size={18} /> Collections</button>
        <div className="adm-editor__actions">
          {(!school || student) && <a className="adm-ghost" href={`/galerie/${student?.slug || c.slug}${preview}`} target="_blank" rel="noreferrer">Voir la galerie <ArrowUpRight size={17} /></a>}
          <button className="adm-ghost" type="button" aria-expanded={settings} aria-controls="collection-settings" onClick={() => setSettings((s) => !s)}>Réglages</button>
          <button className="adm-primary" type="button" disabled={Boolean(upload) || saving}
            onClick={() => patch({ status: c.status === 'publié' ? 'brouillon' : 'publié' })}>
            {c.status === 'publié' ? 'Dépublier' : 'Publier la galerie'}
          </button>
        </div>
      </div>
      <header className="adm-editor__bar">
        <div className="adm-editor__title">
          <p className="adm-eyebrow">Collection privée</p>
          <h1>{c.client}</h1>
          <span>{[c.title, formatDate(c.date)].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="adm-editor__badges"><span className="adm-mode-badge">{c.collectionType === 'school' ? 'École · ' : ''}{modeLabel(c.mode)}</span><span className={`adm-tag ${c.status === 'publié' ? 'is-live' : ''}`}>{c.status}</span></div>
      </header>

      {error && <p className="adm-error" role="alert">{error}</p>}

      <div className="adm-editor__body">
        {/* Lien à envoyer au client */}
        {(!school || student) && <div className="adm-link">
          <div>
            <span className="adm-link__label">{school ? 'Lien privé de cet élève' : 'Lien à envoyer au client'}</span>
            <code>{link}</code>
          </div>
          <button className="adm-ghost" type="button" onClick={() => copy(link, 'lien')}>
            {copied === 'lien' ? <><Check size={16} weight="bold" /> Copié</> : <><Copy size={16} /> Copier</>}
          </button>
          <span className="adm-link__lock">
            {c.hasPassword ? <><Lock size={14} /> protégée par mot de passe</> : school ? 'À transmettre uniquement à la famille de cet élève' : 'sans mot de passe'}
          </span>
        </div>}

        <div className="adm-link">
          {c.cover && <img src={photoUrl(c.cover)} alt="Photo de couverture" style={{ width: 96, height: 72, objectFit: 'cover' }} />}
          <div><span className="adm-link__label">Photo de couverture de la collection</span><p className="adm-hint">Choisissez une image sur votre ordinateur.</p></div>
          <button className="adm-ghost" type="button" disabled={Boolean(upload) || saving} onClick={() => coverInputRef.current?.click()}><UploadSimple size={17} /> {saving ? 'Enregistrement…' : 'Choisir la couverture'}</button>
          <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { uploadCover(e.target.files?.[0]); e.target.value = ''; }} />
        </div>

        {!downloadMode && <div className="adm-link"><div><span className="adm-link__label">Filigrane des photos de sélection</span><p className="adm-hint">{school ? 'Barre rouge et texte incorporés.' : 'Logo Behn J. incorporé au centre.'} Les originaux restent conservés.</p><p role="status">{proofProgress}</p></div><button className="adm-ghost" type="button" disabled={Boolean(upload) || saving} onClick={protectPhotos}>Protéger toutes les photos</button><button className="adm-ghost" type="button" disabled={Boolean(upload) || saving} onClick={verifyProofs}>Vérifier la protection</button></div>}
        {school && <SchoolNavigator data={data} groupId={groupId} studentId={studentId} onGroup={setGroupId} onStudent={setStudentId} onCreate={createSchoolEntity} onAddFiles={addFiles} upload={upload} busy={Boolean(upload) || saving} />}
        {school && !student && data.photos.some((p) => !p.studentId) && <p className="adm-hint">Des photos anciennes sont conservées dans cette collection sans élève associé.</p>}

        {settings && <Settings collection={c} onSave={patch} onDelete={removeCollection} disabled={Boolean(upload) || saving} webPhotoCount={webPhotoCount} />}

        {downloadMode && !settings && <WebCopiesNotice count={webPhotoCount} />}

        {selectionEntries.length > 0 && <Selection entries={selectionEntries} collection={c} copied={copied} copy={copy} />}

        {data.downloads?.length > 0 && <section className="adm-category"><h2>Demandes de téléchargement</h2><p className="adm-hint">Ces demandes ne confirment pas l’enregistrement final sur l’appareil. Les courriels ne constituent pas une inscription promotionnelle.</p><div style={{overflowX:'auto'}}><table><thead><tr><th>Date</th><th>Courriel</th><th>Catégorie</th><th>Photos</th><th>Notification</th></tr></thead><tbody>{data.downloads.map(d=><tr key={d.id}><td>{d.created_at} UTC</td><td>{d.email}</td><td>{PHOTO_CATEGORIES.find(c=>c.id===d.category)?.label || d.category}</td><td>{JSON.parse(d.photo_ids).length}</td><td>{d.notification_status === 'accepted' ? 'Acceptée par le service de courriel' : 'Non envoyée'}</td></tr>)}</tbody></table></div></section>}
        {uploadResult && <p role="status">{uploadResult}</p>}
        {uploadFailures.length > 0 && <div className="adm-error" role="alert">
          {uploadFailures.map((failure, index) => <p key={index}>{failure.file.name} : {failure.message}{!failure.retryable && ' — Photo enregistrée. Utilisez Protéger toutes les photos pour réessayer la protection.'}</p>)}
          {!upload && uploadFailures.some((f) => f.retryable) && <button type="button" className="adm-ghost" disabled={saving} onClick={() => { const failed = uploadFailures.filter((f) => f.retryable); addFiles(failed.map((f) => f.file), failed[0].category, failed[0].studentId); }}>Réessayer les photos non enregistrées</button>}
        </div>}
        {!school && <div className="adm-link adm-sections">
          <div>
            <span className="adm-link__label">Sections de la galerie</span>
            <p className="adm-hint">Ex. Cérémonie, Soirée, Équipe. Les nouvelles photos vont dans la section écrite ici (vide = aucune). Pour classer des photos déjà en ligne, cochez-les plus bas.</p>
            {sectionsInUse.length > 0 && <p className="adm-hint">En ligne : {sectionsInUse.map((name) => `${name} (${data.photos.filter((p) => p.section === name).length})`).join(' · ')}</p>}
          </div>
          <label className="adm-sections__field"><span className="adm-sr">Nom de la section</span>
            <input type="text" list="adm-sections-list" maxLength={60} placeholder="Nom de la section" value={sectionName} onChange={(e) => setSectionName(e.target.value)} />
            <datalist id="adm-sections-list">{sectionsInUse.map((name) => <option key={name} value={name} />)}</datalist>
          </label>
          {picked.size > 0 && <div className="adm-sections__actions">
            <button className="adm-primary" type="button" disabled={Boolean(upload) || saving || !sectionName.trim()} onClick={() => assignSection(sectionName.trim())}>
              Classer {picked.size} photo{picked.size > 1 ? 's' : ''}{sectionName.trim() ? ` dans « ${sectionName.trim()} »` : ''}</button>
            <button className="adm-ghost" type="button" disabled={Boolean(upload) || saving} onClick={() => assignSection('')}>Retirer la section</button>
            <button className="adm-ghost" type="button" disabled={saving} onClick={() => setPicked(new Set())}>Annuler</button>
          </div>}
        </div>}
        {(!school || student) && <><div className="adm-section-heading"><div><p className="adm-eyebrow">Les images de la collection</p><h2>La photothèque <small>{String(visiblePhotos.length).padStart(2, '0')}</small></h2></div>{!school && <p><Star size={14} /> L’étoile définit la photo de couverture.</p>}</div>

        {(downloadMode ? PHOTO_CATEGORIES : [{ id: 'full', label: 'PHOTOS À SÉLECTIONNER', description: 'Photos proposées au client pour faire son choix' }]).map((category) => <section key={category.id} className="adm-category" aria-label={category.label}>
          <div className="adm-section-heading"><div><h2>{category.label} <small>{(downloadMode ? categoryPhotos(visiblePhotos, category.id) : visiblePhotos).length}</small></h2><p>{category.description}</p></div></div>
        <div className={`adm-drop ${dragging === category.id ? 'is-dragging' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(category.id); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files, category.id); }}>
          <div className="adm-drop__icon"><UploadSimple size={26} weight="light" /></div>
          <div className="adm-drop__copy"><p><strong>{downloadMode ? 'Ajoutez les images de cette histoire.' : 'Ajoutez les photos à sélectionner.'}</strong></p>
          <p className="adm-hint">Fichiers finaux conservés sans réduction. JPEG, PNG ou WebP · 75 Mo maximum par photo.</p></div>
          <button className="adm-ghost" type="button" onClick={() => inputRef.current[category.id]?.click()} disabled={Boolean(upload) || saving}>
            <Plus size={17} /> Ajouter des photos
          </button>
          <input ref={(node) => { inputRef.current[category.id] = node; }} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={Boolean(upload) || saving}
            onChange={(e) => { addFiles(e.target.files, category.id); e.target.value = ''; }} />
          {upload?.category === category.id && (
            <div className="adm-progress">
              <div className="adm-progress__bar"><i style={{ width: `${(upload.done / upload.total) * 100}%` }} /></div>
              <span>{upload.done} / {upload.total} photos traitées · {upload.saved} enregistrées · {upload.failed} erreurs</span>
            </div>
          )}
        </div>

        {(downloadMode ? categoryPhotos(visiblePhotos, category.id) : visiblePhotos).length > 0 && (
          <div className="adm-photos">
            {(downloadMode ? categoryPhotos(visiblePhotos, category.id) : visiblePhotos).map((p, index) => (
              <figure key={p.id} className={c.cover === p.id ? 'is-cover' : ''}>
                <img src={`${photoUrl(p.id, !downloadMode ? 'proof' : 'thumb')}${!downloadMode ? `&v=${proofStamp}` : ''}`} alt={p.filename || `Photo ${index + 1}`} loading="lazy" />
                <figcaption><span>{String(index + 1).padStart(2, '0')}</span><span>{c.cover === p.id ? 'Couverture' : p.filename}</span>{p.section && <span className="adm-photos__section">{p.section}</span>}</figcaption>
                {!school && <button type="button" className={`adm-photos__pick${picked.has(p.id) ? ' is-picked' : ''}`} onClick={() => togglePicked(p.id)}
                  aria-label={`${picked.has(p.id) ? 'Décocher' : 'Cocher'} ${p.filename || 'cette photo'} pour la classer`} aria-pressed={picked.has(p.id)}><Check size={14} weight="bold" /></button>}
                <button type="button" className="adm-photos__del" onClick={() => removePhoto(p)}
                  aria-label={`Retirer ${p.filename || 'la photo'}`}><X size={14} weight="bold" /></button>
                {!school && <button type="button" className="adm-photos__cover" onClick={() => patch({ cover: p.id })}
                  aria-label={`Choisir ${p.filename || 'cette photo'} comme couverture`} aria-pressed={c.cover === p.id} title="Photo de couverture">
                  <Star size={14} weight={c.cover === p.id ? 'fill' : 'regular'} />
                </button>}
              </figure>
            ))}
          </div>
        )}
        </section>)}</>}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- réglages --- */

function Settings({ collection, onSave, onDelete, disabled = false, webPhotoCount = 0 }) {
  const [form, setForm] = useState({
    client: collection.client,
    title: collection.title || '',
    eventDate: collection.date || '',
    slug: collection.slug,
    mode: collection.mode || 'selection',
    collectionType: collection.collectionType || 'standard',
    maxPicks: collection.maxPicks || '',
    extraPrice: collection.extraPrice ?? 25,
    password: '',
  });
  const [saved, setSaved] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (disabled) return;
    const body = {
      client: form.client, title: form.title, eventDate: form.eventDate,
      slug: form.slug, collectionType: form.collectionType, mode: form.mode, maxPicks: form.maxPicks, extraPrice: form.extraPrice,
    };
    if (form.password.trim()) body.password = form.password.trim();
    if (await onSave(body)) {
      setSaved(true);
      setForm((f) => ({ ...f, password: '' }));
      setTimeout(() => setSaved(false), 2000);
    }
  };

  return (
    <form id="collection-settings" className="adm-settings" onSubmit={submit}>
      <header className="adm-settings__heading"><p className="adm-eyebrow">Les détails de la collection</p><h2>Réglages</h2></header>
      <GalleryMode collectionType={form.collectionType} onTypeChange={set('collectionType')} value={form.mode} onChange={set('mode')} disabled={disabled} />
      {form.mode !== (collection.mode || 'selection') && <p className="adm-hint" role="status">Enregistrez ce choix avant d’ajouter les photos. Il s’appliquera dès l’enregistrement à l’expérience du client.{form.mode === 'selection' && ' Les nouvelles photos recevront le filigrane; pour les photos déjà en ligne, utilisez « Protéger toutes les photos ».'}</p>}
      {form.mode === 'download' && <WebCopiesNotice count={webPhotoCount} />}
      <div className="adm-settings__row">
        <label>Nom du client<input value={form.client} onChange={set('client')} required /></label>
        <SessionTitle value={form.title} onChange={set('title')} disabled={disabled} />
      </div>
      <div className="adm-settings__row">
        <label>Date<input type="date" value={form.eventDate} onChange={set('eventDate')} /></label>
        <label>Adresse de la galerie<input value={form.slug} onChange={set('slug')} /></label>
      </div>
      {form.mode === 'selection' && <div className="adm-settings__row">
        <label>Photos incluses<input type="number" min="1" value={form.maxPicks} onChange={set('maxPicks')} /></label>
        <label>Photo supplémentaire ($ CAD)<input type="number" min="0" value={form.extraPrice} onChange={set('extraPrice')} /></label>
      </div>}
      <div className="adm-settings__row">
        <label>Nouveau mot de passe
          <input value={form.password} onChange={set('password')}
            placeholder={collection.hasPassword ? 'Laisser vide pour ne pas changer' : 'Aucun mot de passe'} />
        </label>
      </div>
      <div className="adm-settings__foot">
        <button className="adm-primary" type="submit" disabled={disabled}>{saved ? 'Enregistré' : 'Enregistrer'}</button>
        {collection.hasPassword && (
          <button className="adm-ghost" type="button" disabled={disabled} onClick={() => onSave({ password: '' })}>Retirer le mot de passe</button>
        )}
        <button className="adm-danger" type="button" disabled={disabled} onClick={onDelete}><Trash size={16} /> Supprimer la galerie</button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------- sélection --- */

// Une sélection reçue sans courriel est un piège : le choix du client dort dans
// le panneau sans que personne ne le sache. On affiche donc toujours l'état.
function MailState({ status }) {
  if (!status) {
    return (
      <p className="adm-selection__mail">
        <EnvelopeSimple size={15} /> État du courriel inconnu (sélection reçue avant cette vérification).
      </p>
    );
  }
  if (status === 'envoyé') {
    return (
      <p className="adm-selection__mail adm-selection__mail--ok">
        <Check size={15} weight="bold" /> Avis envoyé par courriel.
      </p>
    );
  }
  return (
    <p className="adm-selection__mail adm-selection__mail--warn">
      <Warning size={15} weight="bold" /> <strong>Le courriel n’est pas parti.</strong> {status}
    </p>
  );
}

// Une galerie a un seul client : ses envois se corrigent l'un l'autre, seul le
// plus récent compte. Une galerie à plusieurs personnes (Metal 7) est
// différente : chaque personne nommée garde son propre choix, et un nouvel
// envoi ne remplace que le sien, jamais celui de quelqu'un d'autre. Les envois
// reçus avant l'obligation du nom restent inclus, non identifiés.
function extractEmployeeName(note) {
  const m = /Nom et pr[ée]nom\s*:\s*([^\n]+)/i.exec(note || '');
  return m ? m[1].trim() : null;
}

function combineSelections(selections, multiPerson) {
  // Une seule cliente ou un seul client : ses envois se corrigent l'un
  // l'autre, seul le plus récent compte, exactement comme avant. Seule une
  // galerie à plusieurs personnes nommées (Metal 7) fusionne tous les envois.
  if (!multiPerson) {
    return selections.slice(0, 1).map((s) => ({ ...s, name: extractEmployeeName(s.note) }));
  }
  const seen = new Set();
  const entries = [];
  for (const s of selections) { // déjà du plus récent au plus ancien
    const name = extractEmployeeName(s.note);
    if (name) {
      const key = name.toLowerCase();
      if (seen.has(key)) continue; // envoi plus ancien du même nom : ignoré
      seen.add(key);
    }
    entries.push({ ...s, name });
  }
  return entries;
}

function Selection({ entries, collection, copied, copy }) {
  const client = collection.client;
  const byPhoto = new Map();
  for (const entry of entries) {
    for (const p of entry.photos) {
      if (!byPhoto.has(p.id)) byPhoto.set(p.id, { ...p, names: [] });
      if (entry.name) byPhoto.get(p.id).names.push(entry.name);
    }
  }
  const photos = [...byPhoto.values()];
  const names = photos.map((p) => p.filename).join('\n');
  const lightroomNames = [...new Set(photos.map((p) => (p.filename || '').trim().replace(/\.jpe?g$/i, '')).filter(Boolean))].join(', ');
  const included = collection.maxPicks || 0;
  const price = collection.extraPrice ?? 25;
  const extras = included ? Math.max(0, photos.length - included) : 0;
  const contributors = entries.filter((e) => e.name).length;
  const anonymous = entries.length - contributors;
  const failedMail = entries.filter((e) => e.emailStatus && e.emailStatus !== 'envoyé').length;

  const download = () => {
    const blob = new Blob([names], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `selection-${slugify(client)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="adm-selection">
      <header>
        <div className="adm-selection__title">
          <p className="adm-eyebrow"><Check size={14} /> Sélection reçue</p>
          <h2>Le choix du client <small>{photos.length} photos</small></h2>
          {entries.length > 1 && (
            <p className="adm-selection__count">
              {contributors > 0 && `${contributors} personne${contributors > 1 ? 's' : ''} identifiée${contributors > 1 ? 's' : ''}`}
              {contributors > 0 && anonymous > 0 ? ' + ' : ''}
              {anonymous > 0 && `${anonymous} envoi${anonymous > 1 ? 's' : ''} sans nom (avant l'identification obligatoire)`}
            </p>
          )}
        </div>
        <div>
          <button className="adm-ghost" type="button" onClick={() => copy(lightroomNames, 'sel')}>
            {copied === 'sel' ? <><Check size={16} weight="bold" /> Copié</> : <><Copy size={16} /> Copier pour Lightroom</>}
          </button>
          <button className="adm-ghost" type="button" onClick={download}><DownloadSimple size={16} /> Télécharger</button>
        </div>
      </header>
      <p className="adm-selection__count">
        Lightroom Classic : Bibliothèque → Texte → Nom de fichier → Contient. Collez ensuite la liste dans le champ de recherche.
      </p>
      {entries.length === 1 ? (
        <>
          <MailState status={entries[0].emailStatus} />
          {entries[0].note && <p className="adm-selection__note">« {entries[0].note} »</p>}
        </>
      ) : failedMail > 0 && (
        <p className="adm-selection__mail adm-selection__mail--warn">
          <Warning size={15} weight="bold" /> <strong>{failedMail} avis courriel n'est (ou ne sont) pas parti(s).</strong> Vérifiez les envois un par un si besoin.
        </p>
      )}
      {extras > 0 && (
        <p className="adm-selection__extra">
          {extras} photo{extras > 1 ? 's' : ''} au-delà du forfait de {included} —
          {' '}{extras} × {price} $ = <strong>{extras * price} $ CAD à facturer</strong>
        </p>
      )}
      <ul className="adm-selection__list">
        {photos.map((p) => (
          <li key={p.id}>
            <img src={photoUrl(p.id)} alt="" loading="lazy" />
            <span>{p.filename}{p.names.length ? ` — ${p.names.join(', ')}` : ''}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* --------------------------------------------------------------- coquille --- */

export function AdminPage() {
  useSession('admin');
  const [session, setSession] = useState('inconnue'); // inconnue | absente | ouverte
  const [collections, setCollections] = useState([]);
  const [view, setView] = useState({ name: 'list' });
  const [query, setQuery] = useState('');

  const refresh = useCallback(async () => {
    const { collections: list } = await api('/admin/collections');
    setCollections(list);
  }, []);

  const enter = useCallback(async () => {
    try {
      await refresh();
      setSession('ouverte');
    } catch { setSession('absente'); }
  }, [refresh]);

  useEffect(() => { enter(); }, [enter]);

  if (session === 'inconnue') return <div className="admin-cinema adm-loading"><span className="adm-wordmark">BEHN J. PRODUCTIONS</span><p role="status">Ouverture du studio…</p></div>;
  if (session === 'absente') return <Login onIn={enter} />;

  const create = async (form) => {
    const { collection } = await api('/admin/collections', { method: 'POST', body: JSON.stringify(form) });
    setCollections((prev) => [collection, ...prev]);
    setView({ name: 'editor', slug: collection.slug });
  };

  const remove = async (c) => {
    if (!window.confirm(`Supprimer définitivement la galerie de ${c.client} et ses ${c.photoCount} photos?\n\nCette action est irréversible.`)) return;
    try {
      await api(`/admin/collections/${c.slug}`, { method: 'DELETE' });
      setCollections((prev) => prev.filter((x) => x.id !== c.id));
    } catch (err) {
      window.alert(`Impossible de supprimer : ${err.message}`);
    }
  };

  const logout = async () => {
    await api('/admin/session', { method: 'DELETE' }).catch(() => {});
    clearSession('admin');
    setSession('absente');
  };

  return (
    <div className="adm admin-cinema studio">
      <header className="st-header">
        <a className="st-logo" href="/"><img src="/assets/behn-j-logo-transparent.png" alt="Behn J. Productions" /></a>
        <nav aria-label="Sections">
          <button type="button" className="is-active" onClick={() => { setView({ name: 'list' }); refresh(); }}>Collections</button>
        </nav>
        <div className="st-header__end">
          <a href="/">Voir le site</a>
          <button type="button" onClick={logout}><SignOut size={16} /> Déconnexion</button>
        </div>
      </header>

      <main className={`st-main${view.name === 'editor' ? ' is-editor' : ''}`}>
        {view.name === 'list' && (
          <CollectionList collections={collections} query={query} setQuery={setQuery}
            onNew={() => setView({ name: 'new' })} onOpen={(slug) => setView({ name: 'editor', slug })}
            onDelete={remove} />
        )}
        {view.name === 'new' && <NewCollection onCancel={() => setView({ name: 'list' })} onCreate={create} />}
        {view.name === 'editor' && (
          <Editor slug={view.slug}
            onBack={() => { setView({ name: 'list' }); refresh(); }}
            onChanged={(collection) => {
              setCollections((prev) => prev.map((c) => (c.id === collection.id ? { ...c, ...collection } : c)));
              if (collection.slug !== view.slug) setView({ name: 'editor', slug: collection.slug });
            }} />
        )}
      </main>
    </div>
  );
}

export default AdminPage;

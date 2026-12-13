import assert from 'node:assert/strict';
import test from 'node:test';
import { createGalleryFixture } from './helpers/galerie-fixture.mjs';

async function standard(t, mode) {
  const f = createGalleryFixture(); f.env.PROOF_REQUIRED = 'true'; t.after(f.close);
  const login = await f.request('/admin/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: f.env.ADMIN_PASSWORD }) }).then(r => r.json());
  const admin = (path, method = 'GET', body) => f.request(`/admin${path}`, { method, headers: { 'x-bjp-token': login.token, ...(body instanceof FormData ? {} : { 'content-type': 'application/json' }) }, ...(body === undefined ? {} : { body: body instanceof FormData ? body : JSON.stringify(body) }) });
  const { collection } = await admin('/collections', 'POST', { client: 'Famille Test', mode }).then(r => r.json());
  const files = new Map();
  f.env.BUCKET = {
    put: async (key, stream, options) => files.set(key, { bytes: await new Response(stream).arrayBuffer(), type: options.httpMetadata.contentType }),
    get: async key => { const file = files.get(key); return file ? { body: file.bytes, httpEtag: 'x', writeHttpMetadata(h) { h.set('content-type', file.type); } } : null; },
    delete: async keys => (Array.isArray(keys) ? keys : [keys]).forEach(key => files.delete(key)),
  };
  const body = new FormData(); body.append('web', new File(['clean-web'], 'web.jpg', { type: 'image/jpeg' })); body.append('original', new File(['original'], 'a.jpg', { type: 'image/jpeg' })); body.append('filename', 'a.jpg');
  const { photo } = await admin(`/collections/${collection.slug}/photos`, 'POST', body).then(r => r.json());
  await admin(`/collections/${collection.slug}`, 'PATCH', { status: 'publié' });
  return { f, admin, collection, photo };
}

test('standard selection galleries show the watermarked proof, and keep working for older photos without one', async t => {
  const { f, admin, collection, photo } = await standard(t, 'selection');
  assert.equal(await (await f.request(`/photo/${photo.id}?s=web`)).text(), 'clean-web');
  const proof = new FormData(); proof.append('proof', new File(['watermarked'], 'proof.jpg', { type: 'image/jpeg' }));
  assert.equal((await admin(`/collections/${collection.slug}/proof/${photo.id}`, 'POST', proof)).status, 200);
  for (const size of ['web', 'thumb']) assert.equal(await (await f.request(`/photo/${photo.id}?s=${size}`)).text(), 'watermarked');
});

test('download galleries never receive the watermark', async t => {
  const { f, admin, collection, photo } = await standard(t, 'download');
  const proof = new FormData(); proof.append('proof', new File(['watermarked'], 'proof.jpg', { type: 'image/jpeg' }));
  await admin(`/collections/${collection.slug}/proof/${photo.id}`, 'POST', proof);
  assert.equal(await (await f.request(`/photo/${photo.id}?s=web`)).text(), 'clean-web');
});

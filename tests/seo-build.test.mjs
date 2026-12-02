import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {resolveRoutePath} from '../src/route-path.js';
const read = file => readFileSync(new URL('../dist/client/' + file, import.meta.url), 'utf8');
const routes = ['/', '/services', '/systemes-ia', '/realisations', '/sites-web', '/contact', '/a-propos'];
test('all public pages include meaningful HTML and route-specific metadata before JavaScript', () => {
  const titles = new Set();
  for (const path of routes) {
    const html = read(path === '/' ? 'index.html' : path.slice(1) + '.html');
    assert.match(html, /<div id="root">[\s\S]*<h1[\s >]/);
    assert.match(html, new RegExp('rel="canonical" href="https://behnjproductions.ca' + path + '"'));
    assert.doesNotMatch(html, /name="robots" content="noindex/);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    assert.match(html, /name="project-contact"/);
  }
  assert.equal(titles.size, routes.length);
});
test('sitemap covers exactly the public routes, without private galleries or admin', () => {
  const locations = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locations.sort(), [...routes, '/bureau/', '/editeur/'].map(r => 'https://behnjproductions.ca' + r).sort());
});
test('confirmed appointment availability appears without invented opening times', () => {
  const html = read('contact.html');
  assert.match(html, /Du lundi au samedi, uniquement sur rendez-vous/);
  assert.match(html, /Dimanche : fermé/);
  assert.doesNotMatch(html, /openingHours/);
});
test('404 and hosting configurations do not turn unknown paths into homepage successes', () => {
  assert.match(read('404.html'), /Page introuvable/);
  assert.match(read('404.html'), /name="robots" content="noindex, nofollow"/);
  const redirects = read('_redirects');
  assert.match(redirects, /\/\* \/404.html 404/);
  assert.doesNotMatch(redirects, /\/\*\s+\/index.html\s+200/);
});

test('existing product landing pages and private thanks pages survive the build', () => {
  for (const [name, thanks] of [['bureau', 'merci-69d787a25579'], ['editeur', 'merci-d793d88b43f5']]) {
    assert.match(read(name + '/index.html'), /<h1[ >]/);
    assert.ok(read(name + '/index.html').includes('rel="canonical" href="https://behnjproductions.ca/' + name + '/"'));
    assert.match(read(name + '/' + thanks + '/index.html'), /name="robots" content="noindex,nofollow"/);
  }
});

test('generated HTML aliases resolve to their public pages without admitting unknown routes', () => {
  const known = {'/services': {}, '/boutique': {}, '/admin': {noindex: true}};
  assert.equal(resolveRoutePath('/services.html', known), '/services');
  assert.equal(resolveRoutePath('/boutique/', known), '/boutique');
  assert.equal(resolveRoutePath('/index.html', known), '/');
  assert.equal(resolveRoutePath('/unknown.html', known), '/unknown.html');
  assert.equal(resolveRoutePath('/admin.html', known), '/admin.html');
});

test('official Bing verification meta is included in the built homepage', () => {
  assert.match(read('index.html'), /name="msvalidate.01" content="4501B25504863864B26EAF72BC336D2D"/);
});

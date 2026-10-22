const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');

test('service worker assets resolve under a sub-path and fetch stays in scope', async () => {
  const handlers = {}, scope = 'https://offline.invalid/apps/rep/';
  let cachedAssets, fetched, claimed = false;
  const context = vm.createContext({
    self: { registration: { scope }, addEventListener(name, fn) { handlers[name] = fn; },
      skipWaiting() {}, clients: { claim() { claimed = true; } } },
    caches: { open: async () => ({ addAll: async assets => { cachedAssets = assets; }, match: async () => undefined }) },
    fetch: async request => { fetched = request.url; return { status: 200 }; }
  });
  vm.runInContext(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), context);
  let pending;
  handlers.install({ waitUntil(p) { pending = p; } }); await pending;
  for (const ref of cachedAssets) {
    assert.ok(ref.startsWith('./'));
    assert.ok(new URL(ref, scope).href.startsWith(scope));
    if (ref !== './demo.html') assert.ok(fs.existsSync(path.join(root, ref)));
  }
  handlers.activate({ waitUntil(p) { pending = p; } }); await pending;
  assert.ok(claimed);
  handlers.fetch({ request: { method: 'GET', url: scope + 'index.html' }, respondWith(p) { pending = p; } });
  await pending; assert.equal(fetched, scope + 'index.html');
  handlers.fetch({ request: { method: 'GET', url: 'https://offline.invalid/other/' }, respondWith() { assert.fail('outside app scope'); } });
});

test('phone page allows scaling and has local assets and wellness disclaimer', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /width=device-width,initial-scale=1/);
  assert.doesNotMatch(html, /user-scalable=no|getUserMedia/);
  assert.match(html, /not medical advice/);
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(!ref.startsWith('/'));
    assert.ok(fs.existsSync(path.join(root, ref)));
  }
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(css, /width: 100%/);
  assert.match(css, /max-width: 420px/);
});

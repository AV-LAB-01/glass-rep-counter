// Dependency-free static build. Keep existing files; overwrite only owned assets.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });
for (const file of ['index.html', 'app.js', 'styles.css', 'manifest.json', 'sw.js', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(path.join(__dirname, file), path.join(out, file));
}
// The manual counter is also the sensor-free demo; keep both entrypoints identical.
fs.copyFileSync(path.join(__dirname, 'index.html'), path.join(out, 'demo.html'));
for (const file of ['index.html', 'demo.html']) {
  const html = fs.readFileSync(path.join(out, file), 'utf8');
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
    const ref = match[1];
    if ((/^[a-z]+:/i.test(ref) || ref.startsWith('#') || ref.startsWith('//'))) continue;
    assert(!ref.startsWith('/'), 'Asset must be relative: ' + ref);
    assert(fs.existsSync(path.join(out, ref.split(/[?#]/)[0])), 'Missing asset: ' + ref);
  }
}
const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
for (const ref of [manifest.start_url, manifest.scope, ...manifest.icons.map(icon => icon.src)]) {
  assert(!ref.startsWith('/') && !/^[a-z]+:/i.test(ref), 'Manifest path must be relative');
  assert(fs.existsSync(path.join(out, ref)), 'Missing manifest target: ' + ref);
}
const sw = fs.readFileSync(path.join(out, 'sw.js'), 'utf8');
for (const [, ref] of sw.matchAll(/['"](\.\/[^'"]*)['"]/g)) {
  assert(fs.existsSync(path.join(out, ref)), 'Missing service worker asset: ' + ref);
}
console.log('Built dist/index.html and dist/demo.html; local assets verified.');

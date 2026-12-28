// Builds dist/biathlon-manager.html: one self-contained page (code + athletes). The basketball game it grew from still
// sits in src/ui, src/league, src/ai as the source for the parts to be converted; it is no longer part of the build.
import { readFileSync, writeFileSync } from 'fs';
import { copyFileSync, mkdirSync } from 'fs';
mkdirSync('dist/pwa', { recursive: true });
const r = await Bun.build({ entrypoints: ['src/biathlon/app.tsx'], minify: !process.env.DEV, target: 'browser', define: { __ICON__: JSON.stringify('data:image/svg+xml;base64,' + Buffer.from(readFileSync('assets/icon.svg')).toString('base64')), 'process.env.NODE_ENV': (process.env.DEV ? '"development"' : '"production"'), __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC') } });
if (!r.success) { console.error(r.logs); process.exit(1); }
const js = await r.outputs[0].text();
const css = readFileSync('src/biathlon/style.css', 'utf8');
const hist = readFileSync('data/athletes-2027.csv', 'utf8').replace(/</g, '');
const html = `<title>Biathlon Manager</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>${css}</style>
<div id="app"></div>
<script type="text/csv" id="athletes">${hist}</script>
<script type="text/csv" id="legends">${readFileSync('data/legends.csv', 'utf8').replace(/</g, '')}</script>
<script>${js.replace(/<\/script/gi, '<\\/script')}</script>
`;
writeFileSync('dist/biathlon-manager.html', html);
console.log('built', (html.length / 1e6).toFixed(2), 'MB, js', (js.length / 1e3).toFixed(0), 'KB');

// Installable phone/desktop app (PWA): the same page plus a manifest, icons and an offline cache.
const head = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0b121b">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Biathlon">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="64x64" href="skis-64.png">
<link rel="icon" type="image/png" sizes="192x192" href="skis-192.png">
<link rel="apple-touch-icon" href="skis-touch.png">
</head><body>
`;
const reg = `<script>
if ('serviceWorker' in navigator) {
  // a new version takes over as soon as it is installed: reload once so it shows right away
  const had = !!navigator.serviceWorker.controller;
  let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) { done = true; const go = () => document.querySelector('.live') ? setTimeout(go, 4000) : location.reload(); go(); } });   // never in the middle of a race
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => {
    r.update(); let last = Date.now();
    // an app on a phone stays open for days: it asks again when it comes back to the front, and now and then
    const ask = () => { if (!document.hidden && Date.now() - last > 6e5) { last = Date.now(); r.update().catch(() => {}); } };
    document.addEventListener('visibilitychange', ask); setInterval(ask, 6e5);
  }).catch(() => {}));
}
</script>
</body></html>`;
writeFileSync('dist/pwa/index.html', head + html + reg);
writeFileSync('dist/pwa/manifest.webmanifest', JSON.stringify({
  name: 'Biathlon Manager', short_name: 'Biathlon', start_url: './', scope: './', display: 'standalone', orientation: 'any',
  background_color: '#0b121b', theme_color: '#0b121b', description: 'Biathlon team manager.',
  icons: [
    { src: 'skis-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'skis-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'skis-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2));
for (const [a, b] of [['favicon', 'skis-64'], ['icon-192', 'skis-192'], ['icon-512', 'skis-512'], ['icon-maskable-512', 'skis-maskable-512'], ['apple-touch-icon', 'skis-touch'], ['apple-touch-icon', 'apple-touch-icon']]) copyFileSync(`assets/${a}.png`, `dist/pwa/${b}.png`);
const ver = Date.now().toString(36);
writeFileSync('dist/pwa/sw.js', `// The page always comes from the network when online (so updates show at once) and from the cache offline.
const C = 'biathlon-${ver}';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'manifest.webmanifest', 'skis-192.png', 'skis-512.png']))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('biathlon-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // only the game's own files (never the GitHub API)
  const page = req.mode === 'navigate' || req.destination === 'document' || req.url.endsWith('.html') || req.url.endsWith('/');
  if (page) {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)); } return r; }).catch(() => caches.match(req).then(h => h || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)); } return r; })));
});
`);
// the same page as a claude.ai artifact: no manifest, no service worker there
mkdirSync('dist/artifact', { recursive: true });
writeFileSync('dist/artifact/index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Biathlon Manager</title>
<link rel="icon" type="image/png" href="data:image/png;base64,${readFileSync('assets/favicon.png').toString('base64')}">
<meta name="claude:search" content="A biathlon team manager game: draft and trade athletes, set training and tactics, and watch 3D races with shooting, penalty loops and relays like a television broadcast. Dark stadium look. A sports management simulation played season after season; the game is saved in the browser.">
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
${html.replace(/^<title>.*\n.*\n/, '')}</body></html>`);
console.log('pwa written to dist/pwa');

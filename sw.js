// 高美濕地 3D 導覽 Service Worker
// 修改網站內容後，請把 VERSION 加 1，使用者下次開啟就會更新。
const VERSION = 'v1';
const APP = `gaomei-app-${VERSION}`, FONTS = 'gaomei-fonts', TILES = 'gaomei-tiles', TILE_MAX = 400;

const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  ...['main', 'data', 'store', 'speech', 'audio', 'tour', 'ui', 'map', 'weather'].map(n => `js/${n}.js`),
  ...['util', 'env', 'nature', 'buildings', 'people', 'vehicles', 'screens', 'clean'].map(n => `js/world/${n}.js`),
  'vendor/three/three.module.js', 'vendor/three/three.core.js',
  ...['controls/OrbitControls', 'geometries/RoundedBoxGeometry', 'objects/Water',
    'postprocessing/EffectComposer', 'postprocessing/MaskPass', 'postprocessing/OutputPass', 'postprocessing/Pass', 'postprocessing/RenderPass', 'postprocessing/ShaderPass', 'postprocessing/UnrealBloomPass',
    'shaders/CopyShader', 'shaders/LuminosityHighPassShader', 'shaders/OutputShader', 'utils/BufferGeometryUtils'].map(n => `vendor/three/addons/${n}.js`),
  'vendor/gsap/gsap.min.js', 'vendor/tone/Tone.js', 'vendor/rapier/rapier.mjs',
  'vendor/maplibre/maplibre-gl.mjs', 'vendor/maplibre/maplibre-gl-worker.mjs', 'vendor/maplibre/maplibre-gl.css'
];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(APP);
  // 個別檔案失敗不影響安裝，之後連線時會再補存
  await Promise.allSettled(SHELL.map(async u => { const r = await fetch(u, { cache: 'reload' }); if (r.ok) await c.put(u, r); }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('gaomei-app-') && k !== APP) await caches.delete(k);
  await self.clients.claim();
})()));

const trim = async (name, max) => { const c = await caches.open(name), ks = await c.keys(); for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]); };

async function cacheFirst(e, name, max) {
  const c = await caches.open(name), hit = await c.match(e.request); if (hit) return hit;
  const r = await fetch(e.request);
  if (r.ok || r.type === 'opaque') e.waitUntil(c.put(e.request, r.clone()).then(() => max && trim(name, max)).catch(() => {}));
  return r;
}
// 先用快取立即回應，同時在背景取得新版
async function staleWhileRevalidate(e) {
  const c = await caches.open(APP), hit = await c.match(e.request, { ignoreSearch: true });
  const net = fetch(e.request).then(r => { if (r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}
async function page(e) {
  const c = await caches.open(APP);
  try { return await fetch(e.request); } catch { return await c.match(e.request, { ignoreSearch: true }) || await c.match('index.html') || Response.error(); }
}

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.origin === location.origin) return e.respondWith(q.mode === 'navigate' ? page(e) : staleWhileRevalidate(e));
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(cacheFirst(e, FONTS, 200));
  if (u.hostname === 'tiles.openfreemap.org') return e.respondWith(cacheFirst(e, TILES, TILE_MAX));
  // 天氣等其他外部資料一律直接連線，不快取
});

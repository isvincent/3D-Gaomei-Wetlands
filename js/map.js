// 週邊地圖：MapLibre GL JS ＋ OpenFreeMap 向量圖磚（OpenStreetMap 資料，免金鑰）
import { PLACES } from './data.js';
let map = null; const marks = new Map();

export async function openMap(el, onPick) {
  if (map) { map.resize(); return true; }
  try {
    if (!document.querySelector('#ml-css')) { const l = document.createElement('link'); l.id = 'ml-css'; l.rel = 'stylesheet'; l.href = './vendor/maplibre/maplibre-gl.css'; document.head.append(l); }
    const ml = await import('../vendor/maplibre/maplibre-gl.mjs');
    map = new ml.Map({ container: el, style: 'https://tiles.openfreemap.org/styles/liberty', center: [120.5505, 24.289], zoom: 11.6, pitch: 48, bearing: -18, attributionControl: { compact: true }, cooperativeGestures: false });
    map.addControl(new ml.NavigationControl({ visualizePitch: true }), 'top-right');
    map.on('load', () => {
      // 地名優先顯示中文
      for (const l of map.getStyle().layers) if (l.type === 'symbol' && l.layout?.['text-field'] && JSON.stringify(l.layout['text-field']).includes('name')) map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:zh-Hant'], ['get', 'name:zh'], ['get', 'name']]);
      const wet = PLACES.find(p => p.id === 'wet').c;
      map.addSource('spokes', { type: 'geojson', data: { type: 'FeatureCollection', features: PLACES.filter(p => p.id !== 'wet').map(p => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [wet, p.c] } })) } });
      map.addLayer({ id: 'spokes', type: 'line', source: 'spokes', paint: { 'line-color': '#c8321f', 'line-width': 1.6, 'line-dasharray': [2, 2], 'line-opacity': 0.55 } });
    });
    for (const p of PLACES) {
      const b = document.createElement('button'); b.className = 'pin k-' + { 濕地: 'a', 梧棲: 'b', 清水: 'c', 交通: 'd' }[p.k]; b.type = 'button'; b.setAttribute('aria-label', p.t); b.innerHTML = '<i></i>'; const s = document.createElement('span'); s.textContent = p.t; b.append(s);
      b.addEventListener('click', e => { e.stopPropagation(); focusPlace(p.id); onPick(p.id); });
      marks.set(p.id, b); new ml.Marker({ element: b, anchor: 'bottom' }).setLngLat(p.c).addTo(map);
    }
    new ResizeObserver(() => map.resize()).observe(el);
    return true;
  } catch (e) { console.warn('地圖無法載入', e); map = null; return false; }
}
export function focusPlace(id) { const p = PLACES.find(x => x.id === id); marks.forEach((b, k) => b.classList.toggle('on', k === id)); map?.flyTo({ center: p.c, zoom: 15.2, pitch: 58, duration: 1600 }); }
export function km(a, b) { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.hypot(x, y) * 6371; }

// 日出日落計算、開放時段試算、即時氣象
const LAT = 24.312, LNG = 120.55, TZ = 8, D = Math.PI / 180;

/** NOAA 簡化公式，誤差約 1–2 分鐘；回傳小時（臺灣時間） */
export function sunTimes(date) {
  const n = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / 864e5) + 1;
  const g = 2 * Math.PI / 365 * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * D) / (Math.cos(LAT * D) * Math.cos(dec)) - Math.tan(LAT * D) * Math.tan(dec)) / D;
  const at = h => (720 - 4 * (LNG + h) - eq) / 60 + TZ;
  return { sunrise: at(ha), sunset: at(-ha) };
}

/**
 * 依公告原則試算木棧道開放時段：最早 8:00、日落關閉、
 * 滿潮前後 1.5 小時（大潮 2 小時）關閉。tides 為小時陣列。
 */
export function openSlots(date, tides, spring) {
  const end = sunTimes(date).sunset, pad = spring ? 2 : 1.5;
  let slots = [[8, end]];
  for (const t of tides) slots = slots.flatMap(([a, b]) => { const x = t - pad, y = t + pad; if (y <= a || x >= b) return [[a, b]]; return [[a, x], [y, b]].filter(([p, q]) => q - p > 0.05); });
  return { slots, sunset: end };
}

export async function loadWeather(W) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LNG}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,cloud_cover&timezone=Asia%2FTaipei&wind_speed_unit=ms`;
  try {
    const r = await fetch(u); if (!r.ok) throw new Error(r.status);
    const c = (await r.json()).current;
    W.state.wx = { live: true, temp: c.temperature_2m, hum: c.relative_humidity_2m, wind: c.wind_speed_10m, gust: c.wind_gusts_10m, dir: c.wind_direction_10m, cloud: c.cloud_cover, code: c.weather_code, time: c.time.slice(11, 16) };
  } catch { W.state.wx.live = false; }
  W.onWeather?.();
}

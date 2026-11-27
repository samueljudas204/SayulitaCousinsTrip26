import { SURF, TZ, type SurfSpot } from "./data";

// Free, keyless forecasts from Open-Meteo (marine + weather). Times come back in Sayulita local time.
const HOURLY_MARINE = "wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period,swell_wave_direction,sea_level_height_msl";
const HOURLY_WIND = "wind_speed_10m,wind_direction_10m,wind_gusts_10m";

export interface Hour {
  time: string; // local ISO "2026-12-15T07:00"
  swellFt: number; period: number; swellDir: number;
  waveFt: number;
  windMph: number; gustMph: number; windDir: number;
  tideM: number | null;
}
export interface SpotForecast { spot: SurfSpot; hours: Hour[] }
export interface Forecast { fetchedAt: number; spots: SpotForecast[]; tide: { time: string; h: number }[] }

const M2FT = 3.28084;

export async function fetchForecast(days = 7): Promise<Forecast> {
  const lat = SURF.map((s) => s.lat.toFixed(4)).join(",");
  const lng = SURF.map((s) => s.lng.toFixed(4)).join(",");
  const q = `latitude=${lat}&longitude=${lng}&timezone=${encodeURIComponent(TZ)}&forecast_days=${days}`;
  const [mRes, wRes] = await Promise.all([
    fetch(`https://marine-api.open-meteo.com/v1/marine?${q}&hourly=${HOURLY_MARINE}&cell_selection=sea`),
    fetch(`https://api.open-meteo.com/v1/forecast?${q}&hourly=${HOURLY_WIND}&wind_speed_unit=mph`),
  ]);
  if (!mRes.ok || !wRes.ok) throw new Error(`Forecast service answered ${mRes.status}/${wRes.status}`);
  const mj = await mRes.json(), wj = await wRes.json();
  const marine: any[] = Array.isArray(mj) ? mj : [mj];
  const wind: any[] = Array.isArray(wj) ? wj : [wj];
  const spots = SURF.map((spot, i) => {
    const m = marine[i].hourly, w = wind[i].hourly;
    const hours: Hour[] = m.time.map((t: string, k: number) => ({
      time: t,
      swellFt: (m.swell_wave_height[k] ?? m.wave_height[k] ?? 0) * M2FT,
      waveFt: (m.wave_height[k] ?? 0) * M2FT,
      period: m.swell_wave_period[k] ?? m.wave_period[k] ?? 0,
      swellDir: m.swell_wave_direction[k] ?? m.wave_direction[k] ?? 0,
      windMph: w.wind_speed_10m[k] ?? 0,
      gustMph: w.wind_gusts_10m[k] ?? 0,
      windDir: w.wind_direction_10m[k] ?? 0,
      tideM: m.sea_level_height_msl?.[k] ?? null,
    }));
    return { spot, hours };
  });
  const tide = spots[0].hours.filter((h) => h.tideM != null).map((h) => ({ time: h.time, h: h.tideM as number }));
  return { fetchedAt: Date.now(), spots, tide };
}

const angDiff = (a: number, b: number) => { const d = Math.abs(((a - b) % 360) + 360) % 360; return d > 180 ? 360 - d : d; };
export const compass = (deg: number) => ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"][Math.round(deg / 22.5) % 16];

export function windKind(spot: SurfSpot, windFrom: number, mph: number) {
  if (mph < 5) return "glassy";
  const d = angDiff(windFrom, (spot.facing + 180) % 360);
  return d < 60 ? "offshore" : d < 120 ? "cross-shore" : "onshore";
}

/** Rough 0–5 surf score. A rule of thumb, not a pro forecast. */
export function score(spot: SurfSpot, h: Hour) {
  let s = 0;
  const f = h.swellFt;
  s += f < 1 ? 0 : f < 2 ? 1 : f < 3 ? 2 : f <= 6 ? 3 : f <= 8 ? 2.5 : 1.5;
  s += h.period < 7 ? -0.5 : h.period < 10 ? 0 : h.period < 14 ? 0.5 : 1;
  const [a, b] = spot.swellWindow;
  const inWin = h.swellDir >= a && h.swellDir <= b;
  if (!inWin) s -= Math.min(angDiff(h.swellDir, a), angDiff(h.swellDir, b)) < 30 ? 0.5 : 1.5;
  const k = windKind(spot, h.windDir, h.windMph);
  if (k === "glassy") s += 1;
  else if (k === "offshore") s += h.windMph < 15 ? 0.75 : 0;
  else if (k === "cross-shore") s -= h.windMph > 12 ? 0.75 : 0.25;
  else s -= h.windMph > 10 ? 1.5 : 0.75;
  return Math.max(0, Math.min(5, Math.round(s * 2) / 2));
}
export const scoreLabel = (s: number) => (s < 1 ? "Flat" : s < 2 ? "Poor" : s < 3 ? "Fair" : s < 4 ? "Good" : "Great");

export function hoursFor(sf: SpotForecast, iso: string, from = 6, to = 18) {
  return sf.hours.filter((h) => h.time.startsWith(iso) && +h.time.slice(11, 13) >= from && +h.time.slice(11, 13) <= to);
}

/** High and low tides for a day, from hourly sea level with parabolic refinement. */
export function tideTurns(tide: Forecast["tide"], iso: string) {
  const out: { kind: "High" | "Low"; time: string; h: number }[] = [];
  for (let i = 1; i < tide.length - 1; i++) {
    const a = tide[i - 1].h, b = tide[i].h, c = tide[i + 1].h;
    if (!tide[i].time.startsWith(iso)) continue;
    const hi = b > a && b >= c, lo = b < a && b <= c;
    if (!hi && !lo) continue;
    const den = a - 2 * b + c;
    const off = den === 0 ? 0 : (0.5 * (a - c)) / den; // hours from sample
    const mins = +tide[i].time.slice(11, 13) * 60 + Math.round(off * 60);
    out.push({ kind: hi ? "High" : "Low", time: `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`, h: b });
  }
  return out;
}

export function tideAt(tide: Forecast["tide"], iso: string, hour: number) {
  const i = tide.findIndex((t) => t.time === `${iso}T${String(hour).padStart(2, "0")}:00`);
  if (i < 1 || i >= tide.length - 1) return null;
  const vals = tide.map((t) => t.h);
  const min = Math.min(...vals), max = Math.max(...vals);
  const rel = (tide[i].h - min) / (max - min || 1);
  return { level: rel < 0.33 ? "low" : rel < 0.66 ? "mid" : "high", rising: tide[i + 1].h > tide[i].h };
}

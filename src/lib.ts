import { HOME, TZ, type Place } from "./data";

export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, r = Math.PI / 180;
  const dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rough travel from the house. 1.3x street factor over straight-line distance. */
export function travelFrom(p: { lat: number; lng: number; travel?: string }, from = HOME) {
  if (p.travel) return p.travel;
  const d = km(from, p) * 1.3;
  if (d < 2.2) return `${d.toFixed(1)} km · ${Math.max(2, Math.round((d * 1000) / 80))} min walk · ${Math.max(2, Math.round((d * 60) / 14))} min cart`;
  return `${d.toFixed(1)} km · ~${Math.round((d * 60) / 35)} min drive`;
}

/** Current wall-clock parts in Sayulita. */
export function sayuNow(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "numeric", hour12: false, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const dow = DOW.indexOf(get("weekday"));
  const hour = Number(get("hour")) % 24;
  return { dow, minutes: hour * 60 + Number(get("minute")), iso: `${get("year")}-${get("month")}-${get("day")}` };
}

export function todayInTrip(days: string[]) {
  const iso = sayuNow().iso;
  return days.includes(iso) ? iso : days[0];
}

export const dayLabel = (iso: string) => {
  const d = new Date(iso + "T12:00:00");
  return DOW[d.getDay()] + " " + d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};
export const dowOf = (iso: string) => new Date(iso + "T12:00:00").getDay();

export const gmapsDir = (p: { lat: number; lng: number; name: string; mapsUri?: string }) =>
  `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

/** Google Places "regularOpeningHours.periods" shape */
export interface Period { open: { day: number; hour: number; minute: number }; close?: { day: number; hour: number; minute: number } }

/** Open-now from Google periods, evaluated in Sayulita time. null = unknown. */
export function openState(periods?: Period[], at = sayuNow()): { open: boolean; label: string } | null {
  if (!periods || !periods.length) return null;
  if (periods.length === 1 && !periods[0].close) return { open: true, label: "Open 24 hours" };
  const WEEK = 7 * 1440;
  const now = at.dow * 1440 + at.minutes;
  let nextChange: { open: boolean; t: number } | null = null;
  for (const p of periods) {
    if (!p.close) continue;
    const o = p.open.day * 1440 + p.open.hour * 60 + p.open.minute;
    let c = p.close.day * 1440 + p.close.hour * 60 + p.close.minute;
    if (c <= o) c += WEEK;
    for (const shift of [0, -WEEK]) {
      const oo = o + shift, cc = c + shift;
      if (now >= oo && now < cc) return { open: true, label: `Open · closes ${fmtMin(cc % 1440)}` };
    }
    let until = o - now; if (until < 0) until += WEEK;
    if (!nextChange || until < nextChange.t) nextChange = { open: false, t: until };
  }
  if (nextChange) {
    const at2 = (now + nextChange.t) % WEEK;
    const sameDay = Math.floor(at2 / 1440) === at.dow;
    return { open: false, label: `Closed · opens ${sameDay ? "" : DOW[Math.floor(at2 / 1440)] + " "}${fmtMin(at2 % 1440)}` };
  }
  return { open: false, label: "Closed" };
}

export function fmtMin(m: number) {
  m = ((m % 1440) + 1440) % 1440;
  let h = Math.floor(m / 60), mm = Math.round(m % 60);
  if (mm === 60) { h++; mm = 0; }
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h >= 12 && h < 24 ? "PM" : "AM"}`;
}

/** Sunrise/sunset (NOAA approximation). Sayulita is UTC-6 all year. */
export function sunTimes(iso: string) {
  const lat = 20.869, lng = -105.441, tz = -6, rad = Math.PI / 180;
  const d = new Date(iso + "T12:00:00Z");
  const N = Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
  const g = ((2 * Math.PI) / 365) * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
  const noon = 720 - 4 * lng - eq + tz * 60;
  return { rise: fmtMin(noon - 4 * ha), set: fmtMin(noon + 4 * ha), setMin: noon + 4 * ha };
}

export const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem("sayu:" + k); return v == null ? d : (JSON.parse(v) as T); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem("sayu:" + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

/** Fields the enrichment script writes per place. */
export interface Enriched {
  id: string; placeId?: string; name?: string; lat?: number; lng?: number; address?: string;
  rating?: number; ratingCount?: number; priceLevel?: string; phone?: string; website?: string; mapsUri?: string;
  hours?: string[]; periods?: Period[]; photo?: string; photos?: { url: string; by?: string; byUrl?: string }[]; summary?: string; reservable?: boolean; liveMusic?: boolean;
  cat?: "bar" | "food"; discovered?: boolean; osm?: boolean; closed?: string;
}

export type FullPlace = Place & { e?: Enriched };

export const PRICE: Record<string, string> = {
  PRICE_LEVEL_FREE: "Free", PRICE_LEVEL_INEXPENSIVE: "$", PRICE_LEVEL_MODERATE: "$$", PRICE_LEVEL_EXPENSIVE: "$$$", PRICE_LEVEL_VERY_EXPENSIVE: "$$$$",
};

/**
 * OpenStreetMap opening_hours to Google-style periods, for "Open now".
 * Handles the common forms: "Mo-Fr 09:00-17:00; Sa 10:00-14:00", "Tu off", "17:30-23:30", "24/7",
 * several time ranges per rule, and closing after midnight. Returns undefined for anything fancier.
 */
export function osmPeriods(oh?: string): Period[] | undefined {
  if (!oh) return undefined;
  const s = oh.trim();
  if (s === "24/7") return [{ open: { day: 0, hour: 0, minute: 0 } }];
  const D = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const days: Record<number, [number, number][]> = {};
  for (const raw of s.split(";")) {
    const rule = raw.trim(); if (!rule) continue;
    const m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*-\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s*,?\s*)+)?\s*(.*)$/);
    if (!m) return undefined;
    let ds: number[] = [];
    if (m[1]) {
      for (const part of m[1].split(",").map((x) => x.trim()).filter(Boolean)) {
        const [a, b] = part.split("-").map((x) => D.indexOf(x.trim()));
        if (a < 0 || (b !== undefined && b < 0)) return undefined;
        if (b === undefined) ds.push(a); else for (let d = a; ; d = (d + 1) % 7) { ds.push(d); if (d === b) break; }
      }
    } else ds = [0, 1, 2, 3, 4, 5, 6];
    const rest = m[2].trim();
    if (/^(off|closed)$/i.test(rest)) { for (const d of ds) days[d] = []; continue; }
    const ranges: [number, number][] = [];
    for (const r of rest.split(",")) {
      const t = r.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\+?$/);
      if (!t) return undefined;
      ranges.push([+t[1] * 60 + +t[2], +t[3] * 60 + +t[4]]);
    }
    for (const d of ds) days[d] = ranges;
  }
  const out: Period[] = [];
  for (const [d, rs] of Object.entries(days)) for (const [o, c] of rs) {
    const day = +d, cd = c <= o ? (day + 1) % 7 : day, cm = c % 1440;
    out.push({ open: { day, hour: Math.floor(o / 60), minute: o % 60 }, close: { day: cd, hour: Math.floor(cm / 60), minute: cm % 60 } });
  }
  return out.length ? out : undefined;
}

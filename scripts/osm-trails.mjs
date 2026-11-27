// Pulls walking trails, footpaths and dirt tracks around the house from OpenStreetMap and
// adds elevation gain from Open-Meteo's elevation API. Writes public/trails.json.
import { readFile, writeFile } from "node:fs/promises";

const UA = "SayulitaTripApp/1.0 (personal trip planner; github actions)";
let HOME = { lat: 20.8773, lng: -105.4317 };
try { const nb = JSON.parse(await readFile(new URL("../public/nearby.json", import.meta.url), "utf8")); if (nb.home?.lat) HOME = nb.home; } catch {}

const R = 3500; // meters around the house
const q = `[out:json][timeout:120];(
  way["highway"~"^(path|footway|track|steps|bridleway)$"](around:${R},${HOME.lat},${HOME.lng});
  relation["route"~"hiking|foot|mtb"](around:${R},${HOME.lat},${HOME.lng});
  node["tourism"="viewpoint"](around:${R},${HOME.lat},${HOME.lng});
  node["natural"~"peak|cave_entrance|beach"](around:${R},${HOME.lat},${HOME.lng});
  way["natural"="beach"](around:${R},${HOME.lat},${HOME.lng});
);out geom tags;`;
let els = null;
for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass-api.de/api/interpreter"]) {
  try {
    const res = await fetch(host, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
    if (res.ok) { els = (await res.json()).elements ?? []; break; }
    console.warn("overpass", host, res.status);
  } catch (e) { console.warn("overpass", host, e.message); }
  await new Promise((s) => setTimeout(s, 5000));
}
if (!els) { console.warn("overpass unavailable; keeping the saved copy"); process.exit(0); }

const rad = Math.PI / 180;
const dist = (a, b) => { const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2; return 2 * 6371e3 * Math.asin(Math.sqrt(h)); };
const len = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);

// Paths: keep named ones, and unnamed paths/tracks longer than 250 m (jungle trails are often unnamed in OSM).
const ways = els.filter((e) => e.type === "way" && e.geometry && e.tags?.highway).map((e) => {
  const pts = e.geometry.map((g) => [+g.lat.toFixed(6), +g.lon.toFixed(6)]);
  return { id: "w" + e.id, name: e.tags.name ?? null, hw: e.tags.highway, surface: e.tags.surface ?? null, sac: e.tags.sac_scale ?? null, pts, m: Math.round(len(pts)) };
}).filter((w) => (w.name || w.m > 250) && w.hw !== "footway" || (w.hw === "footway" && w.name && w.m > 150));

// Elevation for the start, end and a few points along each way (Open-Meteo: up to 100 coords per call).
const samples = [];
for (const w of ways) {
  const n = Math.min(8, Math.max(2, Math.round(w.m / 150)));
  w.sidx = [];
  for (let k = 0; k < n; k++) { const p = w.pts[Math.round((k / (n - 1)) * (w.pts.length - 1))]; w.sidx.push(samples.length); samples.push(p); }
}
const elev = [];
for (let i = 0; i < samples.length; i += 100) {
  const chunk = samples.slice(i, i + 100);
  let j = { elevation: [] };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${chunk.map((p) => p[0]).join(",")}&longitude=${chunk.map((p) => p[1]).join(",")}`);
      if (r.ok) { j = await r.json(); break; }
    } catch (e) { console.warn("elevation", e.message); }
    await new Promise((s) => setTimeout(s, 3000));
  }
  elev.push(...chunk.map((_, k) => j.elevation?.[k] ?? null));
  await new Promise((s) => setTimeout(s, 250));
}
for (const w of ways) {
  const e = w.sidx.map((i) => elev[i]).filter((v) => v != null);
  w.up = Math.round(e.slice(1).reduce((s, v, i) => s + Math.max(0, v - e[i]), 0));
  w.down = Math.round(e.slice(1).reduce((s, v, i) => s + Math.max(0, e[i] - v), 0));
  w.top = e.length ? Math.round(Math.max(...e)) : null;
  if (e.length < 2) { w.up = null; w.down = null; }
  const near = w.pts.reduce((b, p) => Math.min(b, dist([HOME.lat, HOME.lng], p)), Infinity);
  w.fromHome = Math.round(near);
  delete w.sidx;
}
ways.sort((a, b) => a.fromHome - b.fromHome);

const spots = els.filter((e) => e.type === "node" || (e.type === "way" && e.tags?.natural === "beach")).map((e) => {
  const g = e.geometry ?? [];
  const lat = e.lat ?? (g.length ? g.reduce((s, p) => s + p.lat, 0) / g.length : undefined);
  const lon = e.lon ?? (g.length ? g.reduce((s, p) => s + p.lon, 0) / g.length : undefined);
  const t = e.tags ?? {};
  return { id: "n" + e.id, name: t.name ?? null, kind: t.tourism === "viewpoint" ? "viewpoint" : t.natural, ele: t.ele ? +t.ele : null, lat, lng: lon, fromHome: Math.round(dist([HOME.lat, HOME.lng], [lat, lon])) };
}).filter((s) => s.lat && (s.name || s.kind === "viewpoint" || s.kind === "peak"));

const routes = els.filter((e) => e.type === "relation").map((e) => ({ id: "r" + e.id, name: e.tags?.name, type: e.tags?.route }));
if (ways.length < 5) { console.warn("too few trails; keeping the saved copy"); process.exit(0); }
await writeFile(new URL("../public/trails.json", import.meta.url), JSON.stringify({ updatedAt: new Date().toISOString(), home: HOME, ways, spots, routes }));
console.log(`TRAILS ${ways.length} ways, ${spots.length} spots, ${routes.length} routes`);
for (const w of ways.slice(0, 60)) console.log("way", w.id, w.name ?? "(unnamed)", w.hw, `${w.m}m`, `+${w.up}/-${w.down}m top ${w.top}`, `home ${w.fromHome}m`, JSON.stringify([w.pts[0], w.pts[w.pts.length - 1]]));
for (const s of spots) console.log("spot", s.kind, s.name, s.ele ?? "", `${s.fromHome}m`, s.lat, s.lng);
for (const r of routes) console.log("route", r.name, r.type);

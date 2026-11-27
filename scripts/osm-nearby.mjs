// Geocodes the house address with OpenStreetMap Nominatim and pulls points of interest
// around it from Overpass. Writes public/nearby.json. Runs in GitHub Actions (open internet).
import { writeFile } from "node:fs/promises";

const UA = "SayulitaTripApp/1.0 (personal trip planner; github actions)";
const ADDRESS_QUERIES = [
  "Avenida del Palmar, Sayulita, Nayarit, Mexico",
  "Loma Linda, Sayulita, Nayarit, Mexico",
  "Calle Chachalaca 43, Sayulita, Nayarit, Mexico",
  "Calle Chachalaca, Sayulita, Nayarit, Mexico",
  "Chachalaca, Sayulita, Nayarit",
];
const FALLBACK = { lat: 20.8760, lng: -105.4405 }; // north side near Av. del Palmar (est)
const RADIUS = 1300; // meters

// The house is near the corner of Av. del Palmar and C. Loma Linda (per Samuel, Nov 27, 2026).
async function intersection() {
  const q = `[out:json][timeout:40];(way["name"~"Palmar",i](around:4000,20.872,-105.440);way["name"~"Loma Linda",i](around:4000,20.872,-105.440););out geom tags;`;
  const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
  if (!r.ok) { console.warn("intersection overpass", r.status); return null; }
  const els = (await r.json()).elements ?? [];
  console.log("corner-search found", els.length);
  // diagnostic: every named street north of the river
  try {
    const q2 = `[out:json][timeout:40];way["highway"]["name"](20.8700,-105.4480,20.8850,-105.4300);out center tags;`;
    const r2 = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q2) });
    const e2 = r2.ok ? (await r2.json()).elements : [];
    console.log("north-streets", r2.status, JSON.stringify(e2.map((e) => [e.tags.name, +e.center.lat.toFixed(5), +e.center.lon.toFixed(5)])));
  } catch (e) { console.warn("north-streets failed", e.message); }
  for (const e of els) console.log("corner-search", e.id, e.tags?.name, JSON.stringify(e.geometry?.map((g) => [+g.lat.toFixed(5), +g.lon.toFixed(5)])));
  const A = els.filter((e) => /palmar/i.test(e.tags?.name ?? "")), B = els.filter((e) => /loma linda/i.test(e.tags?.name ?? ""));
  let best = null;
  for (const a of A) for (const ga of a.geometry ?? []) for (const b of B) for (const gb of b.geometry ?? []) {
    const d = Math.hypot(ga.lat - gb.lat, (ga.lon - gb.lon) * 0.934);
    if (!best || d < best.d) best = { d, lat: (ga.lat + gb.lat) / 2, lng: (ga.lon + gb.lon) / 2 };
  }
  if (best && best.d < 0.0015) return { lat: +best.lat.toFixed(6), lng: +best.lng.toFixed(6), query: "Av. del Palmar & C. Loma Linda", match: "corner of Av. del Palmar and C. Loma Linda", exact: best.d < 0.0002 };
  if (B[0]?.geometry?.length) { const g = B[0].geometry[Math.floor(B[0].geometry.length / 2)]; return { lat: g.lat, lng: g.lon, query: "C. Loma Linda", match: "middle of C. Loma Linda", exact: false }; }
  return null;
}

async function geocode() {
  try { const c = await intersection(); if (c) return c; } catch (e) { console.warn("intersection failed", e.message); }
  for (const q of ADDRESS_QUERIES) {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&countrycodes=mx&q=${encodeURIComponent(q)}`, { headers: { "User-Agent": UA } });
    if (!r.ok) continue;
    const j = await r.json();
    console.log("geocode", q, "→", JSON.stringify(j.map((x) => [x.display_name, x.lat, x.lon, x.class, x.type])));
    const hit = j.find((x) => /Sayulita/i.test(x.display_name));
    if (hit) return { lat: +hit.lat, lng: +hit.lon, query: q, match: hit.display_name, exact: q === ADDRESS_QUERIES[0] && hit.type === "house" };
    await new Promise((res) => setTimeout(res, 1100));
  }
  // Nominatim has no house number here; look for the street itself (and Casa Selva at No. 45) in Overpass.
  try {
    const q = `[out:json][timeout:40];(way["name"~"Chachalaca",i](around:5000,20.869,-105.440);nwr["name"~"Casa Selva",i](around:5000,20.869,-105.440););out center tags geom;`;
    const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
    const els = r.ok ? (await r.json()).elements : [];
    for (const e of els) console.log("street-search", e.type, e.id, e.tags?.name, JSON.stringify(e.center ?? { lat: e.lat, lon: e.lon }), e.geometry ? JSON.stringify(e.geometry.map((g) => [+g.lat.toFixed(5), +g.lon.toFixed(5)])) : "");
    const selva = els.find((e) => /selva/i.test(e.tags?.name ?? ""));
    const street = els.find((e) => e.type === "way" && /chachalaca/i.test(e.tags?.name ?? ""));
    if (street?.geometry?.length) {
      // the trailhead sits where the street ends uphill (pavement ends after ~2 blocks); use the end farthest from the plaza
      const ends = [street.geometry[0], street.geometry[street.geometry.length - 1]];
      const far = ends.sort((a, b) => Math.hypot(b.lat - 20.8689, b.lon + 105.4404) - Math.hypot(a.lat - 20.8689, a.lon + 105.4404))[0];
      return { lat: far.lat, lng: far.lon, query: "osm street Calle Chachalaca (uphill end)", match: "end of Calle Chachalaca", exact: false };
    }
    if (selva) { const c = selva.center ?? { lat: selva.lat, lon: selva.lon }; return { lat: c.lat, lng: c.lon, query: "osm Casa Selva", match: "Casa Selva, Calle Chachalacas 45", exact: false }; }
  } catch (e) { console.warn("street search failed", e.message); }
  return { ...FALLBACK, query: null, match: "fallback estimate", exact: false };
}

function kindOf(t) {
  const a = t.amenity, s = t.shop, tr = t.tourism, n = t.natural, l = t.leisure, h = t.highway;
  if (["bar", "pub", "nightclub", "biergarten"].includes(a)) return "bar";
  if (["restaurant", "fast_food", "food_court"].includes(a)) return "food";
  if (["cafe", "ice_cream"].includes(a) || ["bakery", "coffee", "pastry"].includes(s)) return "cafe";
  if (["supermarket", "convenience", "greengrocer", "alcohol", "beverages", "butcher", "deli", "marketplace"].includes(s) || a === "marketplace") return "grocery";
  if (["pharmacy", "atm", "bank", "clinic", "doctors", "hospital", "fuel", "police", "laundry", "taxi", "bus_station", "drinking_water", "toilets", "dentist"].includes(a) || ["laundry", "chemist"].includes(s) || t.highway === "bus_stop") return "essentials";
  if (n === "beach" || h === "trailhead" || tr === "viewpoint" || n === "peak" || l === "park" || l === "nature_reserve") return "outdoors";
  if (["sports", "surf", "outdoor", "water_sports", "dive", "bicycle"].includes(s) || ["diving", "surfing"].includes(t.sport) || ["surf_school", "dive_centre"].includes(a)) return "surf";
  if (tr === "attraction" || tr === "artwork" || tr === "gallery" || tr === "museum" || a === "place_of_worship" || t.historic) return "sights";
  if (s) return "shops";
  if (tr === "hotel" || tr === "hostel" || tr === "guest_house") return null;
  return null;
}

async function overpass(c) {
  const around = `(around:${RADIUS},${c.lat},${c.lng})`;
  const q = `[out:json][timeout:60];(
    nwr["amenity"]${around};
    nwr["shop"]${around};
    nwr["tourism"~"viewpoint|attraction|artwork|gallery|museum"]${around};
    nwr["natural"~"beach|peak"]${around};
    nwr["highway"="trailhead"]${around};
    nwr["leisure"~"park|nature_reserve"]["name"]${around};
    nwr["sport"~"surfing|scuba_diving"]${around};
    node["highway"="bus_stop"]${around};
  );out center tags;`;
  for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    const r = await fetch(host, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
    if (r.ok) return (await r.json()).elements;
    console.warn("overpass", host, r.status);
  }
  throw new Error("Overpass unavailable");
}

const dist = (a, b) => { const R = 6371e3, r = Math.PI / 180; const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

const home = await geocode();
console.log("HOME", JSON.stringify(home));
let items = [];
try {
  const els = await overpass(home);
  const seen = new Set();
  for (const e of els) {
    const t = e.tags ?? {};
    const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    const kind = kindOf(t);
    if (!kind || lat == null) continue;
    const name = t.name ?? t["name:en"] ?? (kind === "essentials" ? ({ atm: "ATM", pharmacy: "Pharmacy", bus_stop: "Bus stop", toilets: "Public toilets", drinking_water: "Drinking water", taxi: "Taxi stand" }[t.amenity ?? t.highway] ?? null) : kind === "outdoors" && t.natural === "beach" ? "Beach" : null);
    if (!name) continue;
    const key = name.toLowerCase() + "|" + kind;
    if (seen.has(key) && kind !== "essentials") continue;
    seen.add(key);
    items.push({
      id: `osm-${e.type[0]}${e.id}`, kind, name, lat: +lat.toFixed(6), lng: +lng.toFixed(6), m: Math.round(dist(home, { lat, lng })),
      type: t.cuisine ? `${(t.amenity ?? t.shop ?? "").replace(/_/g, " ")} · ${t.cuisine.replace(/;/g, ", ").replace(/_/g, " ")}` : (t.amenity ?? t.shop ?? t.tourism ?? t.natural ?? t.leisure ?? t.highway ?? "").replace(/_/g, " "),
      hours: t.opening_hours, phone: t.phone ?? t["contact:phone"], website: t.website ?? t["contact:website"],
      addr: [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ") || undefined,
    });
  }
} catch (e) { console.warn(e.message); }
items.sort((a, b) => a.m - b.m);
await writeFile(new URL("../public/nearby.json", import.meta.url), JSON.stringify({ updatedAt: new Date().toISOString(), home, radius: RADIUS, items }));
console.log(`NEARBY ${items.length} items`);
for (const k of ["food", "bar", "cafe", "grocery", "essentials", "outdoors", "surf", "sights", "shops"]) {
  const g = items.filter((i) => i.kind === k);
  console.log(`== ${k} (${g.length}): ` + g.slice(0, 40).map((i) => `${i.name} [${i.m}m]`).join("; "));
}

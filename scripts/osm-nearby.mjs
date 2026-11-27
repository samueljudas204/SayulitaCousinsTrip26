// Geocodes the house address with OpenStreetMap Nominatim and pulls points of interest
// around it from Overpass. Writes public/nearby.json. Runs in GitHub Actions (open internet).
import { writeFile } from "node:fs/promises";

const UA = "SayulitaTripApp/1.0 (personal trip planner; github actions)";
const RADIUS = 1800; // meters: reaches the plaza and the south end of town from the north beach

// The house is near the corner of Av. del Palmar and C. Loma Linda (per Samuel, Nov 27, 2026).
// Corner taken from OSM street geometry: Av. del Palmar passes (20.87740,-105.43161) and
// Loma Linda (20.87678,-105.43123); Calle Chachalacas is one block south.
const HOUSE = { lat: 20.8773, lng: -105.4317, query: "Av. del Palmar & C. Loma Linda", match: "corner of Av. del Palmar and C. Loma Linda (from OSM streets)", exact: false };
async function geocode() { return HOUSE; }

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
  for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass-api.de/api/interpreter"]) {
    await new Promise((s) => setTimeout(s, 3000));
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
    if (/palmar trapiche/i.test(name)) continue; // permanently closed (Wanderlog, Nov 2026)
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
items = items.filter((i) => i.m <= RADIUS * 1.2); items.sort((a, b) => a.m - b.m);
if (items.length < 10) { console.warn(`NEARBY only ${items.length} items; keeping the saved copy`); process.exit(0); }
await writeFile(new URL("../public/nearby.json", import.meta.url), JSON.stringify({ updatedAt: new Date().toISOString(), home, radius: RADIUS, items }));
console.log(`NEARBY ${items.length} items`);
for (const k of ["food", "bar", "cafe", "grocery", "essentials", "outdoors", "surf", "sights", "shops"]) {
  const g = items.filter((i) => i.kind === k);
  console.log(`== ${k} (${g.length}): ` + g.slice(0, 40).map((i) => `${i.name} [${i.m}m]`).join("; "));
}

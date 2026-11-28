// Every bar, restaurant, cafe and taco stand in and around Sayulita from OpenStreetMap.
// Writes public/venues.json for the Bars and Food tabs. Runs in GitHub Actions (open internet).
import { writeFile } from "node:fs/promises";

const UA = "SayulitaTripApp/1.0 (personal trip planner; github actions)";
const PLAZA = { lat: 20.8689, lng: -105.4402 };
const RADIUS = 3500; // whole town plus the north beach and the road toward San Pancho

const q = `[out:json][timeout:90];(
  nwr["amenity"~"^(bar|pub|nightclub|biergarten|restaurant|fast_food|food_court|cafe|ice_cream)$"](around:${RADIUS},${PLAZA.lat},${PLAZA.lng});
  nwr["shop"~"^(bakery|coffee|pastry)$"]["name"](around:${RADIUS},${PLAZA.lat},${PLAZA.lng});
);out center tags;`;

async function overpass() {
  const hosts = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass-api.de/api/interpreter"];
  for (const host of hosts) {
    await new Promise((s) => setTimeout(s, 3000));
    try {
      const r = await fetch(host, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
      if (r.ok) return (await r.json()).elements;
      console.warn("overpass", host, r.status);
    } catch (e) { console.warn("overpass", host, e.message); }
  }
  throw new Error("Overpass unavailable");
}

const CLOSED = /palmar trapiche/i; // permanently closed
const pretty = (s) => s.replace(/;/g, ", ").replace(/_/g, " ");
let items = [];
try {
  const seen = new Set();
  for (const e of await overpass()) {
    const t = e.tags ?? {};
    const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    if (!t.name || lat == null || CLOSED.test(t.name)) continue;
    if (t["disused:amenity"] || t["was:amenity"]) continue;
    const a = t.amenity, s = t.shop;
    const kind = ["bar", "pub", "nightclub", "biergarten"].includes(a) ? "bar" : ["cafe", "ice_cream"].includes(a) || s ? "cafe" : "food";
    const key = t.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      id: `v-${e.type[0]}${e.id}`, kind, name: t.name, lat: +lat.toFixed(6), lng: +lng.toFixed(6),
      type: [pretty(a ?? s ?? ""), t.cuisine ? pretty(t.cuisine) : null].filter(Boolean).join(" · "),
      hours: t.opening_hours, phone: t.phone ?? t["contact:phone"], website: t.website ?? t["contact:website"] ?? t["contact:facebook"] ?? t["contact:instagram"],
      addr: [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ") || undefined,
      outdoor: t.outdoor_seating === "yes" || undefined, veg: /yes|only/.test(t["diet:vegetarian"] ?? t["diet:vegan"] ?? "") || undefined,
    });
  }
} catch (e) { console.warn(e.message); }
if (items.length < 20) { console.warn(`VENUES only ${items.length}; keeping the saved copy`); process.exit(0); }
await writeFile(new URL("../public/venues.json", import.meta.url), JSON.stringify({ updatedAt: new Date().toISOString(), radius: RADIUS, items }));
const c = items.reduce((m, i) => ((m[i.kind] = (m[i.kind] ?? 0) + 1), m), {});
console.log(`VENUES ${items.length}`, JSON.stringify(c));

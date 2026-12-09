// Pulls Google Places (New) details for every place in src/data.ts and discovers more
// bars and restaurants in Sayulita. Writes public/places-enriched.json, which the app
// reads at runtime. Run: GOOGLE_MAPS_KEY=... npm run enrich
// Cost control: one Text Search per place plus a few discovery searches and one photo
// lookup per place, about 80 calls per run. Run it weekly, and daily during the trip.
import { readFile, writeFile } from "node:fs/promises";

const KEY = process.env.GOOGLE_MAPS_KEY;
if (!KEY) { console.log("GOOGLE_MAPS_KEY not set; skipping Places enrichment."); process.exit(0); }

let CENTER = { latitude: 20.8689, longitude: -105.4404 };
try {
  const nb = JSON.parse(await readFile(new URL("../public/nearby.json", import.meta.url), "utf8"));
  if (nb.home?.lat) CENTER = { latitude: nb.home.lat, longitude: nb.home.lng };
} catch { /* no nearby.json */ }
const FIELDS = [
  "id", "displayName", "formattedAddress", "location", "rating", "userRatingCount", "priceLevel",
  "regularOpeningHours", "nationalPhoneNumber", "internationalPhoneNumber", "websiteUri", "googleMapsUri",
  "photos", "editorialSummary", "reservable", "liveMusic", "primaryType", "businessStatus",
].map((f) => "places." + f).join(",");

// Read place ids and queries straight from the TypeScript data file.
const src = await readFile(new URL("../src/data.ts", import.meta.url), "utf8");
const block = src.slice(src.indexOf("export const PLACES"), src.indexOf("export interface Excursion"));
const items = [...block.matchAll(/id: "([^"]+)", cat: "(\w+)"[^\n]*?gq: "([^"]+)"/g)].map((m) => ({ id: m[1], cat: m[2], gq: m[3] }));

let quotaHit = false; // stop calling Google once a daily cap is reached
async function search(textQuery, max = 1, radius = 6000) {
  if (quotaHit) throw new Error("skipped: daily quota reached");
  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify({ textQuery, maxResultCount: max, locationBias: { circle: { center: CENTER, radius } } }),
  });
  if (r.status === 429) { quotaHit = true; throw new Error("searchText 429: daily quota reached"); }
  if (!r.ok) throw new Error(`searchText ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  if (!globalThis.__logged) { globalThis.__logged = 1; console.log("search answer fields:", Object.keys(j.places?.[0] ?? {}).join(",")); }
  return j.places ?? [];
}

// Up to 3 photos per place (Place Details Photos: 1,000 free a month, then $7 per 1,000).
// Google asks apps to show the photographer's name, so it's kept with each photo.
let photoFails = 0;
// Text Search sometimes leaves photos out; then ask Place Details for them (Pro tier, 5,000 free a month).
async function photoRefs(p) {
  if (p.photos?.length || quotaHit) return p.photos ?? [];
  const r = await fetch(`https://places.googleapis.com/v1/places/${p.id}`, { headers: { "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": "photos" } });
  if (!r.ok) { if (photoFails++ < 3) console.warn("details photos", r.status, (await r.text()).slice(0, 200)); return []; }
  const j = await r.json();
  if (!j.photos && photoFails < 2) console.warn("details answer keys:", Object.keys(j).join(","), "| field mask header sent: photos");
  return j.photos ?? [];
}
async function photoList(p, max = 3) {
  const out = [];
  const refs = await photoRefs(p);
  for (const ph of refs.slice(0, max)) {
    if (quotaHit) break;
    const r = await fetch(`https://places.googleapis.com/v1/${ph.name}/media?maxWidthPx=800&skipHttpRedirect=true`, { headers: { "X-Goog-Api-Key": KEY } });
    if (!r.ok) { if (photoFails++ < 3) console.warn("photo", r.status, (await r.text()).slice(0, 160)); if (r.status === 429) quotaHit = true; continue; }
    const uri = (await r.json()).photoUri;
    if (uri) out.push({ url: uri, by: ph.authorAttributions?.[0]?.displayName, byUrl: ph.authorAttributions?.[0]?.uri });
  }
  if (!refs.length && photoFails++ < 3) console.warn("no photos for", p.displayName?.text);
  return out;
}

const near = (p) => Math.abs(p.location.latitude - CENTER.latitude) < 0.25 && Math.abs(p.location.longitude - CENTER.longitude) < 0.25;

async function shape(id, p, extra = {}) {
  return {
    id, placeId: p.id, name: p.displayName?.text, lat: p.location?.latitude, lng: p.location?.longitude,
    address: p.formattedAddress, rating: p.rating, ratingCount: p.userRatingCount, priceLevel: p.priceLevel,
    phone: p.internationalPhoneNumber ?? p.nationalPhoneNumber, website: p.websiteUri, mapsUri: p.googleMapsUri,
    hours: p.regularOpeningHours?.weekdayDescriptions, periods: p.regularOpeningHours?.periods,
    summary: p.editorialSummary?.text, reservable: p.reservable, liveMusic: p.liveMusic,
    closed: p.businessStatus && p.businessStatus !== "OPERATIONAL" ? p.businessStatus : undefined,
    ...(await (async () => { const ps = await photoList(p); return { photo: ps[0]?.url, photos: ps }; })()), ...extra,
  };
}

const places = [], seen = new Set();
for (const it of items) {
  try {
    const [p] = await search(it.gq);
    if (!p || !near(p)) { console.warn("no match:", it.gq); continue; }
    seen.add(p.id);
    places.push(await shape(it.id, p));
    console.log("ok", it.id, p.displayName?.text, p.rating ?? "");
  } catch (e) { console.warn("fail", it.gq, e.message); }
}

const discovered = [];
for (const [cat, q] of [["bar", "bars in Sayulita Nayarit"], ["bar", "cocktail bar Sayulita"], ["food", "restaurants in Sayulita Nayarit"], ["food", "tacos Sayulita"]]) {
  try {
    for (const p of await search(q, 20, 1500)) {
      if (seen.has(p.id) || !near(p) || (p.userRatingCount ?? 0) < 40 || (p.rating ?? 0) < 4.2) continue;
      seen.add(p.id);
      discovered.push(await shape("g-" + p.id.slice(-10), p, { cat, discovered: true }));
    }
  } catch (e) { console.warn("discover fail", q, e.message); }
}

// Keep anything a previous run found that this run couldn't refresh (quota, outage).
try {
  const prev = JSON.parse(await readFile(new URL("../public/places-enriched.json", import.meta.url), "utf8"));
  const have = new Set(places.map((p) => p.id));
  for (const p of prev.places ?? []) if (!have.has(p.id)) places.push(p);
  if (discovered.length < (prev.discovered ?? []).length / 2) { discovered.length = 0; discovered.push(...prev.discovered); }
} catch { /* first run */ }
if (quotaHit) console.warn("Google daily quota reached; kept the saved copy for the rest.");
if (!places.length) { console.warn("No Google data; keeping the saved copy"); process.exit(0); }
await writeFile(new URL("../public/places-enriched.json", import.meta.url), JSON.stringify({ updatedAt: new Date().toISOString(), places, discovered }, null, 0));
console.log(`wrote ${places.length} places, ${discovered.length} discovered, ${[...places, ...discovered].reduce((a, x) => a + (x.photos?.length ?? 0), 0)} photos`);

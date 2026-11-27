# Sayulita Trip

Phone web app for the Dec 15–24, 2026 Sayulita trip: map centered on Casa Gallo, walking trails and cart-friendly streets, live surf, bars (with crawl route), food, explore, and a plan-and-price tool.

- **Map:** MapLibre GL + OpenFreeMap (OpenStreetMap data, no key). Route layers highlight paths, dirt tracks, cart-friendly streets and the highway (no golf carts).
- **Surf:** Open-Meteo marine + wind forecasts (no key), with tides from sea-level height. Scores are a rule of thumb.
- **Places:** `scripts/enrich-places.mjs` pulls Google Places (New) details (hours, ratings, photos, phone, website) into `public/places-enriched.json` at build time, so the API key never ships to phones.
- **Offline:** installable PWA. Map tiles, forecasts and photos are cached as you browse.

## Run locally

```sh
npm install
npm run dev
GOOGLE_MAPS_KEY=... npm run enrich   # optional
```

## Deploy

GitHub Pages via `.github/workflows/deploy.yml` (Settings → Pages → Source: GitHub Actions). Add the repository secret `GOOGLE_MAPS_KEY` to enable Places details. The workflow refreshes Places weekly; switch the cron to daily during the trip.

## Data to confirm

- Casa Gallo's exact location (`HOME` in `src/data.ts` is estimated).
- Prices marked `est` in `src/data.ts`.

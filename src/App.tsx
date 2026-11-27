import { useEffect, useMemo, useState } from "react";
import { Sheet, snapHeights, isPhoneLayout, type Snap } from "./Sheet";
import MapView, { CAT_COLOR, type Layers, type Pin } from "./MapView";
import { PLACES, SURF, TRIP_DAYS, type Cat } from "./data";
import { dayLabel, store, todayInTrip, type Enriched, type FullPlace } from "./lib";
import { SurfPanel } from "./panels/Surf";
import { VenuePanel } from "./panels/Venues";
import { ExplorePanel } from "./panels/Explore";
import { PlanPanel } from "./panels/Plan";
import { PlaceDetail } from "./panels/Detail";
import { NearbyPanel, type NearbyItem } from "./panels/Nearby";
import { HikingPanel, type TrailWay, type TrailSpot } from "./panels/Hiking";
import { HIKES } from "./hikes";
import { HOME } from "./data";

type Mode = "nearby" | "hike" | "surf" | "bar" | "food" | "explore" | "plan";
const MODES: { id: Mode; label: string; color: string }[] = [
  { id: "nearby", label: "Nearby", color: "#e2462f" },
  { id: "hike", label: "Hiking", color: "#2e9a6a" },
  { id: "surf", label: "Surf", color: CAT_COLOR.surf },
  { id: "bar", label: "Bars", color: CAT_COLOR.bar },
  { id: "food", label: "Food", color: CAT_COLOR.food },
  { id: "explore", label: "Explore", color: CAT_COLOR.explore },
  { id: "plan", label: "Plan", color: "#0c7c74" },
];

export default function App() {
  const [mode, setMode] = useState<Mode>(() => store.get("mode", "nearby"));
  const [day, setDay] = useState(() => todayInTrip(TRIP_DAYS));
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Snap>("half");
  const [layers, setLayers] = useState<Layers>(() => store.get("layers", { walk: true, cart: true, track: true, highway: true }));
  const [showLayers, setShowLayers] = useState(false);
  const [enriched, setEnriched] = useState<Record<string, Enriched>>({});
  const [extra, setExtra] = useState<FullPlace[]>([]);
  const [nearby, setNearby] = useState<NearbyItem[]>([]);
  const [trails, setTrails] = useState<{ ways: TrailWay[]; spots: TrailSpot[] }>({ ways: [], spots: [] });
  useEffect(() => {
    fetch("./trails.json").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setTrails({ ways: j.ways ?? [], spots: j.spots ?? [] }); }).catch(() => {});
  }, []);
  const lines = useMemo<GeoJSON.FeatureCollection | null>(() => mode !== "hike" ? null : ({
    type: "FeatureCollection",
    features: trails.ways.map((w) => ({ type: "Feature", properties: { id: w.id, hw: w.hw }, geometry: { type: "LineString", coordinates: w.pts.map(([la, ln]) => [ln, la]) } })),
  }), [mode, trails]);
  const [homeInfo, setHomeInfo] = useState<{ match?: string; exact?: boolean } | null>(null);
  const [homeKey, setHomeKey] = useState("default");
  const [picking, setPicking] = useState(false);
  const setHome = (ll: { lat: number; lng: number }, save = true) => {
    HOME.lat = +ll.lat.toFixed(6); HOME.lng = +ll.lng.toFixed(6);
    if (save) store.set("home:v2", { lat: HOME.lat, lng: HOME.lng });
    setHomeKey(`${HOME.lat},${HOME.lng}`);
  };
  const [kinds, setKinds] = useState<string[]>(() => store.get("kinds", []));
  useEffect(() => { store.set("kinds", kinds); }, [kinds]);

  // House location and points of interest around it, written at build time by scripts/osm-nearby.mjs.
  useEffect(() => {
    fetch("./nearby.json").then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j) return;
      const mine = store.get<{ lat: number; lng: number } | null>("home:v2", null);
      if (mine) setHome(mine, false); else if (j.home?.lat) setHome(j.home, false);
      setHomeInfo(j.home ?? null);
      setNearby(j.items ?? []);
    }).catch(() => { /* not built yet */ });
  }, []);

  useEffect(() => { store.set("mode", mode); }, [mode]);
  useEffect(() => { store.set("layers", layers); }, [layers]);

  // Google Places details, written at build time by scripts/enrich-places.mjs (optional).
  useEffect(() => {
    fetch("./places-enriched.json").then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j) return;
      const map: Record<string, Enriched> = {};
      for (const e of j.places as Enriched[]) map[e.id] = e;
      setEnriched(map);
      setExtra((j.discovered as Enriched[] ?? []).map((e) => ({
        id: e.id, cat: e.cat as Cat, name: e.name ?? "", lat: e.lat!, lng: e.lng!, note: e.summary ?? "", e,
      })));
    }).catch(() => { /* no enrichment yet */ });
  }, []);

  const places: FullPlace[] = useMemo(() => [
    ...PLACES.map((p) => {
      const e = enriched[p.id];
      return e?.lat ? { ...p, lat: e.lat, lng: e.lng!, e } : { ...p, e };
    }),
    ...extra,
  ], [enriched, extra]);

  const pins: Pin[] = useMemo(() => {
    if (mode === "nearby") return nearby.filter((i) => !kinds.length || kinds.includes(i.kind)).map((i) => ({ id: i.id, name: i.name, lat: i.lat, lng: i.lng, cat: i.kind }));
    if (mode === "hike") return [
      ...HIKES.map((h) => ({ id: h.id, name: h.name, lat: h.lat, lng: h.lng, cat: "outdoors" })),
      ...trails.spots.map((s) => ({ id: s.id, name: s.name ?? s.kind, lat: s.lat, lng: s.lng, cat: "sights" })),
    ];
    if (mode === "surf") return [
      ...SURF.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, cat: "surf" })),
      ...places.filter((p) => p.cat === "surf").map((p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng, cat: "surf" })),
    ];
    const cat = mode === "plan" ? "explore" : mode;
    return places.filter((p) => p.cat === cat).map((p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng, cat: p.cat, n: mode === "bar" ? p.crawl : undefined }));
  }, [mode, places, nearby, kinds, homeKey, trails]);

  const crawl = null;

  const selPlace = places.find((p) => p.id === selected);
  const select = (id: string) => { setSelected((s) => (s === id ? null : id)); if (sheet === "closed" || sheet === "peek") setSheet("half"); };
  const bottomInset = isPhoneLayout() ? snapHeights()[sheet] : 0;

  // Bring the chosen place into view in the panel: details sit at the top, list cards scroll into view.
  useEffect(() => {
    if (!selected) return;
    const t = setTimeout(() => {
      const body = document.querySelector(".sheet-body") as HTMLElement | null; if (!body) return;
      if (body.querySelector(".detail")) body.scrollTo({ top: 0, behavior: "smooth" });
      else body.querySelector(".sel")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 60);
    return () => clearTimeout(t);
  }, [selected]);

  return (
    <div className={`app sheet-${sheet}`}>
      <header className="top">
        <div className="brand"><b>Sayulita</b><span>{dayLabel(day)}</span></div>
        <nav className="modes" role="tablist">
          {MODES.map((m) => (
            <button key={m.id} role="tab" aria-selected={mode === m.id} style={{ ["--c" as any]: m.color }}
              onClick={() => { setMode(m.id); setSelected(null); }}>{m.label}</button>
          ))}
        </nav>
      </header>

      <div className="mapwrap">
        <MapView pins={pins} selected={selected} onSelect={select} layers={layers} crawl={crawl} focus={mode + homeKey} homeKey={homeKey} lines={lines} bottomInset={bottomInset}
          onPick={picking ? (ll) => { setHome(ll); setPicking(false); } : null} />
        {picking ? <div className="pick-hint">Tap the map where the house is <button onClick={() => setPicking(false)}>Cancel</button></div> : null}
        <button className="layers-btn" onClick={() => setShowLayers((v) => !v)} aria-expanded={showLayers}>Routes</button>
        {showLayers && (
          <div className="layers-pop">
            <b>Show on map</b>
            {([
              ["cart", "Cart-friendly streets", "#14a3a0"],
              ["walk", "Walking paths & trails", "#1f8a4c"],
              ["track", "Dirt tracks (walk; carts with care)", "#a0662a"],
              ["highway", "Highway: no golf carts", "#e2462f"],
            ] as [keyof Layers, string, string][]).map(([k, label, c]) => (
              <label key={k}><input type="checkbox" checked={layers[k]} onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })} />
                <i style={{ background: c }} />{label}</label>
            ))}
            <small>From OpenStreetMap. Carts follow normal traffic rules and one-way streets.</small>
          </div>
        )}
      </div>

      <Sheet snap={sheet} setSnap={setSheet} label={`${mode} details`} title={MODES.find((m) => m.id === mode)!.label}>
          {selPlace && mode !== "surf" && mode !== "nearby" && mode !== "hike" && <PlaceDetail p={selPlace} day={day} onClose={() => setSelected(null)} />}
          {mode === "nearby" && <NearbyPanel onMoveHome={() => { setPicking(true); setSheet("closed"); }} onResetHome={() => { store.set("home:v2", null); window.location.reload(); }} items={nearby} kinds={kinds} setKinds={setKinds} selected={selected} onSelect={select} homeInfo={homeInfo} />}
          {mode === "hike" && <HikingPanel ways={trails.ways} spots={trails.spots} selected={selected} onSelect={select} />}
          {mode === "surf" && <SurfPanel day={day} setDay={setDay} selected={selected} onSelect={select} shops={places.filter((p) => p.cat === "surf")} />}
          {(mode === "bar" || mode === "food") && <VenuePanel cat={mode} day={day} setDay={setDay} places={places.filter((p) => p.cat === mode)} selected={selected} onSelect={select} />}
          {mode === "explore" && <ExplorePanel places={places.filter((p) => p.cat === "explore")} selected={selected} onSelect={select} />}
          {mode === "plan" && <PlanPanel />}
      </Sheet>
    </div>
  );
}

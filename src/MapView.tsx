import { useEffect, useRef } from "react";
import maplibregl, { type GeoJSONSource, type Map as MLMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { HOME } from "./data";
import { applyLookToMap, type Look } from "./looks";

export interface Pin { id: string; name: string; lat: number; lng: number; cat: string; n?: number }
export interface Layers { walk: boolean; cart: boolean; track: boolean; highway: boolean }

const STYLE = "https://tiles.openfreemap.org/styles/liberty";
export const CAT_COLOR: Record<string, string> = { surf: "#0b7fa6", bar: "#c2307a", food: "#c98a00", explore: "#6a4bc4", cafe: "#8a5a2b", grocery: "#6f8a1f", essentials: "#4a6fa5", outdoors: "#2e9a6a", sights: "#7d4fb8", shops: "#9a6a8a" };

// OpenMapTiles "transportation" classes. Hwy 200 is trunk/primary in OSM.
const ROUTE_LAYERS: { id: keyof Layers; filter: any; paint: any }[] = [
  { id: "cart", filter: ["in", ["get", "class"], ["literal", ["minor", "service", "tertiary", "secondary"]]], paint: { "line-color": "#14a3a0", "line-opacity": 0.55, "line-width": ["interpolate", ["linear"], ["zoom"], 13, 2, 17, 9] } },
  { id: "track", filter: ["==", ["get", "class"], "track"], paint: { "line-color": "#a0662a", "line-width": ["interpolate", ["linear"], ["zoom"], 13, 1.5, 17, 5], "line-dasharray": [2, 1.2] } },
  { id: "walk", filter: ["==", ["get", "class"], "path"], paint: { "line-color": "#1f8a4c", "line-width": ["interpolate", ["linear"], ["zoom"], 13, 1.5, 17, 4.5], "line-dasharray": [1, 1] } },
  { id: "highway", filter: ["in", ["get", "class"], ["literal", ["trunk", "primary", "motorway"]]], paint: { "line-color": "#e2462f", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 2, 17, 8], "line-opacity": 0.8 } },
];

export default function MapView(props: {
  pins: Pin[]; selected: string | null; onSelect: (id: string) => void;
  layers: Layers; crawl: [number, number][] | null; focus: string; homeKey?: string; lines?: GeoJSON.FeatureCollection | null; onPick?: ((ll: { lat: number; lng: number }) => void) | null; bottomInset?: number; look?: Look | null; onView?: (v: { lat: number; lng: number; zoom: number }) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const ready = useRef(false);
  const homeMarker = useRef<maplibregl.Marker | null>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const m = new maplibregl.Map({
      container: el.current!, style: STYLE, center: [HOME.lng, HOME.lat - 0.003], zoom: 15, attributionControl: { compact: true },
    });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
    m.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showUserLocation: true }), "top-right");
    m.addControl(new maplibregl.ScaleControl({ unit: "imperial" }), "bottom-left");

    const home = document.createElement("div");
    home.className = "home-pin";
    home.title = "Casa Gallo (location estimated)";
    home.innerHTML = latest.current.look?.hud ? `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="${latest.current.look.map!.routes.cart}" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="20" cy="20" r="5" fill="${latest.current.look.map!.routes.cart}"/><path d="M20 0v9M20 31v9M0 20h9M31 20h9" stroke="${latest.current.look.map!.routes.cart}" stroke-width="1.5"/></svg>` : latest.current.look?.id === "card" ? `<svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true"><rect x="7" y="7" width="16" height="16" transform="rotate(45 15 15)" fill="#0b0b0c" stroke="#c9a45c" stroke-width="1.6"/><circle cx="15" cy="15" r="3" fill="#c9a45c"/></svg>` : `<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 2 2 11h3v10h5v-6h4v6h5V11h3z" fill="#e2462f" stroke="#fff" stroke-width="1.6"/></svg>`;
    homeMarker.current = new maplibregl.Marker({ element: home }).setLngLat([HOME.lng, HOME.lat]).setPopup(new maplibregl.Popup({ offset: 16 }).setText(HOME.name)).addTo(m);

    let raf = 0;
    m.on("move", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const c = m.getCenter(); latest.current.onView?.({ lat: c.lat, lng: c.lng, zoom: m.getZoom() }); }); });
    m.on("load", () => {
      const firstSymbol = m.getStyle().layers.find((l) => l.type === "symbol")?.id;
      for (const r of ROUTE_LAYERS) {
        m.addLayer({ id: "rt-" + r.id, type: "line", source: "openmaptiles", "source-layer": "transportation", filter: r.filter, layout: { "line-cap": "round", "line-join": "round" }, paint: r.paint }, firstSymbol);
      }
      m.addSource("hikes", { type: "geojson", data: empty() });
      m.addLayer({ id: "hikes-casing", type: "line", source: "hikes", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": ["case", ["==", ["get", "id"], ""], 7, 7], "line-opacity": 0.9 } });
      m.addLayer({ id: "hikes", type: "line", source: "hikes", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["case", ["==", ["get", "hw"], "track"], "#a0662a", "#1f8a4c"], "line-width": 4 } });
      m.addLayer({ id: "hikes-sel", type: "line", source: "hikes", filter: ["==", ["get", "id"], ""], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#e2462f", "line-width": 6 } });
      m.on("click", "hikes", (e: any) => { if (latest.current.onPick) return; const f = e.features?.[0]; if (f) latest.current.onSelect(f.properties.id); });
      m.addSource("crawl", { type: "geojson", data: empty() });
      m.addLayer({ id: "crawl", type: "line", source: "crawl", paint: { "line-color": "#c2307a", "line-width": 3, "line-dasharray": [2, 1.5] } });
      m.addSource("pins", { type: "geojson", data: empty() });
      m.addLayer({ id: "pins-sel", type: "circle", source: "pins", filter: ["==", ["get", "id"], ""], paint: { "circle-radius": 17, "circle-color": "#ffffff", "circle-stroke-color": "#14231f", "circle-stroke-width": 3 } });
      m.addLayer({ id: "pins", type: "circle", source: "pins", paint: { "circle-radius": ["case", ["has", "n"], 12, 9], "circle-color": ["get", "color"], "circle-stroke-color": "#ffffff", "circle-stroke-width": 2 } });
      m.addLayer({ id: "pins-num", type: "symbol", source: "pins", filter: ["has", "n"], layout: { "text-field": ["to-string", ["get", "n"]], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-allow-overlap": true }, paint: { "text-color": "#ffffff" } });
      m.addLayer({ id: "pins-label", type: "symbol", source: "pins", minzoom: 14, layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-offset": [0, 1.3], "text-anchor": "top", "text-optional": true }, paint: { "text-color": "#14231f", "text-halo-color": "#ffffff", "text-halo-width": 1.5 } });
      const pick = (e: any) => { if (latest.current.onPick) return; const f = e.features?.[0]; if (f) latest.current.onSelect(f.properties.id); };
      m.on("click", (e) => { const cb = latest.current.onPick; if (cb) cb({ lat: e.lngLat.lat, lng: e.lngLat.lng }); });
      m.on("click", "pins", pick);
      m.on("mouseenter", "pins", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "pins", () => (m.getCanvas().style.cursor = ""));
      applyLookToMap(m, latest.current.look ?? null);
      ready.current = true;
      sync();
    });
    return () => { m.remove(); map.current = null; ready.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function sync() {
    const m = map.current; if (!m || !ready.current) return;
    const p = latest.current;
    (m.getSource("pins") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: p.pins.map((x) => ({ type: "Feature", geometry: { type: "Point", coordinates: [x.lng, x.lat] }, properties: { id: x.id, name: x.name, color: CAT_COLOR[x.cat] ?? "#555", ...(x.n ? { n: x.n } : {}) } })),
    });
    (m.getSource("crawl") as GeoJSONSource).setData(p.crawl ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: p.crawl.map(([la, ln]) => [ln, la]) } } : empty());
    m.setFilter("pins-sel", ["==", ["get", "id"], p.selected ?? ""]);
    (m.getSource("hikes") as GeoJSONSource).setData(p.lines ?? empty());
    m.setFilter("hikes-sel", ["==", ["get", "id"], p.selected ?? ""]);
    for (const r of ROUTE_LAYERS) m.setLayoutProperty("rt-" + r.id, "visibility", p.layers[r.id] ? "visible" : "none");
  }

  useEffect(sync, [props.pins, props.selected, props.layers, props.crawl, props.lines]);
  useEffect(() => { homeMarker.current?.setLngLat([HOME.lng, HOME.lat]); }, [props.homeKey]);

  // fly to the selection
  useEffect(() => {
    const m = map.current; if (!m || !props.selected) return;
    const p = props.pins.find((x) => x.id === props.selected);
    const inset = props.bottomInset ?? 0;
    if (p) { m.easeTo({ center: [p.lng, p.lat], zoom: Math.max(m.getZoom(), 15), offset: [0, -inset / 2], duration: 600 }); return; }
    const f = props.lines?.features.find((x) => x.properties?.id === props.selected);
    if (f && f.geometry.type === "LineString") {
      const c = f.geometry.coordinates as [number, number][];
      const b = new maplibregl.LngLatBounds(c[0], c[0]); c.forEach((x) => b.extend(x));
      m.fitBounds(b, { padding: { top: 60, left: 50, right: 60, bottom: 60 + inset }, maxZoom: 16.5, duration: 600 });
    }
  }, [props.selected]);

  // frame the current set of pins when the mode changes
  useEffect(() => {
    const m = map.current; if (!m) return;
    const fit = () => {
      const pts = [...props.pins.map((p) => [p.lng, p.lat] as [number, number]), [HOME.lng, HOME.lat] as [number, number]];
      if (!pts.length) return;
      const b = new maplibregl.LngLatBounds(pts[0], pts[0]);
      pts.forEach((p) => b.extend(p));
      m.fitBounds(b, { padding: { top: 70, bottom: 60 + (latest.current.bottomInset ?? 0), left: 40, right: 60 }, maxZoom: 16.5, duration: 700 });
    };
    if (ready.current) fit(); else m.once("load", fit);
  }, [props.focus]);

  useEffect(() => { const c = map.current?.getCanvas(); if (c) c.style.cursor = props.onPick ? "crosshair" : ""; }, [props.onPick]);
  return <div ref={el} className="map" />;
}

function empty(): GeoJSON.FeatureCollection { return { type: "FeatureCollection", features: [] }; }

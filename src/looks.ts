// Preview looks for the redesign. Pick one with ?look=ops | card | recon (remembered on this
// device), and ?look=default to go back. The default look is unchanged.
import type { Map as MLMap } from "maplibre-gl";

export type LookId = "default" | "ops" | "card" | "recon";

export interface MapPalette {
  bg: string; land: string; park: string; water: string; waterLine: string; building: string;
  road: string; roadMajor: string; roadCase: string; rail: string; boundary: string;
  label: string; labelHalo: string; poiLabel: string;
  routes: { cart: string; walk: string; track: string; highway: string };
}
export interface Look {
  id: LookId; name: string; codename: string; hud: boolean; grid?: string; scan?: boolean;
  themeColor: string; map?: MapPalette; fonts?: string;
}

export const LOOKS: Record<Exclude<LookId, "default">, Look> = {
  ops: {
    id: "ops", name: "Mission Control", codename: "OPS", hud: true, grid: "rgba(63,240,208,.07)", themeColor: "#070b0f",
    fonts: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Inter:wght@400;600;800&display=swap",
    map: {
      bg: "#081016", land: "#0a141b", park: "#0c1d1c", water: "#03080d", waterLine: "#0b2a33", building: "#122029",
      road: "#1b2f38", roadMajor: "#2b6f73", roadCase: "#081016", rail: "#24343c", boundary: "#2b4752",
      label: "#9fb7c2", labelHalo: "#05090c", poiLabel: "#6f8a96",
      routes: { cart: "#3ff0d0", walk: "#7cff9b", track: "#ffb02e", highway: "#ff4d4d" },
    },
  },
  card: {
    id: "card", name: "Black Card", codename: "PRIVATE", hud: false, themeColor: "#0b0b0c",
    fonts: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600&display=swap",
    map: {
      bg: "#121212", land: "#151515", park: "#18190f", water: "#0b1216", waterLine: "#1d2a30", building: "#1d1c1a",
      road: "#2a2722", roadMajor: "#6f5a33", roadCase: "#111", rail: "#2a2a2a", boundary: "#3a342a",
      label: "#cfc6b4", labelHalo: "#0d0d0d", poiLabel: "#8f8676",
      routes: { cart: "#c9a45c", walk: "#e8dcc0", track: "#9a7b45", highway: "#b0413a" },
    },
  },
  recon: {
    id: "recon", name: "Night Recon", codename: "RECON", hud: true, scan: true, grid: "rgba(125,255,138,.06)", themeColor: "#050805",
    fonts: "https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Barlow+Condensed:wght@500;600;700&display=swap",
    map: {
      bg: "#050905", land: "#070d07", park: "#0b170b", water: "#020502", waterLine: "#1f4d24", building: "#0f1d10",
      road: "#183a1b", roadMajor: "#3f9a47", roadCase: "#050905", rail: "#183a1b", boundary: "#2a5a2e",
      label: "#8fe69a", labelHalo: "#020402", poiLabel: "#4f9a58",
      routes: { cart: "#7dff8a", walk: "#d6ff7d", track: "#ffc24a", highway: "#ff5a3c" },
    },
  },
};

export function currentLook(): Look | null {
  let id: string | null = null;
  try {
    const q = new URLSearchParams(location.search).get("look");
    if (q) { localStorage.setItem("sayu:look", q); id = q; } else id = localStorage.getItem("sayu:look");
  } catch { /* storage blocked */ }
  return id && id in LOOKS ? LOOKS[id as keyof typeof LOOKS] : null;
}

export function applyLookToPage(look: Look | null) {
  if (!look) return;
  document.documentElement.dataset.look = look.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", look.themeColor);
  if (look.fonts) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = look.fonts; document.head.appendChild(l); }
}

/** Recolor the OpenFreeMap "liberty" style to the look's palette, layer by layer. */
export function applyLookToMap(m: MLMap, look: Look | null) {
  if (!look?.map) return;
  const P = look.map;
  const set = (id: string, k: string, v: unknown) => { try { m.setPaintProperty(id, k, v as any); } catch { /* not this layer type */ } };
  for (const l of m.getStyle().layers) {
    const id = l.id, sl = ((l as any)["source-layer"] ?? "") as string;
    if (id.startsWith("rt-") || ["hikes", "hikes-casing", "hikes-sel", "crawl", "pins", "pins-sel", "pins-num", "pins-label"].includes(id)) continue;
    if (l.type === "background") set(id, "background-color", P.bg);
    else if (l.type === "fill") {
      const c = sl === "water" ? P.water : sl === "building" ? P.building : /park|wood|grass|forest|landcover|scrub|wetland/.test(id + sl) ? P.park : P.land;
      set(id, "fill-color", c); set(id, "fill-outline-color", c); set(id, "fill-pattern", undefined);
      if (sl === "building") set(id, "fill-opacity", 0.9);
    } else if (l.type === "fill-extrusion") { set(id, "fill-extrusion-color", P.building); set(id, "fill-extrusion-opacity", 0.6); }
    else if (l.type === "line") {
      if (sl === "waterway" || sl === "water") set(id, "line-color", P.waterLine);
      else if (sl === "boundary") set(id, "line-color", P.boundary);
      else if (/rail|transit/.test(id)) set(id, "line-color", P.rail);
      else if (sl === "transportation" || /road|highway|bridge|tunnel|path|street/.test(id)) {
        set(id, "line-color", /casing/.test(id) ? P.roadCase : /motorway|trunk|primary/.test(id) ? P.roadMajor : P.road);
      } else set(id, "line-color", P.road);
    } else if (l.type === "symbol") {
      set(id, "text-color", /poi/.test(id) ? P.poiLabel : P.label);
      set(id, "text-halo-color", P.labelHalo);
      if (/poi/.test(id)) set(id, "icon-opacity", 0.35);
    } else if (l.type === "hillshade") set(id, "hillshade-shadow-color", P.bg);
  }
  for (const [k, c] of Object.entries(P.routes)) set("rt-" + k, "line-color", c);
  set("pins", "circle-stroke-color", P.bg);
  set("pins-label", "text-color", P.label); set("pins-label", "text-halo-color", P.labelHalo);
  set("pins-sel", "circle-color", P.bg); set("pins-sel", "circle-stroke-color", P.routes.cart);
  set("hikes-casing", "line-color", P.bg);
}

import { useEffect, useState } from "react";
import { HOME } from "./data";
import { km, sayuNow } from "./lib";
import type { Look } from "./looks";

const fmt = (v: number, p: string, n: string) => `${Math.abs(v).toFixed(4)}°${v >= 0 ? p : n}`;

/** Decorative heads-up display over the map: grid, corner brackets, reticle and a live readout. */
export function Hud({ look, view }: { look: Look; view: { lat: number; lng: number; zoom: number } | null }) {
  const [now, setNow] = useState(sayuNow());
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const t = setInterval(() => setNow(sayuNow()), 15000);
    const on = () => setOnline(navigator.onLine);
    addEventListener("online", on); addEventListener("offline", on);
    return () => { clearInterval(t); removeEventListener("online", on); removeEventListener("offline", on); };
  }, []);
  const hh = String(Math.floor(now.minutes / 60)).padStart(2, "0"), mm = String(now.minutes % 60).padStart(2, "0");
  const c = view ?? { lat: HOME.lat, lng: HOME.lng, zoom: 15 };
  const d = km(HOME, c);
  return (
    <div className={`hud${look.scan ? " scan" : ""}`} aria-hidden="true" style={look.grid ? { ["--grid" as any]: look.grid } : undefined}>
      <i className="hud-c tl" /><i className="hud-c tr" /><i className="hud-c bl" /><i className="hud-c br" />
      <div className="hud-reticle"><span /></div>
      <div className="hud-read">
        <span>{fmt(c.lat, "N", "S")} {fmt(c.lng, "E", "W")}</span>
        <span>Z{c.zoom.toFixed(1)} · {d < 1 ? `${Math.round(d * 1000)} M` : `${d.toFixed(1)} KM`} FROM BASE</span>
        <span><b className={online ? "ok" : "no"}>●</b> {online ? "LINK" : "OFFLINE"} · {hh}:{mm} LOCAL</span>
      </div>
    </div>
  );
}

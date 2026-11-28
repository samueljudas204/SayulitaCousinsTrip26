import { AddToDay } from "./AddToDay";
import { HIKES, SAFETY } from "../hikes";
import { HOME } from "../data";
import { dayLabel, gmapsDir, km, store, sunTimes, todayInTrip } from "../lib";
import { TRIP_DAYS } from "../data";
import { tideTurns, type Forecast } from "../surf";

export interface TrailWay { id: string; name: string | null; hw: string; surface: string | null; sac: string | null; pts: [number, number][]; m: number; up: number | null; down: number | null; top: number | null; fromHome: number }
export interface TrailSpot { id: string; name: string | null; kind: string; ele: number | null; lat: number; lng: number; fromHome: number }

const fmtDist = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
const HW: Record<string, string> = { path: "Trail", track: "Dirt track", footway: "Footpath", steps: "Steps", bridleway: "Horse trail" };

export function HikingPanel({ ways, spots, selected, onSelect }: { ways: TrailWay[]; spots: TrailSpot[]; selected: string | null; onSelect: (id: string) => void }) {
  const fc = store.get<Forecast | null>("forecast", null);
  const today = todayInTrip(TRIP_DAYS);
  const turns = fc ? tideTurns(fc.tide, new Date().toISOString().slice(0, 10)) : [];
  const hikes = [...HIKES].sort((a, b) => km(HOME, a) - km(HOME, b));
  const named = ways.filter((w) => w.name);
  const unnamed = ways.filter((w) => !w.name && w.m > 400).slice(0, 15);
  return (
    <div className="panel">
      <div className="note small">
        <b>Hikes from the house</b>
        <span>Sunset on {dayLabel(today)} is about {sunTimes(today).set}. {turns.length ? `Today's tides: ${turns.map((t) => `${t.kind.toLowerCase()} ${t.time}`).join(", ")}.` : "Open the Surf tab once to load tide times."}</span>
      </div>
      <h4>Hike guide</h4>
      <div className="cards">
        {hikes.map((h) => (
          <article key={h.id} className={`card${selected === h.id ? " sel" : ""}`} style={{ ["--c" as any]: "var(--k-outdoors)" }} onClick={() => onSelect(h.id)}>
            <div className="card-top"><div className="card-main">
              <h3>{h.name}</h3>
              <div className="meta"><b>{h.km} km</b><span>{h.hours}</span>{h.gain != null ? <span>↑ {h.gain} m</span> : null}<span>{h.kind}</span></div>
              <div className="meta"><span>Start: {h.start} · {fmtDist(km(HOME, h) * 1000 * 1.3)} from the house</span></div>
            </div><span className={`lvl lvl-${h.level.toLowerCase()}`}>{h.level}</span></div>
            <p>{h.highlights}</p>
            <p className="muted small">{h.how}</p>
            {h.warn ? <p className="warn small">{h.warn}</p> : null}
            <div className="chips">{h.tide ? <span className="chip">Tide matters</span> : null}{h.guide ? <span className="chip">Guide advised</span> : null}<span className="chip">Source: {h.src}</span></div>
            <div className="links" onClick={(e) => e.stopPropagation()}><a href={gmapsDir(h)} target="_blank" rel="noopener">Directions to start</a><AddToDay place={{ id: h.id, name: h.name, lat: h.lat, lng: h.lng, cat: "outdoors" }} /></div>
          </article>
        ))}
      </div>
      {ways.length ? (
        <>
          <h4>Mapped trails near the house</h4>
          <p className="muted small">From OpenStreetMap, nearest first. Tap one to see it on the map. Elevation is from a terrain model, so treat it as approximate.</p>
          <div className="cards">
            {[...named, ...unnamed].map((w) => (
              <article key={w.id} className={`card${selected === w.id ? " sel" : ""}`} style={{ ["--c" as any]: w.hw === "track" ? "#a0662a" : "var(--k-outdoors)" }} onClick={() => onSelect(w.id)}>
                <h3>{w.name ?? `Unnamed ${(HW[w.hw] ?? w.hw).toLowerCase()}`}</h3>
                <div className="meta"><b>{fmtDist(w.m)}</b>{w.up != null ? <span>↑ {w.up} m ↓ {w.down} m</span> : null}{w.top != null ? <span>top {w.top} m</span> : null}<span>{HW[w.hw] ?? w.hw}{w.surface ? `, ${w.surface}` : ""}</span></div>
                <div className="meta"><span>{fmtDist(w.fromHome)} from the house</span></div>
              </article>
            ))}
          </div>
        </>
      ) : <p className="muted small">Mapped trail lines load with the next build.</p>}
      {spots.length ? (
        <>
          <h4>Viewpoints, peaks & beaches</h4>
          <div className="cards">
            {spots.sort((a, b) => a.fromHome - b.fromHome).slice(0, 20).map((s) => (
              <article key={s.id} className={`card${selected === s.id ? " sel" : ""}`} style={{ ["--c" as any]: "var(--k-outdoors)" }} onClick={() => onSelect(s.id)}>
                <h3>{s.name ?? (s.kind === "viewpoint" ? "Viewpoint" : s.kind)}</h3>
                <div className="meta"><span>{s.kind}</span>{s.ele ? <span>{s.ele} m</span> : null}<span>{fmtDist(s.fromHome)} from the house</span></div>
              </article>
            ))}
          </div>
        </>
      ) : null}
      <h4>Before you go</h4>
      <ul className="safety">{SAFETY.map((s) => <li key={s}>{s}</li>)}</ul>
    </div>
  );
}

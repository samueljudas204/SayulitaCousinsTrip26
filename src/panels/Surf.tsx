import { useEffect, useState } from "react";
import { SURF } from "../data";
import { dayLabel, fmtMin, sayuNow, store, sunTimes, travelFrom, type FullPlace } from "../lib";
import { compass, fetchForecast, hoursFor, score, scoreLabel, tideAt, tideTurns, windKind, type Forecast, type SpotForecast } from "../surf";
import { DayPicker, PlaceCard } from "./common";

export function SurfPanel({ day, setDay, selected, onSelect, shops }: {
  day: string; setDay: (d: string) => void; selected: string | null; onSelect: (id: string) => void; shops: FullPlace[];
}) {
  const [fc, setFc] = useState<Forecast | null>(() => store.get<Forecast | null>("forecast", null));
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const load = () => {
    setLoading(true); setErr(null);
    fetchForecast().then((f) => { setFc(f); store.set("forecast", f); })
      .catch((e) => setErr(String(e.message ?? e))).finally(() => setLoading(false));
  };
  useEffect(() => { if (!fc || Date.now() - fc.fetchedAt > 3 * 3600e3) load(); }, []);

  const sun = sunTimes(day);
  const hasDay = !!fc?.spots[0].hours.some((h) => h.time.startsWith(day));
  const viewDay = hasDay ? day : fc?.spots[0].hours.find((h) => +h.time.slice(11, 13) >= 6)?.time.slice(0, 10) ?? day;
  const turns = fc ? tideTurns(fc.tide, viewDay) : [];
  const now = sayuNow();

  return (
    <div className="panel">
      <DayPicker day={day} setDay={setDay} />
      <div className="sunrow">
        <div><small>Sunrise</small><b>{sun.rise}</b></div>
        <div><small>Sunset</small><b>{sun.set}</b></div>
        {turns.map((t, i) => <div key={i}><small>{t.kind} tide{viewDay !== day ? ` ${dayLabel(viewDay).split(" ").slice(1).join(" ")}` : ""}</small><b>{fmtMin(+t.time.slice(0, 2) * 60 + +t.time.slice(3))}</b></div>)}
      </div>
      {fc ? <TideChart fc={fc} iso={viewDay} /> : null}
      <div className="note small">
        {loading ? "Loading live forecast…" : err ? `Couldn't load the forecast (${err}). Showing the last saved one.` : fc ? `Live forecast from Open-Meteo, updated ${new Date(fc.fetchedAt).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}.` : ""}
        {fc && !hasDay ? ` Forecasts reach about 7 days ahead, so tides and scores show ${dayLabel(viewDay)} until ${dayLabel(day)} is in range.` : ""}
        {" "}<button className="linkbtn" onClick={load}>Refresh</button>
        <div className="muted">Scores are a rule of thumb from swell size, period, direction and wind. Water is ~75–79 °F.</div>
      </div>
      <h4>Breaks</h4>
      <div className="cards">
        {SURF.map((s) => {
          const sf = fc?.spots.find((x) => x.spot.id === s.id);
          return <SpotCard key={s.id} sf={sf} spot={s} iso={viewDay} nowH={viewDay === now.iso ? Math.floor(now.minutes / 60) : null}
            fc={fc} selected={selected === s.id} onSelect={onSelect} />;
        })}
      </div>
      <h4>Boards & lessons</h4>
      <div className="cards">{shops.map((p) => <PlaceCard key={p.id} p={p} selected={selected === p.id} onSelect={onSelect} />)}</div>
    </div>
  );
}

function SpotCard({ sf, spot, iso, nowH, fc, selected, onSelect }: {
  sf?: SpotForecast; spot: typeof SURF[number]; iso: string; nowH: number | null; fc: Forecast | null; selected: boolean; onSelect: (id: string) => void;
}) {
  const hrs = sf ? hoursFor(sf, iso, 6, 18) : [];
  const scored = hrs.map((h) => ({ h, s: score(spot, h) }));
  const best = scored.reduce<typeof scored[number] | null>((a, b) => (!a || b.s > a.s ? b : a), null);
  const cur = nowH != null ? scored.find((x) => +x.h.time.slice(11, 13) === nowH) : null;
  const show = cur ?? best;
  return (
    <article className={`card${selected ? " sel" : ""}`} style={{ ["--c" as any]: "var(--surf)" }} onClick={() => onSelect(spot.id)}>
      <div className="card-top">
        <div className="card-main">
          <h3>{spot.name}</h3>
          <div className="meta"><span>{spot.level}</span><span>{travelFrom(spot)}</span></div>
        </div>
        {show ? <div className={`score s${Math.floor(show.s)}`}><b>{scoreLabel(show.s)}</b><small>{cur ? "now" : "best"}</small></div> : null}
      </div>
      {show ? (
        <div className="surfnums">
          <span><b>{show.h.swellFt.toFixed(1)} ft</b> @ {Math.round(show.h.period)}s {compass(show.h.swellDir)}</span>
          <span>Wind <b>{Math.round(show.h.windMph)} mph</b> {compass(show.h.windDir)} · {windKind(spot, show.h.windDir, show.h.windMph)}</span>
          {fc && tideAt(fc.tide, iso, +show.h.time.slice(11, 13)) ? <span>Tide {tideAt(fc.tide, iso, +show.h.time.slice(11, 13))!.level}, {tideAt(fc.tide, iso, +show.h.time.slice(11, 13))!.rising ? "rising" : "falling"} (best: {spot.bestTide})</span> : null}
        </div>
      ) : <p className="muted small">Forecast not loaded yet.</p>}
      {scored.length ? (
        <div className="hourly" aria-label="Hourly surf score, 6 AM to 6 PM">
          {scored.map(({ h, s }) => (
            <div key={h.time} className={`hr s${Math.floor(s)}${best && h.time === best.h.time ? " best" : ""}`} title={`${h.time.slice(11)} · ${scoreLabel(s)} · ${h.swellFt.toFixed(1)} ft · wind ${Math.round(h.windMph)} mph`}>
              <i style={{ height: `${12 + s * 7}px` }} /><small>{((+h.time.slice(11, 13) + 11) % 12) + 1}</small>
            </div>
          ))}
        </div>
      ) : null}
      <p>{spot.wave}. {spot.note}</p>
    </article>
  );
}

function TideChart({ fc, iso }: { fc: Forecast; iso: string }) {
  const pts = fc.tide.filter((t) => t.time.startsWith(iso));
  if (pts.length < 12) return null;
  const all = fc.tide.map((t) => t.h), min = Math.min(...all), max = Math.max(...all);
  const W = 320, H = 64, x = (i: number) => (i / 23) * W, y = (v: number) => H - 8 - ((v - min) / (max - min || 1)) * (H - 16);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.h).toFixed(1)}`).join(" ");
  return (
    <svg className="tide" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Tide height through the day">
      <path d={`${d} L${W} ${H} L0 ${H} Z`} fill="var(--sea)" />
      <path d={d} fill="none" stroke="var(--surf)" strokeWidth="2" />
      {[6, 12, 18].map((h) => <g key={h}><line x1={x(h)} x2={x(h)} y1={0} y2={H} stroke="var(--line)" /><text x={x(h) + 3} y={11} fontSize="9" fill="var(--muted)">{h === 12 ? "noon" : h === 6 ? "6 AM" : "6 PM"}</text></g>)}
    </svg>
  );
}

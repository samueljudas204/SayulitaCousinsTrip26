import { TRIP_DAYS } from "../data";
import { AddToDay } from "./AddToDay";
import { Gallery } from "./Gallery";
export const pics = (p: FullPlace) => p.e?.photos?.length ? p.e.photos : p.e?.photo ? [{ url: p.e.photo }] : [];
import { dayLabel, gmapsDir, openState, PRICE, travelFrom, type FullPlace } from "../lib";

export function DayPicker({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  return (
    <div className="days-row" role="group" aria-label="Trip day">
      {TRIP_DAYS.map((d) => (
        <button key={d} aria-pressed={d === day} onClick={() => setDay(d)}>
          <small>{dayLabel(d).split(" ")[0]}</small>{d.slice(8)}
        </button>
      ))}
    </div>
  );
}

export function Stars({ r, n }: { r?: number; n?: number }) {
  if (!r) return null;
  return <span className="stars" title={`${r} from ${n ?? "?"} Google reviews`}>★ {r.toFixed(1)}{n ? <small> ({n.toLocaleString()})</small> : null}</span>;
}

export function OpenBadge({ p }: { p: FullPlace }) {
  if (p.e?.closed) return <span className="badge no">{p.e.closed === "CLOSED_TEMPORARILY" ? "Temporarily closed" : "Closed"}</span>;
  const s = openState(p.e?.periods);
  if (!s) return null;
  return <span className={`badge ${s.open ? "ok" : "no"}`}>{s.label}</span>;
}

export function PlaceCard({ p, selected, onSelect, extra, num }: { p: FullPlace; selected: boolean; onSelect: (id: string) => void; extra?: React.ReactNode; num?: number }) {
  const price = p.e?.priceLevel ? PRICE[p.e.priceLevel] : p.price;
  return (
    <article className={`card${selected ? " sel" : ""}`} style={{ ["--c" as any]: `var(--${p.cat})` }} onClick={() => onSelect(p.id)}>
      <div className="card-top">
        {num ? <span className="num">{num}</span> : null}
        <div className="card-main">
          <h3>{p.name}{p.e?.discovered ? <span className="tag">via Google</span> : null}{p.pick && p.osm ? <span className="tag">pick</span> : null}</h3>
          <div className="meta">
            <Stars r={p.e?.rating} n={p.e?.ratingCount} />
            {price ? <b>{price}</b> : null}
            <span>{travelFrom(p)}</span>
          </div>
          <div className="meta"><OpenBadge p={p} />{p.addr || p.type ? <span>{p.addr ?? p.type}</span> : null}</div>
        </div>
      </div>
      {pics(p).length ? <Gallery photos={pics(p)} name={p.name} /> : null}
      {p.note ? <p>{p.note}</p> : null}
      {extra}
      <div className="links" onClick={(e) => e.stopPropagation()}>
        <a href={gmapsDir(p)} target="_blank" rel="noopener">Directions</a>
        {p.e?.mapsUri ? <a href={p.e.mapsUri} target="_blank" rel="noopener">{pics(p).length ? "Google Maps" : "Photos & reviews"}</a> : null}
        <AddToDay place={{ id: p.id, name: p.name, lat: p.lat, lng: p.lng, cat: p.cat }} />
      </div>
    </article>
  );
}

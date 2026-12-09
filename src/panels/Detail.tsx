import { dowOf, gmapsDir, PRICE, travelFrom, type FullPlace } from "../lib";
import { OpenBadge, pics, Stars } from "./common";
import { Gallery } from "./Gallery";
import { AddToDay } from "./AddToDay";

export function PlaceDetail({ p, day, onClose }: { p: FullPlace; day: string; onClose: () => void }) {
  const e = p.e;
  const dow = dowOf(day);
  // Google lists weekdayDescriptions Monday first
  const todayIdx = (dow + 6) % 7;
  return (
    <div className="detail" style={{ ["--c" as any]: `var(--${p.cat})` }}>
      <Gallery photos={pics(p)} name={p.name} big />
      <div className="detail-head">
        <h2>{p.name}</h2>
        <button className="x" onClick={onClose} aria-label="Close details">×</button>
      </div>
      <div className="meta">
        <Stars r={e?.rating} n={e?.ratingCount} />
        {e?.priceLevel ? <b>{PRICE[e.priceLevel]}</b> : p.price ? <b>{p.price}</b> : null}
        <OpenBadge p={p} />
      </div>
      <div className="meta"><span>{travelFrom(p)}</span></div>
      {e?.summary ? <p>{e.summary}</p> : null}
      {p.note ? <p>{p.note}</p> : null}
      {p.nights ? <p className="muted">Music nights: {Object.entries(p.nights).map(([d, v]) => `${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][+d]} ${v}`).join(" · ")}</p> : null}
      {e?.address || p.addr ? <p className="muted">{e?.address ?? p.addr}</p> : null}
      {e?.hours?.length ? (
        <ul className="hours">{e.hours.map((h, i) => <li key={i} className={i === todayIdx ? "today" : ""}>{h}</li>)}</ul>
      ) : p.hours ? <p className="muted">Hours: {p.hours}</p> : null}
      <div className="actions">
        <a className="btn primary" href={gmapsDir(p)} target="_blank" rel="noopener">Directions</a>
        {e?.phone ? <a className="btn" href={`tel:${e.phone.replace(/\s/g, "")}`}>{e.phone}</a> : null}
        {e?.website ? <a className="btn" href={e.website} target="_blank" rel="noopener">Website</a> : null}
        {e?.mapsUri ? <a className="btn" href={e.mapsUri} target="_blank" rel="noopener">Reviews</a> : <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + " Sayulita")}`} target="_blank" rel="noopener">Reviews</a>}
      </div>
      <div className="links"><AddToDay place={{ id: p.id, name: p.name, lat: p.lat, lng: p.lng, cat: p.cat }} /></div>
      {!e || e.osm ? <p className="muted small">{e?.osm ? "Listing from OpenStreetMap. " : ""}Ratings and photos appear once Google Places is connected; "Reviews" opens Google Maps meanwhile.</p> : null}
    </div>
  );
}

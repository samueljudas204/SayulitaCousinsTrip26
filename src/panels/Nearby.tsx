import { AddToDay } from "./AddToDay";
import { useState } from "react";
import { gmapsDir, km } from "../lib";
import { HOME } from "../data";

export interface NearbyItem { id: string; kind: string; name: string; lat: number; lng: number; m: number; type?: string; hours?: string; phone?: string; website?: string; addr?: string }
export const KINDS: { id: string; label: string }[] = [
  { id: "food", label: "Food" }, { id: "cafe", label: "Cafés" }, { id: "bar", label: "Bars" }, { id: "grocery", label: "Groceries & drinks" },
  { id: "essentials", label: "ATMs, pharmacy & more" }, { id: "outdoors", label: "Beaches & trails" }, { id: "surf", label: "Surf & dive" },
  { id: "sights", label: "Sights" }, { id: "shops", label: "Shops" },
];

const walk = (m: number) => { const d = m * 1.3; return d < 1000 ? `${Math.round(d / 10) * 10} m · ${Math.max(1, Math.round(d / 80))} min walk` : `${(d / 1000).toFixed(1)} km · ${Math.round(d / 80)} min walk`; };

export function NearbyPanel({ onMoveHome, onResetHome, items, kinds, setKinds, selected, onSelect, homeInfo }: {
  onMoveHome: () => void; onResetHome: () => void; items: NearbyItem[]; kinds: string[]; setKinds: (k: string[]) => void; selected: string | null; onSelect: (id: string) => void;
  homeInfo?: { match?: string; exact?: boolean; updatedAt?: string } | null;
}) {
  const [limit, setLimit] = useState(60);
  const shown = items.filter((i) => !kinds.length || kinds.includes(i.kind)).map((i) => ({ ...i, m: Math.round(km(HOME, i) * 1000) })).sort((a, b) => a.m - b.m);
  const counts = Object.fromEntries(KINDS.map((k) => [k.id, items.filter((i) => i.kind === k.id).length]));
  return (
    <div className="panel">
      <div className="note small">
        <b>Around the house</b>
        <span>Everything mapped within about 1.8 km of {HOME.name}, nearest first, from OpenStreetMap.</span>
        <span className="muted">The house pin is set near Av. del Palmar and C. Loma Linda. If it's off, move it and distances update on this phone.</span>
        <span><button className="linkbtn" onClick={onMoveHome}>Move house pin</button>{" · "}<button className="linkbtn" onClick={onResetHome}>Reset</button></span>
      </div>
      <div className="filters">
        {KINDS.filter((k) => counts[k.id]).map((k) => (
          <button key={k.id} aria-pressed={kinds.includes(k.id)} style={{ ["--c" as any]: `var(--k-${k.id})` }}
            onClick={() => setKinds(kinds.includes(k.id) ? kinds.filter((x) => x !== k.id) : [...kinds, k.id])}>
            {k.label} <small>{counts[k.id]}</small>
          </button>
        ))}
      </div>
      <div className="cards">
        {shown.slice(0, limit).map((i) => (
          <article key={i.id} className={`card${selected === i.id ? " sel" : ""}`} style={{ ["--c" as any]: `var(--k-${i.kind})` }} onClick={() => onSelect(i.id)}>
            <h3>{i.name}</h3>
            <div className="meta"><span>{walk(i.m)}</span>{i.type ? <span>{i.type}</span> : null}</div>
            {i.hours ? <div className="meta"><span>Hours: {i.hours}</span></div> : null}
            {i.addr ? <div className="meta"><span>{i.addr}</span></div> : null}
            <div className="links" onClick={(e) => e.stopPropagation()}>
              <a href={gmapsDir(i)} target="_blank" rel="noopener">Directions</a>
              {i.phone ? <a href={`tel:${i.phone.replace(/\s/g, "")}`}>{i.phone}</a> : null}
              {i.website && /^https?:\/\//.test(i.website) ? <a href={i.website} target="_blank" rel="noopener">Website</a> : null}
              <AddToDay place={{ id: i.id, name: i.name, lat: i.lat, lng: i.lng, cat: i.kind }} />
            </div>
          </article>
        ))}
        {shown.length > limit ? <button className="btn" onClick={() => setLimit(limit + 60)}>Show more ({shown.length - limit})</button> : null}
        {!items.length ? <p className="muted">No nearby data yet.</p> : null}
      </div>
    </div>
  );
}

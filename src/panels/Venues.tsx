import { useState } from "react";
import { dayLabel, dowOf, km, openState, sunTimes, type FullPlace } from "../lib";
import { HOME, PLAZA } from "../data";
import { DayPicker, PlaceCard } from "./common";
import type { VenueTip } from "../venue-notes";

type Sort = "near" | "rating";
type Kind = "" | "picks" | "tacos" | "seafood" | "cafe" | "late";
export function VenuePanel({ cat, day, setDay, places, tips, selected, onSelect }: {
  cat: "bar" | "food"; day: string; setDay: (d: string) => void; places: FullPlace[]; tips: VenueTip[]; selected: string | null; onSelect: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("");
  const [limit, setLimit] = useState(30);
  const [openOnly, setOpenOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("near");
  const [price, setPrice] = useState<string>("");
  const dow = dowOf(day);
  let list = places.filter((p) => !p.crawl);
  const txt = (p: FullPlace) => `${p.name} ${p.type ?? ""} ${p.note}`.toLowerCase();
  if (q.trim()) list = list.filter((p) => txt(p).includes(q.trim().toLowerCase()));
  if (kind === "picks") list = list.filter((p) => !p.osm || p.pick);
  if (kind === "tacos") list = list.filter((p) => /taco|taquer|pastor|birria|burrito|mexican/.test(txt(p)));
  if (kind === "seafood") list = list.filter((p) => /seafood|fish|mariscos|ceviche|sushi|poke/.test(txt(p)));
  if (kind === "cafe") list = list.filter((p) => p.cafe || /caf[eé]|coffee|bakery|gelato|ice cream|paleta|smoothie|breakfast|brunch/.test(txt(p)));
  if (kind === "late") list = list.filter((p) => /late|3 am|club|dj|dance/.test(txt(p)) || p.nights);
  if (openOnly) list = list.filter((p) => openState(p.e?.periods)?.open);
  if (price) list = list.filter((p) => (p.e?.priceLevel ? { PRICE_LEVEL_INEXPENSIVE: "$", PRICE_LEVEL_MODERATE: "$$", PRICE_LEVEL_EXPENSIVE: "$$$", PRICE_LEVEL_VERY_EXPENSIVE: "$$$" }[p.e.priceLevel] : (p.price ?? "").replace(/[^$]/g, "")) === price);
  // "Top rated" needs Google; without it, put researched picks first, then nearest.
  const rank = (p: FullPlace) => p.e?.rating ?? (!p.osm ? 4.6 : p.pick ? 4.5 : 0);
  list = [...list].sort((a, b) => sort === "rating" ? rank(b) - rank(a) || km(HOME, a) - km(HOME, b) : km(HOME, a) - km(HOME, b));
  const kinds: [Kind, string][] = cat === "bar" ? [["", "All"], ["picks", "Our picks"], ["late", "Late night"]] : [["", "All"], ["picks", "Our picks"], ["tacos", "Tacos & Mexican"], ["seafood", "Seafood & sushi"], ["cafe", "Cafés & sweets"]];
  const crawl = places.filter((p) => p.crawl).sort((a, b) => a.crawl! - b.crawl!);
  const tonight = places.filter((p) => p.nights?.[dow]).map((p) => `${p.name}: ${p.nights![dow]}`);
  const plazaKm = (km(HOME, PLAZA) * 1.3).toFixed(1);

  return (
    <div className="panel">
      <DayPicker day={day} setDay={setDay} />
      {cat === "bar" ? (
        <>
          <div className="note">
            <b>{dayLabel(day)}</b>{" "}{tonight.length ? tonight.join(" · ") : "No regular music night listed."}
            {dow === 2 ? <div><b>Good crawl night:</b> Yambak 2-for-1.</div> : dow === 1 ? <div><b>Good crawl night:</b> salsa at Don Pato's.</div> : null}
            <div className="muted small">Sunset {sunTimes(day).set}. Streets fill ~10:30 PM; bars close 3 AM. Plaza is ~{plazaKm} km from the house.</div>
          </div>
          <h4>Crawl route</h4>
          <div className="cards">{crawl.map((p) => <PlaceCard key={p.id} p={p} num={p.crawl} selected={selected === p.id} onSelect={onSelect}
            extra={p.nights?.[dow] ? <div className="chips"><span className="chip ok">{p.nights[dow]}</span></div> : null} />)}</div>
        </>
      ) : (
        <div className="note small">Book ahead for 14, especially Dec 19–22, the peak pre-Christmas weekend.</div>
      )}
      <h4>{cat === "bar" ? "More bars" : "Places to eat"} <small className="muted">{list.length}</small></h4>
      <input className="search" type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(30); }} placeholder={cat === "bar" ? "Search bars…" : "Search food, e.g. tacos, pizza, coffee…"} aria-label="Search" />
      <div className="filters">
        {kinds.map(([k, l]) => <button key={k} aria-pressed={kind === k} onClick={() => { setKind(k); setLimit(30); }}>{l}</button>)}
      </div>
      <div className="filters">
        <button aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}>Open now</button>
        {["$", "$$", "$$$"].map((x) => <button key={x} aria-pressed={price === x} onClick={() => setPrice(price === x ? "" : x)}>{x}</button>)}
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="near">Nearest</option><option value="rating">Top rated</option>
        </select>
      </div>
      <div className="cards">{list.slice(0, limit).map((p) => <PlaceCard key={p.id} p={p} selected={selected === p.id} onSelect={onSelect}
        extra={p.nights?.[dow] ? <div className="chips"><span className="chip ok">{p.nights[dow]}</span></div> : null} />)}
        {list.length > limit ? <button className="btn" onClick={() => setLimit(limit + 40)}>Show more ({list.length - limit})</button> : null}
        {!list.length ? <p className="muted">Nothing matches.{openOnly ? " \"Open now\" only knows places with posted hours." : ""}</p> : null}
      </div>
      {tips.length && !openOnly && !price ? (
        <>
          <h4>Recommended, not on the map yet</h4>
          <p className="muted small">From 2026 local guides. These aren't in OpenStreetMap yet, so tap to find them in Google Maps.</p>
          <div className="cards">{tips.filter((t) => !q.trim() || `${t.name} ${t.type} ${t.note}`.toLowerCase().includes(q.trim().toLowerCase())).map((t) => (
            <article key={t.name} className="card tip">
              <h3>{t.name}</h3>
              <div className="meta"><span>{t.type}</span>{t.price ? <b>{t.price}</b> : null}{t.where ? <span>{t.where}</span> : null}</div>
              <p>{t.note}</p>
              <div className="links"><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.name + " Sayulita")}`} target="_blank" rel="noopener">Find in Maps</a></div>
            </article>
          ))}</div>
        </>
      ) : null}
    </div>
  );
}

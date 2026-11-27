import { useState } from "react";
import { dayLabel, dowOf, km, openState, sunTimes, type FullPlace } from "../lib";
import { HOME, PLAZA } from "../data";
import { DayPicker, PlaceCard } from "./common";

type Sort = "near" | "rating";
export function VenuePanel({ cat, day, setDay, places, selected, onSelect }: {
  cat: "bar" | "food"; day: string; setDay: (d: string) => void; places: FullPlace[]; selected: string | null; onSelect: (id: string) => void;
}) {
  const [openOnly, setOpenOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("near");
  const [price, setPrice] = useState<string>("");
  const dow = dowOf(day);
  let list = places.filter((p) => !p.crawl);
  if (openOnly) list = list.filter((p) => openState(p.e?.periods)?.open);
  if (price) list = list.filter((p) => (p.e?.priceLevel ? { PRICE_LEVEL_INEXPENSIVE: "$", PRICE_LEVEL_MODERATE: "$$", PRICE_LEVEL_EXPENSIVE: "$$$", PRICE_LEVEL_VERY_EXPENSIVE: "$$$" }[p.e.priceLevel] : (p.price ?? "").replace(/[^$]/g, "")) === price);
  list = [...list].sort((a, b) => sort === "rating" ? (b.e?.rating ?? 0) - (a.e?.rating ?? 0) : km(HOME, a) - km(HOME, b));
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
        <div className="note small">Book ahead for 14, especially Dec 23–24 when many kitchens close early for Nochebuena.</div>
      )}
      <div className="filters">
        <h4>{cat === "bar" ? "More bars" : "Places to eat"}</h4>
        <button aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}>Open now</button>
        {["$", "$$", "$$$"].map((x) => <button key={x} aria-pressed={price === x} onClick={() => setPrice(price === x ? "" : x)}>{x}</button>)}
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="near">Nearest</option><option value="rating">Top rated</option>
        </select>
      </div>
      <div className="cards">{list.map((p) => <PlaceCard key={p.id} p={p} selected={selected === p.id} onSelect={onSelect}
        extra={p.nights?.[dow] ? <div className="chips"><span className="chip ok">{p.nights[dow]}</span></div> : null} />)}
        {!list.length ? <p className="muted">Nothing matches. "Open now" needs Google hours, which appear once Places data is connected.</p> : null}
      </div>
    </div>
  );
}

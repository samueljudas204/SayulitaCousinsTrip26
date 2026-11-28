import { useMemo, useRef, useState } from "react";
import { TRIP_DAYS } from "../data";
import { dayLabel, sayuNow, sunTimes } from "../lib";
import {
  dayFilled, dayHasStory, emptyDay, newId, promptsFor, recapText, setJournal, sortEntries, updateDay, useJournal,
  PROMPTS, type Day, type Entry, type Journal,
} from "../journal";

type PlaceRef = { id: string; name: string; lat: number; lng: number; cat: string };

export function JournalPanel({ day, setDay, places, selected, onSelect }: {
  day: string; setDay: (d: string) => void; places: PlaceRef[]; selected: string | null; onSelect: (id: string) => void;
}) {
  const j = useJournal();
  const [view, setView] = useState<"day" | "recap">("day");
  const d: Day = j[day] ?? emptyDay();
  const now = sayuNow();
  const tripIdx = TRIP_DAYS.indexOf(now.iso);
  const before = now.iso < TRIP_DAYS[0], after = now.iso > TRIP_DAYS[TRIP_DAYS.length - 1];
  const isToday = day === now.iso;
  const past = day < now.iso;

  // Nudge: tonight's entry, or a blank day that already happened.
  const blankPast = TRIP_DAYS.filter((x) => x < now.iso && !dayHasStory(j[x]));
  let nudge: React.ReactNode = null;
  if (before) {
    const n = Math.ceil((+new Date(TRIP_DAYS[0] + "T12:00:00") - +new Date(now.iso + "T12:00:00")) / 864e5);
    nudge = <>Trip starts in <b>{n} day{n === 1 ? "" : "s"}</b>. Sketch out each day here, then check things off as you go.</>;
  } else if (tripIdx >= 0 && now.minutes >= 17 * 60 && !dayHasStory(j[now.iso])) {
    nudge = <><b>Tonight's prompt:</b> write today down before bed, while it's fresh. <button className="linkish" onClick={() => setDay(now.iso)}>Open today</button></>;
  } else if (blankPast.length && !after) {
    const y = blankPast[blankPast.length - 1];
    nudge = <><b>{dayLabel(y)}</b> is still blank. <button className="linkish" onClick={() => setDay(y)}>Fill it in</button></>;
  } else if (after) {
    nudge = <>The trip's over. <button className="linkish" onClick={() => setView("recap")}>Read the recap</button>{blankPast.length ? ` · ${blankPast.length} day${blankPast.length > 1 ? "s" : ""} still blank` : ""}</>;
  }

  if (view === "recap") return <Recap j={j} onBack={() => setView("day")} />;

  return (
    <div className="panel journal">
      {nudge ? <div className="note"><div>{nudge}</div></div> : null}
      <div className="days-row" role="group" aria-label="Trip day">
        {TRIP_DAYS.map((x) => (
          <button key={x} aria-pressed={x === day} onClick={() => setDay(x)} className={dayHasStory(j[x]) ? "has-story" : dayFilled(j[x]) ? "has-plan" : ""}>
            <small>{dayLabel(x).split(" ")[0]}</small>{x.slice(8)}<i aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="day-head">
        <h3>{dayLabel(day)}{isToday ? <span className="tag">Today</span> : null}</h3>
        <span className="muted small">Day {TRIP_DAYS.indexOf(day) + 1} of {TRIP_DAYS.length} · sunset {sunTimes(day).set}</span>
      </div>

      <h4>{past ? "What we did" : "Plan"}</h4>
      <EntryList iso={day} d={d} places={places} selected={selected} onSelect={onSelect} />

      <h4>Journal</h4>
      <Story iso={day} d={d} />

      <div className="actions">
        <button className="btn primary" onClick={() => setView("recap")}>Trip recap</button>
        <Backup j={j} />
      </div>
      <p className="muted small">Saved on this phone. Use Back up to keep a copy or move it to another phone.</p>
    </div>
  );
}

function EntryList({ iso, d, places, selected, onSelect }: { iso: string; d: Day; places: PlaceRef[]; selected: string | null; onSelect: (id: string) => void }) {
  const [text, setText] = useState("");
  const [time, setTime] = useState("");
  const listId = "jr-places";
  const byName = useMemo(() => new Map(places.map((p) => [p.name.toLowerCase(), p])), [places]);
  const add = () => {
    const t = text.trim(); if (!t) return;
    const place = byName.get(t.toLowerCase());
    updateDay(iso, (x) => ({ ...x, entries: [...x.entries, { id: newId(), text: t, time: time || undefined, done: false, place }] }));
    setText(""); setTime("");
  };
  const patch = (id: string, p: Partial<Entry>) => updateDay(iso, (x) => ({ ...x, entries: x.entries.map((e) => (e.id === id ? { ...e, ...p } : e)) }));
  const del = (id: string) => updateDay(iso, (x) => ({ ...x, entries: x.entries.filter((e) => e.id !== id) }));
  const list = sortEntries(d.entries);
  let n = 0;
  return (
    <>
      <ul className="entries">
        {list.map((e) => {
          const num = e.place ? ++n : null;
          return (
            <li key={e.id} className={`${e.done ? "done" : ""}${e.place && selected === e.place.id ? " sel" : ""}`}>
              <input type="checkbox" checked={e.done} onChange={(ev) => patch(e.id, { done: ev.target.checked })} aria-label={`Done: ${e.text}`} />
              <input className="e-time" type="time" value={e.time ?? ""} onChange={(ev) => patch(e.id, { time: ev.target.value || undefined })} aria-label="Time" />
              <div className="e-main">
                <input className="e-text" value={e.text} onChange={(ev) => patch(e.id, { text: ev.target.value })} aria-label="What" />
                {e.place ? <button className="e-place" onClick={() => onSelect(e.place!.id)}><b>{num}</b> Show on map</button> : null}
                {e.done ? <input className="e-note" value={e.note ?? ""} placeholder="How was it?" onChange={(ev) => patch(e.id, { note: ev.target.value })} aria-label="Note" /> : null}
              </div>
              <button className="x" onClick={() => del(e.id)} aria-label={`Remove ${e.text}`}>×</button>
            </li>
          );
        })}
        {!list.length ? <li className="muted small empty">Nothing yet. Add plans below, or use "+ Add to day" on any place card.</li> : null}
      </ul>
      <form className="add-entry" onSubmit={(ev) => { ev.preventDefault(); add(); }}>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time (optional)" />
        <input list={listId} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a plan or a place…" aria-label="Add a plan or place" />
        <button className="btn" type="submit">Add</button>
        <datalist id={listId}>{places.map((p) => <option key={p.id} value={p.name} />)}</datalist>
      </form>
    </>
  );
}

function Story({ iso, d }: { iso: string; d: Day }) {
  const set = (p: Partial<Day>) => updateDay(iso, (x) => ({ ...x, ...p }));
  const setA = (id: string, v: string) => updateDay(iso, (x) => ({ ...x, answers: { ...(x.answers ?? {}), [id]: v } }));
  return (
    <div className="story">
      <div className="rate" role="group" aria-label="Rate the day">
        <span className="muted small">Day rating</span>
        {[1, 2, 3, 4, 5].map((r) => (
          <button key={r} aria-pressed={(d.rating ?? 0) >= r} onClick={() => set({ rating: d.rating === r ? undefined : r })} aria-label={`${r} star${r > 1 ? "s" : ""}`}>★</button>
        ))}
      </div>
      {promptsFor(iso).map((p) => (
        <label key={p.id}><span>{p.q}</span>
          <textarea rows={2} value={d.answers?.[p.id] ?? ""} onChange={(e) => setA(p.id, e.target.value)} /></label>
      ))}
      <label><span>MVP of the day</span><input value={d.mvp ?? ""} onChange={(e) => set({ mvp: e.target.value })} placeholder="Who, and why?" /></label>
      <label><span>What happened</span>
        <textarea rows={5} value={d.story ?? ""} onChange={(e) => set({ story: e.target.value })} placeholder="Tell the story of the day…" /></label>
    </div>
  );
}

function Recap({ j, onBack }: { j: Journal; onBack: () => void }) {
  const text = recapText(j);
  const [copied, setCopied] = useState(false);
  const days = TRIP_DAYS.filter((x) => dayFilled(j[x]));
  const doneCount = days.reduce((a, x) => a + j[x]!.entries.filter((e) => e.done).length, 0);
  const rated = days.filter((x) => j[x]!.rating);
  const best = rated.sort((a, b) => j[b]!.rating! - j[a]!.rating!)[0];
  return (
    <div className="panel journal">
      <div className="day-head"><h3>Trip recap</h3><button className="btn" onClick={onBack}>Back to days</button></div>
      <div className="totals">
        <div><small>Days logged</small><b>{days.length}/{TRIP_DAYS.length}</b></div>
        <div><small>Things done</small><b>{doneCount}</b></div>
        <div><small>Top day</small><b>{best ? dayLabel(best).split(" ").slice(1).join(" ") : "–"}</b></div>
      </div>
      {!days.length ? <p className="muted">Nothing logged yet. The recap fills in as you add plans and journal entries.</p> : null}
      {days.map((x) => {
        const d = j[x]!;
        return (
          <article key={x} className="card recap-day">
            <h3>{dayLabel(x)} {d.rating ? <span className="stars">{"★".repeat(d.rating)}</span> : null}</h3>
            {d.entries.some((e) => e.done) ? <ul>{sortEntries(d.entries.filter((e) => e.done)).map((e) => <li key={e.id}>{e.time ? <b>{e.time} </b> : null}{e.text}{e.note ? <span className="muted">: {e.note}</span> : null}</li>)}</ul> : null}
            {d.story?.trim() ? <p>{d.story}</p> : null}
            {PROMPTS.filter((p) => d.answers?.[p.id]?.trim()).map((p) => <p key={p.id}><span className="muted">{p.q}</span> {d.answers![p.id]}</p>)}
            {d.mvp?.trim() ? <p><span className="muted">MVP:</span> {d.mvp}</p> : null}
          </article>
        );
      })}
      <div className="actions">
        <button className="btn primary" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* clipboard blocked */ } }}>{copied ? "Copied ✓" : "Copy as text"}</button>
        {"share" in navigator ? <button className="btn" onClick={() => navigator.share({ title: "Sayulita trip recap", text }).catch(() => {})}>Share</button> : null}
        <button className="btn" onClick={() => download("sayulita-recap.txt", text, "text/plain")}>Download</button>
      </div>
    </div>
  );
}

function Backup({ j }: { j: Journal }) {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  return (
    <>
      <button className="btn" onClick={() => download(`sayulita-journal-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(j, null, 1), "application/json")}>Back up</button>
      <button className="btn" onClick={() => file.current?.click()}>Restore</button>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        try {
          const incoming = JSON.parse(await f.text()) as Journal;
          // merge: keep what's here, add entries and fill blanks from the file
          const out: Journal = { ...j };
          for (const [iso, d] of Object.entries(incoming)) {
            if (!TRIP_DAYS.includes(iso) || !d || !Array.isArray(d.entries)) continue;
            const mine = out[iso] ?? emptyDay();
            const ids = new Set(mine.entries.map((x) => x.id));
            out[iso] = {
              entries: [...mine.entries, ...d.entries.filter((x) => !ids.has(x.id))],
              story: [mine.story, d.story].filter((s) => s?.trim()).filter((s, i, a) => a.indexOf(s) === i).join("\n\n") || undefined,
              answers: { ...(d.answers ?? {}), ...Object.fromEntries(Object.entries(mine.answers ?? {}).filter(([, v]) => v.trim())) },
              rating: mine.rating ?? d.rating, mvp: mine.mvp || d.mvp,
            };
          }
          setJournal(out); setMsg("Restored ✓");
        } catch { setMsg("That file isn't a journal backup."); }
        e.target.value = "";
      }} />
      {msg ? <span className="muted small">{msg}</span> : null}
    </>
  );
}

function download(name: string, body: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

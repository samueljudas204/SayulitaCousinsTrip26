import { useState } from "react";
import { EXCURSIONS, TRIP_DAYS, type Excursion } from "../data";
import { dayLabel, store } from "../lib";

type St = Record<string, { on: boolean; day: string; people: number | null }>;
const base = (): St => Object.fromEntries(EXCURSIONS.map((x) => [x.id, { on: x.on, day: x.day, people: x.people ?? null }]));

export function PlanPanel() {
  const [st, setSt] = useState<St>(() => ({ ...base(), ...store.get<St>("plan", {}) }));
  const [group, setGroup] = useState(() => store.get("group", 14));
  const [fx, setFx] = useState(() => store.get("fx", 19));
  const save = (n: St) => { setSt(n); store.set("plan", n); };
  const cost = (x: Excursion) => {
    const n = st[x.id].people ?? group;
    if (x.flat != null) return x.flat;
    if (x.pp != null) return x.pp * n;
    if (x.mxnpp != null) return (x.mxnpp * n) / fx;
    if (x.boat) return Math.ceil(n / x.boat.cap) * (x.boat.usd ?? x.boat.mxn! / fx);
    return 0;
  };
  const unit = (x: Excursion) => x.flat != null ? "flat" : x.pp != null ? `$${x.pp} pp` : x.mxnpp != null ? `${x.mxnpp.toLocaleString()} MXN pp` : x.boat ? `${x.boat.usd ? "$" + x.boat.usd : x.boat.mxn!.toLocaleString() + " MXN"} / boat of ${x.boat.cap}` : "";
  const total = EXCURSIONS.filter((x) => st[x.id].on).reduce((a, x) => a + cost(x), 0);
  const usd = (v: number) => "$" + Math.round(v).toLocaleString();

  return (
    <div className="panel">
      <div className="note small">Starter plan from the family list and research. Tick, set days and headcount; totals update. Saved on this phone for now. "est" rows are guesses where no price was posted.</div>
      <div className="filters">
        <label>Group <input type="number" min={1} max={40} value={group} onChange={(e) => { const v = Math.max(1, +e.target.value || 14); setGroup(v); store.set("group", v); }} /></label>
        <label>MXN/USD <input type="number" step={0.1} value={fx} onChange={(e) => { const v = Math.max(1, +e.target.value || 19); setFx(v); store.set("fx", v); }} /></label>
        <button onClick={() => save(base())}>Reset</button>
      </div>
      <div className="totals"><div><small>Total</small><b>{usd(total)}</b></div><div><small>Per person</small><b>{usd(total / group)}</b></div><div><small>Pesos</small><b>{Math.round(total * fx).toLocaleString()}</b></div></div>
      <h4>Day by day</h4>
      <div className="daylist">
        {TRIP_DAYS.map((d) => {
          const items = EXCURSIONS.filter((x) => st[x.id].on && st[x.id].day === d).map((x) => x.name);
          const extra = d === TRIP_DAYS[0] ? "Arrive ~3–4 PM" : d === "2026-12-23" ? "Most flights home" : d === "2026-12-24" ? "Stay unconfirmed" : "";
          return <div key={d}><b>{dayLabel(d)}</b><span>{items.join(" · ") || "Open"}{extra ? <em> · {extra}</em> : null}</span></div>;
        })}
      </div>
      <h4>Activities</h4>
      <div className="cards">
        {EXCURSIONS.map((x) => {
          const s = st[x.id];
          return (
            <div key={x.id} className={`plan-row${s.on ? "" : " off"}`}>
              <label className="pr-name"><input type="checkbox" checked={s.on} onChange={(e) => save({ ...st, [x.id]: { ...s, on: e.target.checked } })} />
                <span>{x.name}{x.est ? <em className="est">est</em> : null}<small>{x.sub} · {unit(x)}</small></span></label>
              <div className="pr-ctl">
                <select value={s.day} onChange={(e) => save({ ...st, [x.id]: { ...s, day: e.target.value } })} aria-label={`Day for ${x.name}`}>
                  <option value="">Any day</option>{TRIP_DAYS.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
                </select>
                {x.flat == null ? <input type="number" min={1} max={40} value={s.people ?? group} aria-label={`People for ${x.name}`} onChange={(e) => save({ ...st, [x.id]: { ...s, people: Math.max(1, +e.target.value || 1) } })} /> : <span />}
                <b>{usd(cost(x))}</b>
              </div>
            </div>
          );
        })}
      </div>
      <p className="muted small">Marietas Hidden Beach is reportedly closed Mon–Tue (Dec 21–22). Excludes flights, house, food and drinks.</p>
    </div>
  );
}

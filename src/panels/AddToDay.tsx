import { useState } from "react";
import { TRIP_DAYS } from "../data";
import { dayLabel, todayInTrip } from "../lib";
import { addEntry } from "../journal";

/** "Add to day" picker for any place card. Uses a native select so it is quick on phones. */
export function AddToDay({ place }: { place: { id: string; name: string; lat: number; lng: number; cat: string } }) {
  const [added, setAdded] = useState<string | null>(null);
  return (
    <label className="add-day" onClick={(e) => e.stopPropagation()}>
      <span>{added ? `Added to ${dayLabel(added)} ✓` : "+ Add to day"}</span>
      <select value="" aria-label={`Add ${place.name} to a trip day`} onChange={(e) => {
        const iso = e.target.value; if (!iso) return;
        addEntry(iso, { text: place.name, place });
        setAdded(iso);
      }}>
        <option value="">Add to day…</option>
        {TRIP_DAYS.map((d) => <option key={d} value={d}>{dayLabel(d)}{d === todayInTrip(TRIP_DAYS) ? " (today)" : ""}</option>)}
      </select>
    </label>
  );
}

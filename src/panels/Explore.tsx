import { km, type FullPlace } from "../lib";
import { HOME } from "../data";
import { PlaceCard } from "./common";

export function ExplorePanel({ places, selected, onSelect }: { places: FullPlace[]; selected: string | null; onSelect: (id: string) => void }) {
  const sorted = [...places].sort((a, b) => km(HOME, a) - km(HOME, b));
  return (
    <div className="panel">
      <div className="note small">Beaches, hikes and where boats and tours leave from, nearest first. Golf carts can't use the highway; take taxis (flat fare per car) for San Pancho, La Lancha, Punta Mita and the marina.</div>
      <div className="cards">{sorted.map((p) => <PlaceCard key={p.id} p={p} selected={selected === p.id} onSelect={onSelect} />)}</div>
    </div>
  );
}

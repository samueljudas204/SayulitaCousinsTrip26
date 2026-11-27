// Hand-written hike guide (research Nov 27, 2026: SayulitaLife hiking guide, Komoot, Hiking Project,
// Live Like It's the Weekend, Planetware). Start points are approximate.
export interface Hike {
  id: string; name: string; start: string; lat: number; lng: number;
  km: number; hours: string; gain: number | null; level: "Easy" | "Moderate" | "Hard";
  kind: "loop" | "out-and-back" | "one-way"; highlights: string; how: string; warn?: string; tide?: boolean; guide?: boolean; src: string;
}

export const HIKES: Hike[] = [
  { id: "h1", name: "North Beach to Las Cuevas", start: "Playa Sayulita Norte, steps from the house", lat: 20.8762, lng: -105.4334, km: 3.5, hours: "about 1 hr", gain: 50, level: "Easy", kind: "loop",
    highlights: "Quiet north beach, then the small coves of Playa Las Cuevas with a rock arch between two beaches.", how: "Walk north along the beach and pick up the jungle path at the end of the sand.", warn: "Las Cuevas floods at high tide. Go on a falling or low tide.", tide: true, src: "Komoot" },
  { id: "h2", name: "Jungle trail to Playa Malpaso", start: "North end of Sayulita beach", lat: 20.8780, lng: -105.4300, km: 2.6, hours: "40–60 min round trip", gain: 30, level: "Easy", kind: "out-and-back",
    highlights: "Shaded jungle path to a secluded beach between Las Cuevas and San Pancho. Birds, coatis, big trees.", how: "From the end of the beach road, follow the dirt road past the chain gate (closed to ATVs) and take the jungle path.", warn: "Strong rip currents at Malpaso; swim only if it's calm. No lights on the trail, so be back before dark.", src: "Komoot, SayulitaLife" },
  { id: "h3", name: "Malpaso & Las Cuevas jungle loop", start: "North Beach", lat: 20.8765, lng: -105.4330, km: 9.3, hours: "2.5–3 hrs", gain: 190, level: "Moderate", kind: "loop",
    highlights: "Links both hidden beaches with ocean views from the jungle ridge. The best half-day hike from the house.", how: "Out along the coast via Las Cuevas to Malpaso, back over the jungle trail.", warn: "Check the tide for the Las Cuevas section. Bring 1–2 L of water per person.", tide: true, src: "Komoot" },
  { id: "h4", name: "Nanzal Hill", start: "Av. del Palmar, by the house", lat: 20.8735, lng: -105.4310, km: 2, hours: "45 min–1 hr", gain: 90, level: "Moderate", kind: "out-and-back",
    highlights: "Short, steep climb to the hilltop neighborhood with views over the whole bay and town.", how: "Take Av. del Palmar north across the river, past the campgrounds and the school, second right onto Calle Saylo, first left, then follow the main road up to Calle Nanzal.", warn: "Steep cobblestones; go early or near sunset to avoid the heat.", src: "SayulitaLife" },
  { id: "h5", name: "Sayulita to San Pancho jungle walk", start: "North Beach", lat: 20.8770, lng: -105.4310, km: 6.5, hours: "2–2.5 hrs one way", gain: 150, level: "Moderate", kind: "one-way",
    highlights: "Coast and jungle all the way to San Pancho via Las Cuevas and Malpaso. Lunch in San Pancho, then a taxi back.", how: "Follow the Malpaso trail and keep north. Taxi back about 200 MXN per car, or the hourly bus.", warn: "Some sections are unmarked. Download the map before you go.", tide: true, src: "Planetware, Komoot" },
  { id: "h6", name: "Monkey Mountain (Cerro del Mono)", start: "Higuera Blanca or Playa Patzcuaro trailheads", lat: 20.8600, lng: -105.4050, km: 6.5, hours: "3–4 hrs round trip", gain: 270, level: "Hard", kind: "loop",
    highlights: "The hardest and best hike around: 360° views of the coast, petroglyphs, jungle birds like military macaws.", how: "Hire a guide (WildMex, EcoHike). The trail crosses private ranches and has confusing forks.", warn: "Start at dawn, carry 2+ L of water. Open November to May.", guide: true, src: "SayulitaLife, Komoot" },
  { id: "h7", name: "Gringo Hill & Calle Caracol lookout", start: "Behind the plaza", lat: 20.8697, lng: -105.4398, km: 1.5, hours: "30 min", gain: 40, level: "Easy", kind: "out-and-back",
    highlights: "Quick town lookouts. Pairs well with a sunset drink at Escondido before the bar crawl.", how: "From the plaza take Calle Marlin uphill, first left for Gringo Hill. For Caracol, head toward Don Pedro's and take the first left.", src: "SayulitaLife" },
  { id: "h8", name: "Los Muertos to Carricitos", start: "Playa de los Muertos", lat: 20.8618, lng: -105.4450, km: 3, hours: "1 hr round trip", gain: 60, level: "Easy", kind: "out-and-back",
    highlights: "Past the colorful cemetery to the best sunset beach in the area. Bring drinks, as there are no vendors.", how: "Cart or taxi to Los Muertos (about 2.5 km from the house), then follow the road past the cemetery to the trail signed 'playa'.", warn: "Big waves and rips at Carricitos. Leave before dark.", src: "SayulitaLife, Live Like It's the Weekend" },
  { id: "h9", name: "Punta Sayulita doubletrack", start: "Road toward Punta Mita, south of town", lat: 20.8418, lng: -105.4528, km: 5.2, hours: "1.5 hrs one way", gain: 84, level: "Moderate", kind: "one-way",
    highlights: "Shaded jungle coastline on an easy dirt road shared with locals and mountain bikers.", how: "Start from the paved road toward Punta de Mita, follow the stream to the beach, then climb right into the jungle.", src: "Hiking Project" },
];

export const SAFETY = [
  "Ticks (guinas), scorpions and snakes live along the trails: wear closed shoes and check for ticks after.",
  "There are no lights on the trails, so be out before sunset.",
  "Bring water, sunscreen and cash; there are no vendors on the hidden beaches.",
  "Check the tide in the Surf tab before Las Cuevas.",
];

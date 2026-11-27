// Trip data from the Nov 26, 2026 research. Coordinates marked est are approximate
// until the Places enrichment (scripts/enrich-places.mjs) replaces them with Google's.

export type Cat = "surf" | "bar" | "food" | "explore";

export interface Place {
  id: string;
  cat: Cat;
  name: string;
  lat: number;
  lng: number;
  /** Google Places text query used by the enrichment script */
  gq?: string;
  addr?: string;
  price?: string;
  hours?: string;
  note: string;
  type?: string;
  travel?: string;
  crawl?: number;
  /** day of week (0 = Sun) -> music/special */
  nights?: Record<number, string>;
  shop?: boolean;
}

export interface SurfSpot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  level: string;
  wave: string;
  bestTide: "low" | "mid" | "high" | "low-mid" | "mid-high";
  /** compass direction the beach faces (deg). Offshore wind blows from facing+180. */
  facing: number;
  /** swell directions (deg) the spot picks up best */
  swellWindow: [number, number];
  note: string;
  travel?: string;
}

// The house is on the north beach near Av. del Palmar & C. Loma Linda (per Samuel, Nov 27, 2026).
// This default is an estimate; the build geocodes the address (scripts/osm-nearby.mjs) and the app
// moves the pin to that result at startup.
export const HOME = { lat: 20.8760, lng: -105.4405, name: "Casa Gallo (Av. del Palmar & C. Loma Linda)", est: true };
export const PLAZA = { lat: 20.8689, lng: -105.4404 };
export const TZ = "America/Bahia_Banderas";

export const TRIP_DAYS = [
  "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19",
  "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23",
];

export const SURF: SurfSpot[] = [
  { id: "s1", name: "Sayulita Right", lat: 20.8700, lng: -105.4433, level: "Beginner–intermediate", wave: "Slow, forgiving right off the river mouth", bestTide: "low-mid", facing: 270, swellWindow: [200, 330], note: "Most consistent wave in town. Crowded; dawn is glassy." },
  { id: "s2", name: "Sayulita Left", lat: 20.8713, lng: -105.4436, level: "Intermediate", wave: "Faster left that shows on bigger days", bestTide: "mid", facing: 275, swellWindow: [270, 340], note: "About 200 yards north of the right. Goofy-foot friendly." },
  { id: "s3", name: "San Pancho", lat: 20.9005, lng: -105.4210, level: "Intermediate+", wave: "Quick beach break, several peaks", bestTide: "mid", facing: 260, swellWindow: [190, 320], note: "Far fewer surfers. Closes out when big. Taxi 200 MXN per car.", travel: "10–15 min by taxi" },
  { id: "s4", name: "La Lancha", lat: 20.7935, lng: -105.5005, level: "All levels", wave: "A-frame left, mellow right, beginner sandbar", bestTide: "mid", facing: 235, swellWindow: [180, 290], note: "Short jungle walk from the highway. Marea runs a truck trip at 2 PM.", travel: "~25 min by taxi" },
  { id: "s5", name: "Punta Burros", lat: 20.7855, lng: -105.5115, level: "Intermediate", wave: "Punchy, bowly lefts and rights", bestTide: "mid", facing: 240, swellWindow: [200, 320], note: "Winter NW swell gives wedgy rights. Fills up fast.", travel: "~30 min by taxi" },
  { id: "s6", name: "Stinky's", lat: 20.7765, lng: -105.5190, level: "Beginner at low tide", wave: "Mushy whitewater over rock and reef", bestTide: "low", facing: 220, swellWindow: [170, 260], note: "Soft learner wave; watch the reef underneath.", travel: "~30 min by taxi" },
  { id: "s7", name: "The Cove, Punta Mita", lat: 20.7720, lng: -105.5275, level: "Intermediate+", wave: "Most exposed Punta Mita break", bestTide: "mid", facing: 250, swellWindow: [190, 320], note: "Needs a local boat ride. Go before the afternoon onshore.", travel: "~30 min + boat" },
  { id: "s8", name: "Litibú", lat: 20.8085, lng: -105.4830, level: "Beginner–intermediate", wave: "Exposed beach break", bestTide: "mid", facing: 245, swellWindow: [190, 300], note: "Remote and quiet. Small days only.", travel: "~25 min drive" },
];

export const PLACES: Place[] = [
  // surf shops
  { id: "sh1", cat: "surf", shop: true, name: "Marea Surf School", gq: "Marea Surf School Sayulita", lat: 20.8693, lng: -105.4415, addr: "C. Pelicanos 5", price: "Lesson from 1,250 MXN (90 min, max 4)", hours: "9 AM–6 PM daily", note: "Soft-tops, pro boards, SUPs. La Lancha trip 800 MXN, or 1,900 with a lesson. WhatsApp +52 322-354-0303." },
  { id: "sh2", cat: "surf", shop: true, name: "Lunazul Surfing", gq: "Lunazul Surf School Sayulita", lat: 20.8688, lng: -105.4420, price: "Group ~$25–30 · private ~$60–75", note: "2-hour lessons." },
  { id: "sh3", cat: "surf", shop: true, name: "Captain Hook Surf School", gq: "Captain Hook Surf School Sayulita", lat: 20.8684, lng: -105.4418, price: "Group $30–40 · private $70–90", note: "Board and rash guard included." },
  { id: "sh4", cat: "surf", shop: true, name: "Quiverito Surf Shop", gq: "Quiverito Surf Shop Sayulita", lat: 20.8690, lng: -105.4412, price: "Foam boards ~300–400 MXN/day", note: "Rentals. Weekly rates often 15–20% off; 200–500 MXN deposit." },
  // bars, crawl order
  { id: "b1", cat: "bar", crawl: 1, name: "Escondido Bar", gq: "Escondido Bar Sayulita", lat: 20.8697, lng: -105.4396, addr: "Calle Marlin 45-A", price: "Cocktails ~$7", note: "Start at sunset. Sayulita Sunset or Penicillin #2." },
  { id: "b2", cat: "bar", crawl: 2, name: "Le Zouave", gq: "Bar Le Zouave Sayulita", lat: 20.8691, lng: -105.4397, addr: "Calle José Mariscal 3-5", price: "Margaritas ~$5 · cash", note: "Moroccan-style; habanero grapefruit margarita." },
  { id: "b3", cat: "bar", crawl: 3, name: "Cava", gq: "Cava mezcaleria Sayulita", lat: 20.8684, lng: -105.4401, addr: "Av. Revolución 54", price: "Cocktails ~$5", note: "50–100+ mezcals. Small, so go in two waves." },
  { id: "b4", cat: "bar", crawl: 4, name: "El Barrilito", gq: "El Barrilito Sayulita", lat: 20.8689, lng: -105.4405, addr: "Calle José Mariscal 9", price: "Cheap beer · cash", note: "Sports bar facing the plaza." },
  { id: "b5", cat: "bar", crawl: 5, name: "Yambak", gq: "Yambak Sayulita", lat: 20.8692, lng: -105.4409, addr: "Calle Marlin 29", price: "Craft beer from ~$4", note: "In-house brewery, main meetup spot.", nights: { 2: "2-for-1 beers", 4: "DJ", 5: "DJ", 6: "DJ", 0: "DJ" } },
  { id: "b6", cat: "bar", crawl: 6, name: "Don Pato's", gq: "Don Pato Sayulita", lat: 20.8695, lng: -105.4413, addr: "Calle Marlin 12", price: "Cocktails ~$5 · beer ~$2", hours: "~8 PM–3 AM", note: "Dance floor; the late-night finish.", nights: { 1: "Live salsa", 2: "Open mic", 3: "Rock", 4: "Funk", 5: "Rock", 6: "Cumbia", 0: "Reggae" } },
  { id: "b7", cat: "bar", name: "Lucid", gq: "Lucid bar Sayulita", lat: 20.8700, lng: -105.4418, addr: "Calle Marlin 18-A", price: "Margaritas ~$5 · cash", note: "Small cocktail bar, good for pre-drinks. Live bands." },
  { id: "b8", cat: "bar", name: "Atico", gq: "Atico Sayulita", lat: 20.8681, lng: -105.4394, addr: "Calle José Mariscal 48", price: "Cocktails ~$5.50", note: "Tamarind margarita.", nights: { 3: "Live music" } },
  { id: "b9", cat: "bar", name: "Coco's Beach Club", gq: "Coco's Beach Club Sayulita", lat: 20.8676, lng: -105.4424, addr: "Calle Gaviota 145", price: "Small cover · cash", note: "Day drinking on the sand.", nights: { 5: "Cumbia & salsa" } },
  { id: "b10", cat: "bar", name: "Selina / The Garden", gq: "Selina Sayulita", lat: 20.8672, lng: -105.4416, addr: "Calle Gaviotas Sur 12", price: "Varies", note: "Themed party nights; younger crowd." },
  { id: "b11", cat: "bar", name: "Hula Rooftop", gq: "Hula Sayulita rooftop", lat: 20.8685, lng: -105.4392, price: "—", note: "Rooftop cocktails with DJs." },
  { id: "b12", cat: "bar", name: "Aaleyah's", gq: "Aaleyah's Sayulita", lat: 20.8680, lng: -105.4400, addr: "Av. Revolución 60", price: "Michelada ~65 MXN · cash", note: "Very local. Closed Tuesdays." },
  { id: "b13", cat: "bar", name: "Bar Sanctum", gq: "Bar Sanctum Sayulita", lat: 20.8687, lng: -105.4398, price: "—", note: "Fine wine, tapas, live music." },
  // food
  { id: "f1", cat: "food", name: "Don Pedro's", gq: "Don Pedro's Sayulita", lat: 20.8686, lng: -105.4425, type: "Beachfront palapa", price: "$$$", note: "Big group dinner on the sand. Monday salsa night. Reserve for 14." },
  { id: "f2", cat: "food", name: "La Rústica", gq: "La Rustica Sayulita", lat: 20.8700, lng: -105.4402, type: "Wood-fired pizza, mezcal", price: "$$$", note: "Breakfast, lunch and dinner." },
  { id: "f3", cat: "food", name: "Tukari", gq: "Tukari Sayulita", lat: 20.8688, lng: -105.4396, type: "Garden dining", price: "$$", note: "Central garden, cocktails." },
  { id: "f4", cat: "food", name: "Bichos", gq: "Bichos Sayulita", lat: 20.8683, lng: -105.4389, type: "Creative tacos", price: "$$", note: "Adobada and mushroom tacos." },
  { id: "f5", cat: "food", name: "Tacos al Pastor Diaz", gq: "Tacos al Pastor Diaz Sayulita", lat: 20.8679, lng: -105.4404, type: "Street tacos", price: "$", note: "Tal Ivan is across the street. Late-night fuel." },
  { id: "f6", cat: "food", name: "Burrito Revolution", gq: "Burrito Revolution Sayulita", lat: 20.8684, lng: -105.4409, type: "Burritos", price: "$", note: "Fast and cheap lunch." },
  { id: "f7", cat: "food", name: "ChocoBanana", gq: "Choco Banana Sayulita", lat: 20.8690, lng: -105.4410, type: "Breakfast", price: "$", note: "Classic breakfast by the plaza." },
  { id: "f8", cat: "food", name: "Achara", gq: "Achara Sayulita", lat: 20.8697, lng: -105.4388, type: "Thai, cocktails", price: "$$", note: "Wed–Sat. Reserve by Instagram DM." },
  { id: "f9", cat: "food", name: "El Itacate", gq: "El Itacate Sayulita", lat: 20.8676, lng: -105.4396, type: "Sit-down tacos", price: "$$", note: "Hibiscus margarita." },
  { id: "f10", cat: "food", name: "Si Señor", gq: "Si Señor Sayulita", lat: 20.8664, lng: -105.4428, type: "Oceanfront", price: "$$", note: "Guacamole and beers on the beach." },
  { id: "f11", cat: "food", name: "Sayulinda Rooftop", gq: "Sayulinda Hotel Sayulita", lat: 20.8669, lng: -105.4420, type: "Rooftop pool day pass", price: "800 MXN (500 credit)", note: "10 AM–6 PM." },
  { id: "f12", cat: "food", name: "Sushi San", gq: "Sushi San Sayulita", lat: 20.8693, lng: -105.4391, type: "Sushi", price: "$$$", note: "Pricier." },
  { id: "f13", cat: "food", name: "Mary's Tacos", gq: "Mary's Tacos Sayulita", lat: 20.8686, lng: -105.4402, type: "Traditional tacos", price: "$", note: "In the heart of town." },
  { id: "f14", cat: "food", name: "Organi-K", gq: "Organi-K Sayulita", lat: 20.8682, lng: -105.4395, type: "Healthy café", price: "$$", note: "Boho breakfast spot." },
  // explore
  { id: "e1", cat: "explore", name: "Playa Malpaso", lat: 20.8825, lng: -105.4398, type: "Beach & jungle hike", note: "Trail from the north end of the beach, close to the house. Rip currents; leave before dark." },
  { id: "e2", cat: "explore", name: "Playa de los Muertos", gq: "Playa de los Muertos Sayulita", lat: 20.8618, lng: -105.4450, type: "Calm swimming beach", note: "Past the cemetery. Good snorkeling. Small cart parking fee." },
  { id: "e3", cat: "explore", name: "Playa Carricitos", gq: "Playa Carricitos Sayulita", lat: 20.8558, lng: -105.4488, type: "Sunset beach", note: "Cart to a private road, then ~20 min on foot. No vendors." },
  { id: "e4", cat: "explore", name: "Monkey Mountain", gq: "Cerro del Mono Sayulita", lat: 20.8820, lng: -105.4280, type: "Hard hike, guide advised", note: "About 4 miles, 3–4 hours round trip. Guides: WildMex, EcoHike." },
  { id: "e5", cat: "explore", name: "La Orca whale watching", gq: "La Orca de Sayulita", lat: 20.8695, lng: -105.4430, type: "Leaves from Sayulita beach", note: "8:30 AM, 12 PM or 3:30 PM. 1,600 MXN pp. WhatsApp +52 322-121-3917." },
  { id: "e6", cat: "explore", name: "Oceano Adventures", gq: "Oceano Adventures Sayulita", lat: 20.8705, lng: -105.4360, type: "Scuba (PADI)", note: "Marietas dives meet ~8:30 AM. 9 AM–5 PM daily." },
  { id: "e7", cat: "explore", name: "La Cruz marina", gq: "Marina Riviera Nayarit La Cruz de Huanacaxtle", lat: 20.7495, lng: -105.3780, type: "Boat departures", note: "Ally Cat, dive boats and catamarans.", travel: "~30–35 min drive" },
  { id: "e8", cat: "explore", name: "Islas Marietas", lat: 20.7010, lng: -105.5700, type: "Snorkel, dive, Hidden Beach", note: "Hidden Beach by swim tunnel at low tide; permit via operator. Reportedly closed Mon–Tue.", travel: "Boat from La Cruz or Punta Mita" },
  { id: "e9", cat: "explore", name: "Rincón de Guayabitos", lat: 21.0230, lng: -105.2730, type: "Coral Island snorkel", note: "Boat to Coral Island ~$8 on your own.", travel: "~40 min drive" },
  { id: "e10", cat: "explore", name: "Compostela bus stop", lat: 20.8705, lng: -105.4372, type: "Bus to PV and San Pancho", note: "By the Salud clinic. Every 20 min, 6 AM–10 PM. 46 MXN to PV." },
  { id: "e11", cat: "explore", name: "San Pancho", gq: "San Francisco Nayarit plaza", lat: 20.9000, lng: -105.4150, type: "Day trip town", note: "Quieter and more local. Taxi 200 MXN per car.", travel: "10–15 min by taxi" },
  { id: "e12", cat: "explore", name: "PV airport", lat: 20.6800, lng: -105.2540, type: "PVR", note: "Taxi ~700 MXN per car.", travel: "45–60 min" },
];

export interface Excursion {
  id: string; name: string; sub: string;
  pp?: number; mxnpp?: number; boat?: { usd?: number; mxn?: number; cap: number }; flat?: number;
  est?: boolean; day: string; on: boolean; people?: number;
}

export const EXCURSIONS: Excursion[] = [
  { id: "x1", name: "Ally Cat open-bar cruise", sub: "La Cruz marina · bus from Sayulita reported", pp: 80, est: true, day: "2026-12-17", on: true },
  { id: "x2", name: "Whale watching, La Orca", sub: "Private boat, up to 6 per boat", boat: { mxn: 10000, cap: 6 }, day: "2026-12-19", on: true },
  { id: "x3", name: "Marietas 2-tank dive (certified)", sub: "Oceano · includes ~$12 park fee", pp: 173, day: "2026-12-18", on: true, people: 4 },
  { id: "x4", name: "Discover Scuba (not certified)", sub: "Oceano · price not published", pp: 140, est: true, day: "2026-12-18", on: false, people: 4 },
  { id: "x5", name: "Group surf lesson", sub: "Marea, 90 min, max 4 per group", mxnpp: 1250, day: "2026-12-16", on: true, people: 8 },
  { id: "x6", name: "Weekly foam board rental", sub: "Main-street shops", mxnpp: 1750, day: "", on: true, people: 6 },
  { id: "x7", name: "La Lancha surf trip", sub: "Marea truck + guide", mxnpp: 800, day: "2026-12-20", on: false, people: 6 },
  { id: "x8", name: "Zipline canopy tour", sub: "From the family list", pp: 112, day: "2026-12-21", on: true },
  { id: "x9", name: "ATV jungle + tequila tasting", sub: "From the family list", pp: 109, day: "2026-12-22", on: false },
  { id: "x10", name: "Horseback beach ride", sub: "From the family list", pp: 111, day: "", on: false },
  { id: "x11", name: "Culinary + mixology workshop", sub: "From the family list", pp: 128, day: "2026-12-22", on: true },
  { id: "x12", name: "Coral Island + Guayabitos tour", sub: "Hotel pickup", pp: 130, day: "", on: false },
  { id: "x13", name: "Los Arcos snorkel", sub: "Puerto Vallarta · long drive", pp: 47, day: "", on: false },
  { id: "x14", name: "Monkey Mountain guided hike", sub: "Guide fee not published", pp: 40, est: true, day: "", on: false },
  { id: "x15", name: "Sport-fishing charter", sub: "Per boat of 6, price not published", boat: { usd: 400, cap: 6 }, est: true, day: "", on: false },
  { id: "x16", name: "Golf carts (2 × 4-seat, Kaliva)", sub: "Family quote, whole stay", flat: 993.6, day: "", on: true },
  { id: "x17", name: "Taxis for day trips", sub: "~4 cars × a few trips", flat: 150, est: true, day: "", on: true },
];

// Standing on Callisto, the outermost of Jupiter's four big moons: the places on it
// worth knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary
// names, as east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side
// that always faces Jupiter. `km` is how big a place is across.
//
// Callisto is the most cratered world known, its surface about four billion years
// old, with nothing but impacts to change it. Its craters and rings are named after
// gods, heroes and places in the myths of the far north: Norse, Saami, Finnish, Inuit
// and Siberian, as Callisto of Greek myth was turned into a bear, and set in the sky
// as the Great Bear.

import { CALLISTO_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Jupiter's middle it goes round (km), its
 * pull at the ground (times the Earth's), and how fast you'd need to go to leave it
 * (km/s).
 */
export const CALLISTO_FACTS = { size: [4821], orbitKm: 1882700, gravity: 0.126, escapeKms: 2.44 };

/** `kind`: ring (the rings round a big impact), crater, catena (a chain of craters), or point. */
export const CALLISTO_SITES = [
  {
    id: "subjupiter",
    name: "Under Jupiter",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Jupiter, where Jupiter hangs straight overhead, more than 4° across: eight times as wide as the full Moon from home. It never moves from there. Only its light changes, from a thin crescent to full and back every 17 days, as Callisto goes round it. For three years at a time, once each time round, at noon, it hides the Sun for up to nearly five hours; then for three years it never does.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Jupiter: from here Jupiter is never seen, and it never covers the Sun.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Callisto’s north pole. Jupiter sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Callisto’s south pole, never photographed close up: the map has a blank here. Jupiter sits on the horizon, half of it hidden, and never sets.",
  },
  {
    id: "valhalla",
    name: "Valhalla",
    kind: "ring",
    lat: 14.7,
    lon: -56,
    km: 3000,
    note: "The scar of the biggest impact on Callisto: a pale middle 600 km across, ringed by ridges and troughs over 3,000 km across, like the ripples round a stone dropped in a pond, frozen. It’s one of the biggest impact scars in the Solar System, found by Voyager 1 in 1979. It’s named after the hall of the Norse god Odin, where he welcomed warriors killed in battle.",
  },
  {
    id: "asgard",
    name: "Asgard",
    kind: "ring",
    lat: 32.2,
    lon: -139.9,
    km: 1400,
    note: "Callisto’s second biggest impact scar, rings of troughs round a pale middle, 1,400 km across, with the bright crater Burr on its rings. It’s named after the home of the Norse gods.",
  },
  {
    id: "adlinda",
    name: "Adlinda",
    kind: "ring",
    lat: -48.5,
    lon: -35.6,
    km: 840,
    note: "An old impact scar in the south, its faint rings partly buried under the bright ice thrown out of the younger crater Lofn, next to it. It’s named after the place at the bottom of the sea where, in Inuit myth, the souls of the dead are kept.",
  },
  {
    id: "burr",
    name: "Burr",
    kind: "crater",
    lat: 42.7,
    lon: -134.5,
    km: 75,
    note: "A young crater, 75 km across, on Asgard’s rings, with bright rays of fresh ice splashed out round it: one of the brightest spots on Callisto. It’s named after Burr, the father of the Norse god Odin, whose sons raised up the sky and shaped the Earth.",
  },
  {
    id: "doh",
    name: "Doh",
    kind: "crater",
    lat: 30.6,
    lon: -141.4,
    km: 60,
    note: "A crater in the middle of Asgard, with a dome of ice in its own middle. It’s named after the shaman who, in a story of the Kets of Siberia, made the Earth.",
  },
  {
    id: "heimdall",
    name: "Heimdall",
    kind: "crater",
    lat: -63.5,
    lon: 3,
    km: 210,
    note: "One of Callisto’s biggest craters, 210 km across, far in the south. It’s named after the Norse god who keeps watch over Bifröst, the rainbow bridge to the gods’ home.",
  },
  {
    id: "lofn",
    name: "Lofn",
    kind: "crater",
    lat: -56.5,
    lon: -22.3,
    km: 200,
    note: "A young crater 200 km across, strangely flat and shallow for its size, its bright ice splashed over the rings of Adlinda, next to it. It’s named after the Norse goddess of marriage.",
  },
  {
    id: "har",
    name: "Har",
    kind: "crater",
    lat: -3.5,
    lon: 2,
    km: 52,
    note: "An old crater, 52 km across, whose floor has slowly bulged up into a dome, as the ice under it flowed. Its neighbour Tindr is just to the east. It’s named after one of the names of Odin.",
  },
  {
    id: "tindr",
    name: "Tindr",
    kind: "crater",
    lat: -2.3,
    lon: 4.5,
    km: 76,
    note: "A crater 76 km across, with a pit in its middle where a bigger crater on the Moon would have a peak: the ice under it was softer than rock. It’s named after one of the forebears of Óttar in a Norse poem.",
  },
  {
    id: "gipul",
    name: "Gipul Catena",
    kind: "catena",
    lat: 68.5,
    lon: -54.2,
    km: 641,
    note: "A chain of craters 640 km long, from a comet that passed close to Jupiter, was torn into pieces by its pull, and hit Callisto one piece after another, as Comet Shoemaker–Levy 9 hit Jupiter in 1994. It’s named after a river in Norse myth.",
  },
];

export const callistoSiteAt = (lat, lon) => siteAt(CALLISTO_SITES, CALLISTO_RADIUS_KM, lat, lon);
export const callistoPlaceName = (lat, lon) => placeNameFrom(CALLISTO_SITES, CALLISTO_RADIUS_KM, lat, lon);

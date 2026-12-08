// Standing on Dione, the fourth of Saturn's seven big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names, as
// east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side that always
// faces Saturn. `km` is how big a place is across.
//
// Dione is a ball of ice and rock 1,120 km across, cratered on the side it leads with,
// and on the side it trails, streaked with bright cliffs of ice. Its names are from
// Virgil's Aeneid, the story of the Trojans who fled to Italy.

import { DIONE_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Saturn's middle it goes round (km), its pull
 * at the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const DIONE_FACTS = { size: [1123], orbitKm: 377400, gravity: 0.0237, escapeMs: 510 };

/** `kind`: crater, chasma (a set of cliffs and troughs), ridge, or point. */
export const DIONE_SITES = [
  {
    id: "subsaturn",
    name: "Under Saturn",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Saturn, where Saturn hangs straight overhead, 18° across: 35 times as wide as the full Moon from home. It never moves from there. Its rings are a thin, bright line across it, all but edge on.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Saturn: from here Saturn is never seen, and it never covers the Sun.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Dione’s north pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Dione’s south pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "padua",
    name: "Padua Chasmata",
    kind: "chasma",
    lat: 17.7,
    lon: 112.83,
    km: 1025,
    note: "Bright streaks across the side Dione trails behind it. Voyager’s blurry pictures made them look like wisps of frost; Cassini found they’re cliffs of ice hundreds of metres high, where the ground cracked and pulled apart, showing fresh bright ice in their walls. It’s named after Padua, the city in Italy the Trojan Antenor founded.",
  },
  {
    id: "eurotas",
    name: "Eurotas Chasmata",
    kind: "chasma",
    lat: 18,
    lon: 90,
    km: 1200,
    note: "More of the bright cliffs and troughs on the side Dione trails behind it, crossing each other: the ground has been pulled apart more than once. They’re named after the Eurotas, the river Sparta stood on.",
  },
  {
    id: "palatine",
    name: "Palatine Chasmata",
    kind: "chasma",
    lat: -48,
    lon: 44,
    km: 1100,
    note: "Bright cliffs of ice running across the south, named after the Palatine, one of the seven hills of Rome.",
  },
  {
    id: "janiculum",
    name: "Janiculum Dorsa",
    kind: "ridge",
    lat: 24.6,
    lon: -144.1,
    km: 900,
    note: "A ridge 800 km long and up to 2 km high. The ice under it sags, which shows it was warm when the ridge formed: perhaps over an ocean, which Dione may still have, deep inside. It’s named after the Janiculum, a hill across the Tiber from Rome.",
  },
  {
    id: "evander",
    name: "Evander",
    kind: "crater",
    lat: -57,
    lon: -145,
    km: 350,
    note: "Dione’s biggest crater, 350 km across, its floor bulged back up as the ice under it flowed. It’s named after Evander, the king who helped Aeneas.",
  },
  {
    id: "aeneas",
    name: "Aeneas",
    kind: "crater",
    lat: 25.89,
    lon: -46.27,
    km: 161,
    note: "A crater 161 km across, named after Aeneas, the Trojan prince who fled Troy and whose people founded Rome.",
  },
  {
    id: "dido",
    name: "Dido",
    kind: "crater",
    lat: -23.97,
    lon: -18.82,
    km: 122,
    note: "A crater 122 km across, named after Dido, the queen of Carthage who loved Aeneas.",
  },
];

export const dioneSiteAt = (lat, lon) => siteAt(DIONE_SITES, DIONE_RADIUS_KM, lat, lon);
export const dionePlaceName = (lat, lon) => placeNameFrom(DIONE_SITES, DIONE_RADIUS_KM, lat, lon);

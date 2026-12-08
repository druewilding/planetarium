// Standing on Mimas, the innermost of Saturn's seven big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names, as
// east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side that always
// faces Saturn. `km` is how big a place is across.
//
// Mimas is the smallest world that's pulled itself round, a ball of ice 400 km across,
// battered all over by craters, one of them, Herschel, a third as wide as Mimas itself.
// Its craters are named after people in the legends of King Arthur, and its long
// valleys (chasmata) after places in them, and in the Greek myths of the Titans.

import { MIMAS_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Saturn's middle it goes round (km), its pull
 * at the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const MIMAS_FACTS = { size: [396], orbitKm: 185540, gravity: 0.0065, escapeMs: 159 };

/** `kind`: crater, chasma (a long valley), catena (a chain of craters), or point. */
export const MIMAS_SITES = [
  {
    id: "subsaturn",
    name: "Under Saturn",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Saturn, where Saturn hangs straight overhead, 38° across: seventy times as wide as the full Moon from home. It never moves from there. Its rings are all but edge on, a thin bright line across it, tipping a little one way and then the other as Mimas goes round, and their shadow lies across Saturn’s clouds.",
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
    note: "Mimas’s north pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Mimas’s south pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "herschel",
    name: "Herschel",
    kind: "crater",
    lat: -1.38,
    lon: -111.76,
    km: 139,
    note: "A crater 139 km across, a third as wide as Mimas itself, with walls 5 km high and a mountain 6 km high in its middle. Whatever made it nearly broke Mimas apart: on the far side, the ground is cracked. It makes Mimas look like the Death Star from Star Wars, though the film came out three years before Voyager 1 first saw it. It’s named after William Herschel, who found Mimas in 1789.",
  },
  {
    id: "arthur",
    name: "Arthur",
    kind: "crater",
    lat: -35.4,
    lon: 163.96,
    km: 64,
    note: "One of the biggest craters on the far side from Saturn, 64 km across, named after King Arthur.",
  },
  {
    id: "morgan",
    name: "Morgan",
    kind: "crater",
    lat: 24.21,
    lon: 115.02,
    km: 43,
    note: "A crater 43 km across on the side Mimas trails behind it as it goes round, named after Morgan le Fay, King Arthur’s half-sister.",
  },
  {
    id: "camelot",
    name: "Camelot Chasma",
    kind: "chasma",
    lat: -43,
    lon: -23.4,
    km: 150,
    note: "A long valley in the southern ground, one of several Mimas’s ice cracked into, perhaps as the blow that made Herschel shook it. It’s named after Camelot, King Arthur’s castle.",
  },
  {
    id: "tintagil",
    name: "Tintagil Catena",
    kind: "catena",
    lat: -58,
    lon: 125,
    km: 130,
    note: "A chain of craters 130 km long, from bits of something torn apart, or thrown out by a bigger impact, hitting one after another. It’s named after Tintagel, in Cornwall, where King Arthur was born.",
  },
];

export const mimasSiteAt = (lat, lon) => siteAt(MIMAS_SITES, MIMAS_RADIUS_KM, lat, lon);
export const mimasPlaceName = (lat, lon) => placeNameFrom(MIMAS_SITES, MIMAS_RADIUS_KM, lat, lon);

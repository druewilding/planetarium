// Standing on Rhea, the fifth of Saturn's seven big moons and the second biggest: the
// places on it worth knowing. Latitudes and longitudes are from the IAU's gazetteer of
// planetary names, as east longitudes, from −180° to 180°; 0° N 0° E is the middle of
// the side that always faces Saturn. `km` is how big a place is across.
//
// Rhea is a ball of ice and a little rock, 1,530 km across, old and covered in craters.
// Its names are from the creation myths of peoples all over the world.

import { RHEA_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Saturn's middle it goes round (km), its pull
 * at the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const RHEA_FACTS = { size: [1527], orbitKm: 527110, gravity: 0.0269, escapeMs: 635 };

/** `kind`: crater, basin, chasma (a set of cliffs), or point. */
export const RHEA_SITES = [
  {
    id: "subsaturn",
    name: "Under Saturn",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Saturn, where Saturn hangs straight overhead, 13° across: 25 times as wide as the full Moon from home. It never moves from there. Its rings are a thin, bright line across it, opening a little and closing again as Rhea goes round.",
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
    note: "Rhea’s north pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Rhea’s south pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "inktomi",
    name: "Inktomi",
    kind: "crater",
    lat: -14.1,
    lon: -112.1,
    km: 47,
    note: "A young crater, 47 km across, splashed round with rays of fresh, bright ice, more of them on one side than the other: the brightest thing on Rhea, nicknamed “the Splat”. It’s named after Iktomi, the spider trickster of the Lakota.",
  },
  {
    id: "tirawa",
    name: "Tirawa",
    kind: "basin",
    lat: 34.2,
    lon: -151.7,
    km: 360,
    note: "An old basin 360 km across, nearly a quarter as wide as Rhea, made by something big hitting it long ago. It’s named after Tirawa, the creator of the Pawnee.",
  },
  {
    id: "mamaldi",
    name: "Mamaldi",
    kind: "basin",
    lat: 14,
    lon: 176,
    km: 480,
    note: "Rhea’s biggest basin, 480 km across, so old it’s been battered by craters till it’s hard to make out. It’s named after Mamaldi, the Nanai goddess who made Asia and the island of Sakhalin.",
  },
  {
    id: "galunlati",
    name: "Galunlati Chasmata",
    kind: "chasma",
    lat: 38,
    lon: 70,
    km: 740,
    note: "Bright cliffs of ice on the side Rhea trails behind it, as on Dione, where the ground cracked and pulled apart. They’re named after Galunlati, the land above the sky in the Cherokees’ myths.",
  },
  {
    id: "powehiwehi",
    name: "Powehiwehi",
    kind: "crater",
    lat: -8.2,
    lon: 79.6,
    km: 271,
    note: "A crater 271 km across, near the middle of the side Rhea trails behind it, named after Powehiwehi, in Hawaiian myth the mother of every creature in the sea.",
  },
];

export const rheaSiteAt = (lat, lon) => siteAt(RHEA_SITES, RHEA_RADIUS_KM, lat, lon);
export const rheaPlaceName = (lat, lon) => placeNameFrom(RHEA_SITES, RHEA_RADIUS_KM, lat, lon);

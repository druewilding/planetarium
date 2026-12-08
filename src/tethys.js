// Standing on Tethys, the third of Saturn's seven big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names, as
// east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side that always
// faces Saturn. `km` is how big a place is across.
//
// Tethys is a ball of nearly pure water ice, 1,060 km across, with a huge crater,
// Odysseus, and a canyon, Ithaca Chasma, running three quarters of the way round it.
// Its names are from Homer's Odyssey.

import { TETHYS_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Saturn's middle it goes round (km), its pull
 * at the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const TETHYS_FACTS = { size: [1062], orbitKm: 294620, gravity: 0.0149, escapeMs: 394 };

/** `kind`: crater, chasma (a canyon), or point. */
export const TETHYS_SITES = [
  {
    id: "subsaturn",
    name: "Under Saturn",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Saturn, where Saturn hangs straight overhead, 23° across: 45 times as wide as the full Moon from home. It never moves from there. Its rings tip a little one way and then the other as Tethys goes round, opening into a thin, bright ellipse.",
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
    note: "Tethys’s north pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Tethys’s south pole. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "odysseus",
    name: "Odysseus",
    kind: "crater",
    lat: 32.82,
    lon: -128.89,
    km: 445,
    note: "A crater 445 km across, two fifths as wide as Tethys itself, on the side it leads with: one of the biggest craters on any moon. Its floor has since bulged back up, nearly to the height of the ground round it, as the ice slowly flowed, so it’s shallow for its size. It’s named after Odysseus, the hero of Homer’s Odyssey.",
  },
  {
    id: "ithaca",
    name: "Ithaca Chasma",
    kind: "chasma",
    lat: -14,
    lon: -6.1,
    km: 1219,
    note: "A canyon up to 100 km wide and 3 km deep, running from north to south across the side facing Saturn, three quarters of the way round Tethys. It may have cracked open as Tethys’s ocean, long ago, froze and swelled. It’s named after Ithaca, the island Odysseus was king of.",
  },
  {
    id: "penelope",
    name: "Penelope",
    kind: "crater",
    lat: -10.83,
    lon: 110.78,
    km: 208,
    note: "A crater 208 km across on the side Tethys trails behind it, named after Penelope, Odysseus’s faithful wife, who waited 20 years for him to come home.",
  },
  {
    id: "telemachus",
    name: "Telemachus",
    kind: "crater",
    lat: 54,
    lon: 20.62,
    km: 92,
    note: "A crater 92 km across in the north, named after Telemachus, Odysseus’s son.",
  },
  {
    id: "melanthius",
    name: "Melanthius",
    kind: "crater",
    lat: -58.5,
    lon: 167.39,
    km: 250,
    note: "A crater 250 km across in the south of the far side, with mountains in its middle. It’s named after Melanthius, the disloyal goatherd who insulted Odysseus.",
  },
];

export const tethysSiteAt = (lat, lon) => siteAt(TETHYS_SITES, TETHYS_RADIUS_KM, lat, lon);
export const tethysPlaceName = (lat, lon) => placeNameFrom(TETHYS_SITES, TETHYS_RADIUS_KM, lat, lon);

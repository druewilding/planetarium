// Standing on Charon, Pluto's big moon: the places on it worth knowing. Latitudes and
// longitudes are from the IAU's gazetteer of planetary names, as east longitudes, from
// −180° to 180°, with the north pole on the same side as Pluto's; 0° N 0° E is the middle
// of the side that always faces Pluto. `km` is how big a place is across.
//
// New Horizons flew past in July 2015 and saw the side facing Pluto closely, the far side
// dimly, and the south not at all, past about 30° S: it was in a night decades long. Its
// names are of journeys and travellers in stories, books and films, and their vessels.

import { CHARON_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Pluto's middle it goes round (km), its pull at
 * the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const CHARON_FACTS = { size: [1212], orbitKm: 19596, gravity: 0.029, escapeMs: 590 };

/**
 * `kind`: region, plain, mountain, chasma (a canyon), crater, or point.
 */
export const CHARON_SITES = [
  {
    id: "subpluto",
    name: "Under Pluto",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Pluto, where Pluto hangs straight overhead, 7° across: 14 times as wide as the full Moon from home. It never moves from there, and Charon never moves in Pluto’s sky either: each keeps one face to the other.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Pluto: from here Pluto is never seen. New Horizons saw this side only dimly, from far off.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Charon’s north pole, in the middle of Neverland Regio, its dark red cap. Since 1988 the Sun has circled the sky here without setting, and it won’t set again until 2109. Only the top fifth of Pluto shows over the horizon, and it never moves.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Charon’s south pole, in a night that began in 1988 and lasts until 2109. New Horizons couldn’t see it, but caught it faintly by the light of Pluto, and it looks dark and red too, as the north pole is. Only the top fifth of Pluto shows over the horizon, and it never moves.",
  },
  {
    id: "neverland",
    name: "Neverland Regio",
    kind: "region",
    lat: 85,
    lon: 60,
    km: 465,
    note: "The dark red cap over Charon’s north pole, which the New Horizons team nicknamed Mordor. Pluto’s air leaks away into space, and some of its methane drifts across to Charon. Over the pole, in the long winter night, it’s cold enough to freeze there, and when the Sun comes back, its light slowly turns it into a reddish tar. Named after the island Peter Pan flies to.",
  },
  {
    id: "vulcan",
    name: "Vulcan Planitia",
    kind: "plain",
    lat: -10,
    lon: 15,
    km: 1100,
    note: "Smooth plains over the south of the side facing Pluto, the New Horizons team’s nickname (not yet the IAU’s): younger than the cratered north, flooded by icy slush long ago, when an ocean under Charon’s crust froze, swelled and broke through. Here and there a lone mountain stands up out of them, in a moat.",
  },
  {
    id: "kubrick",
    name: "Kubrick Mons",
    kind: "mountain",
    lat: 3.6,
    lon: 30.8,
    km: 40,
    note: "A mountain about 3 km high, standing alone in a moat a kilometre or two deep, as if its weight had pressed the ground round it down while it was still soft. Named after Stanley Kubrick, who made the film 2001: A Space Odyssey.",
  },
  {
    id: "clarke",
    name: "Clarke Montes",
    kind: "mountain",
    lat: -5.12,
    lon: 7.05,
    km: 75,
    note: "Mountains standing up out of the plains, each in its own moat. Named after Arthur C. Clarke, who wrote 2001: A Space Odyssey.",
  },
  {
    id: "butler",
    name: "Butler Mons",
    kind: "mountain",
    lat: -9.48,
    lon: 38.74,
    km: 91,
    note: "Another lone mountain in the southern plains. Named after Octavia E. Butler, whose stories tell of people leaving the Earth.",
  },
  {
    id: "argo",
    name: "Argo Chasma",
    kind: "chasma",
    lat: 27.8,
    lon: 80.4,
    km: 355,
    note: "A canyon several kilometres deep, part of a belt of canyons right round Charon, longer than the Grand Canyon is on the Earth and far deeper. They split open when an ocean under Charon’s crust froze, and the ice, swelling as water does when it freezes, cracked the crust apart. Named after Jason’s ship, the Argo.",
  },
  {
    id: "mandjet",
    name: "Mandjet Chasma",
    kind: "chasma",
    lat: 4.8,
    lon: -65.6,
    km: 385,
    note: "A canyon on the belt that runs round Charon, between the rough, cratered north and the smooth plains of the south. Named after the boat that carries the Sun god Ra across the sky in Egyptian myth.",
  },
  {
    id: "caleuche",
    name: "Caleuche Chasma",
    kind: "chasma",
    lat: 72.5,
    lon: -118.2,
    km: 400,
    note: "A long canyon near the north pole, at the edge of the dark red cap. Named after a ghost ship in the legends of Chiloé, in Chile.",
  },
  {
    id: "dorothy",
    name: "Dorothy",
    kind: "crater",
    lat: 58.53,
    lon: 40.58,
    km: 261,
    note: "The biggest crater on Charon, 260 km across, at the edge of the dark red cap. Named after Dorothy, who was blown to the land of Oz.",
  },
];

/** The site you're at or near (a canyon, a mountain, the red cap: see sites.js), or null. */
export const charonSiteAt = (lat, lon) => siteAt(CHARON_SITES, CHARON_RADIUS_KM, lat, lon);

/** A name for a place on Charon: the site it's at, on, near or in, or else its latitude and longitude. */
export const charonPlaceName = (lat, lon) => placeNameFrom(CHARON_SITES, CHARON_RADIUS_KM, lat, lon);

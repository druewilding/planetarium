// Standing on Triton, Neptune's one big moon: the places on it worth knowing. Latitudes
// and longitudes are from the IAU's gazetteer of planetary names, as east longitudes,
// from −180° to 180°; 0° N 0° E is the middle of the side that always faces Neptune.
// Triton goes round backwards, so, as on Uranus's moons, its north pole (the IAU's, on
// Neptune's north side) is down its orbit's pole, and the side it leads with is at 90° E.
// `km` is how big a place is across, roughly: the gazetteer doesn't give Triton's.
//
// Only one spacecraft has been here: Voyager 2, which flew past in August 1989, when the
// south pole faced the Sun. It saw the south, and the north only as far as 45° N in
// places, so every named place is there. The names are of water: water spirits,
// sea monsters, sacred rivers, lakes and islands, from myths all over the world.

import { TRITON_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Neptune's middle it goes round (km), its pull at
 * the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const TRITON_FACTS = { size: [2707], orbitKm: 354760, gravity: 0.0794, escapeMs: 1455 };

/**
 * `kind`: region, plain (planitia), highland (planum), patera, crater, macula (a dark
 * spot), sulcus (a grooved band), plume (a geyser seen erupting), or point. `area`: where
 * it's named over, if not round its dot (see siteAt).
 */
export const TRITON_SITES = [
  {
    id: "subneptune",
    name: "Under Neptune",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Neptune, where Neptune hangs straight overhead, 8° across: 15 times as wide as the full Moon from home. It never moves from there, while the stars wheel past behind it.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Neptune: from here Neptune is never seen, and it never covers the Sun. Voyager 2 saw hardly any of this side.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Triton’s north pole, never seen: when Voyager 2 flew past in 1989 it was in a night decades long, and it still is. The Sun won’t rise here again until the late 2040s. Neptune sits on the horizon, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Triton’s south pole, in the middle of its cap of frozen nitrogen. In 2000 the Sun stood 50° up here all day, as high as it ever gets, and it hasn’t set since the early 1950s: it circles the sky every five days 21 hours without setting, slowly lower year by year, until it sets in the 2040s. Neptune sits on the horizon, half of it hidden.",
  },
  {
    id: "uhlanga",
    name: "Uhlanga Regio",
    kind: "region",
    lat: -37,
    lon: -3,
    km: 1200,
    // (Named round the pole, out to about 14° S, the cap's edge where Voyager saw it: 76° of
    // Triton's 1,353 km radius is about 1,800 km.)
    area: { lat: -90, lon: 0, km: 3590 },
    note: "The south polar cap: frozen nitrogen and methane, pale and a little pink, from the reddish stuff that sunlight slowly makes of the methane. Across it run dozens of dark streaks, all pointing the same way, north-east: dust thrown up by geysers and laid down by the wind in the thin air. It’s −235 °C here, one of the coldest surfaces ever measured.",
  },
  {
    id: "hili",
    name: "Hili",
    kind: "plume",
    lat: -57,
    lon: 35,
    note: "One of the two geysers Voyager 2 saw erupting: a thin column of nitrogen gas and dark dust going straight up 8 km, then blown sideways in the thin air, trailing 150 km downwind. Sunlight shining through the clear nitrogen ice may warm dark stuff beneath it, until the gas bursts out.",
  },
  {
    id: "mahilani",
    name: "Mahilani",
    kind: "plume",
    lat: -50.5,
    lon: -0.5,
    note: "The other geyser Voyager 2 saw erupting, like Hili, near where the Sun was then overhead: a dark column about 8 km high, its top drawn out by the wind into a long plume.",
  },
  {
    id: "akupara",
    name: "Akupara Maculae",
    kind: "macula",
    lat: -27.5,
    lon: 63,
    km: 200,
    note: "Dark patches near the edge of the cap, each ringed by a bright halo of fresh frost, like a leopard’s spots. No one is sure what they are.",
  },
  {
    id: "mazomba",
    name: "Mazomba",
    kind: "crater",
    lat: -18.5,
    lon: 63.5,
    km: 27,
    note: "The biggest crater known on Triton, only 27 km across. Triton has hardly any craters: its ground is young, perhaps only tens of millions of years old, wiped clean again and again by its ice welling up and freezing.",
  },
  {
    id: "bubembe",
    name: "Bubembe Regio",
    kind: "region",
    lat: 18,
    lon: -25,
    km: 1200,
    note: "“Cantaloupe terrain”: ground crowded with round dimples 30 or 40 km across, crossed by ridges, like the skin of a melon. It’s known nowhere else. The dimples may be where blobs of warmer ice rose up from inside Triton, as wax does in a lava lamp.",
  },
  {
    id: "slidr",
    name: "Slidr Sulci",
    kind: "sulcus",
    lat: 23.5,
    lon: -10,
    km: 500,
    note: "Ridges running hundreds of kilometres across the cantaloupe terrain, each a pair of ridges with a groove down its middle, like Europa’s: where Triton’s icy crust was pulled apart, and squeezed back together.",
  },
  {
    id: "cipango",
    name: "Cipango Planum",
    kind: "highland",
    lat: 11.5,
    lon: 34,
    km: 500,
    note: "Smooth plains of ice, with few craters, that look as if they flowed out over the ground around them: perhaps from ice volcanoes, which erupt water and ammonia instead of lava. Named after the island of gold Marco Polo wrote of.",
  },
  {
    id: "leviathan",
    name: "Leviathan Patera",
    kind: "patera",
    lat: 17,
    lon: 28.5,
    km: 80,
    note: "A pit at the top of a wide, low rise, with smooth flows spreading away from it: perhaps the vent of an ice volcano.",
  },
  {
    id: "ruach",
    name: "Ruach Planitia",
    kind: "plain",
    lat: 28,
    lon: 24,
    km: 200,
    note: "A walled plain: a flat floor of smooth ice, inside a rim of terraces, like a lake of lava frozen solid. Perhaps that’s what it is, but of icy slush, welled up from inside Triton and frozen.",
  },
  {
    id: "tuonela",
    name: "Tuonela Planitia",
    kind: "plain",
    lat: 34,
    lon: 14.5,
    km: 300,
    note: "Another walled plain, its smooth, flat floor perhaps flooded with icy slush from inside Triton, then frozen. Named after the land of the dead in Finnish myth, across a black river.",
  },
];

/** The site you're at or near (a geyser, a crater, the cap: see sites.js), or null. */
export const tritonSiteAt = (lat, lon) => siteAt(TRITON_SITES, TRITON_RADIUS_KM, lat, lon);

/** A name for a place on Triton: the site it's at, on, near or in, or else its latitude and longitude. */
export const tritonPlaceName = (lat, lon) => placeNameFrom(TRITON_SITES, TRITON_RADIUS_KM, lat, lon);

// Standing on Mercury: the places on it worth knowing, and the numbers for its
// odd days and years. Latitudes and longitudes are as the IAU's gazetteer of
// planetary names has them (east longitudes, here from −180° to 180°); `km` is
// how big a place is across (or, for a cliff, how long).

import { MERCURY_RADIUS_KM } from "./constants.js";
import { formatLatLon, placeNameFrom, siteAt } from "./sites.js";

/** How long Mercury takes to go round the Sun, in Earth days. */
export const MERCURY_YEAR_DAYS = 87.969;
/** How long it takes to turn once against the stars. */
export const MERCURY_SPIN_DAYS = 58.646;
/** Sunrise to sunrise: three turns take two years, and see one day. */
export { MERCURY_DAY_DAYS } from "./constants.js";
/** Nearest the Sun, and furthest from it (million km). */
export const MERCURY_PERIHELION_MKM = 46.0;
export const MERCURY_APHELION_MKM = 69.8;

/**
 * `kind`: landing (where MESSENGER came down), crater, basin (a crater so big
 * it's a landscape of its own), plain, scarp (a cliff) or point.
 */
export const MERCURY_SITES = [
  {
    id: "messenger",
    name: "MESSENGER",
    kind: "landing",
    lat: 54.4398,
    lon: -149.8795,
    year: 2015,
    note: "MESSENGER, the first spacecraft to go round Mercury, mapped all of it over four years. With its fuel gone, it crashed here on purpose on 30 April 2015, at almost 4 km a second, leaving a new crater about 16 m across.",
  },
  {
    id: "caloris",
    name: "Caloris Basin",
    kind: "basin",
    lat: 31.6525,
    lon: 161.9848,
    km: 1550,
    note: "One of the biggest craters in the solar system, about 1,550 km across, ringed by mountains up to 2 km high and filled with old lava. Its name means heat: it’s near one of the two places where the Sun is overhead when Mercury’s nearest it, the hottest places on the planet. On the opposite side of Mercury, the shock of the impact that made it seems to have broken the ground into jumbled hills.",
  },
  {
    id: "rachmaninoff",
    name: "Rachmaninoff",
    kind: "crater",
    lat: 27.6609,
    lon: 57.3702,
    km: 305,
    note: "A crater with a ring of mountains inside its rim, its floor covered by some of the youngest lava on Mercury. Most of Mercury’s craters are named after artists, writers and composers.",
  },
  {
    id: "rembrandt",
    name: "Rembrandt Basin",
    kind: "basin",
    lat: -32.8916,
    lon: 87.8657,
    km: 716,
    note: "One of the biggest craters on Mercury, about four billion years old, first seen as MESSENGER flew past in 2008. Ridges and troughs run across its floor in a pattern like the spokes of a wheel.",
  },
  {
    id: "beethoven",
    name: "Beethoven Basin",
    kind: "basin",
    lat: -20.8625,
    lon: -124.2103,
    km: 630,
    note: "A huge old crater, its floor flooded with lava, named after Ludwig van Beethoven.",
  },
  {
    id: "tolstoj",
    name: "Tolstoj Basin",
    kind: "basin",
    lat: -16.2329,
    lon: -164.6371,
    km: 355,
    note: "One of the oldest big craters on Mercury still easy to make out.",
  },
  {
    id: "kuiper",
    name: "Kuiper",
    kind: "crater",
    lat: -11.3363,
    lon: -31.3203,
    km: 62,
    note: "A young crater, among the brightest places on Mercury, with rays of splashed rock across the plains round it. It’s named after Gerard Kuiper, one of the team behind Mariner 10’s cameras, who died the year before it took the first close-up photos of Mercury, in 1974.",
  },
  {
    id: "hokusai",
    name: "Hokusai",
    kind: "crater",
    lat: 57.8402,
    lon: 16.6496,
    km: 114,
    note: "A young crater with bright rays of splashed rock reaching over a thousand kilometres across the planet, named after Katsushika Hokusai, who painted the Great Wave.",
  },
  {
    id: "debussy",
    name: "Debussy",
    kind: "crater",
    lat: -33.9513,
    lon: 12.5377,
    km: 81,
    note: "A young crater with long bright rays of splashed rock.",
  },
  {
    id: "raditladi",
    name: "Raditladi",
    kind: "crater",
    lat: 27.1533,
    lon: 119.0633,
    km: 258,
    note: "A young crater with a ring of mountains inside it, and long, narrow troughs on its floor.",
  },
  {
    id: "borealis",
    name: "Borealis Planitia",
    kind: "plain",
    lat: 67.3,
    lon: 32.6,
    km: 1500,
    note: "Smooth plains of old lava across the far north: floods of it once covered about a twentieth of Mercury.",
  },
  {
    id: "discovery",
    name: "Discovery Rupes",
    kind: "scarp",
    lat: -54.7,
    lon: -37.2415,
    km: 412,
    note: "A cliff a few hundred kilometres long and over a kilometre high. As Mercury’s huge iron core cooled, the whole planet shrank by several kilometres, and its crust buckled into cliffs like this, all over it.",
  },
  {
    id: "hunkal",
    name: "Hun Kal",
    kind: "crater",
    lat: -0.4551,
    lon: -20.0089,
    km: 1.1,
    note: "A crater only a kilometre across that sets where longitude 0° is on Mercury: it’s at 20° W, and its name means twenty in Maya.",
  },
  {
    id: "prokofiev",
    name: "Prokofiev",
    kind: "crater",
    lat: 85.7726,
    lon: 62.9216,
    km: 112,
    note: "So near the north pole that the Sun never shines on parts of its floor, which stay colder than −170 °C: MESSENGER found ice there, on the planet nearest the Sun.",
  },
  {
    id: "chaomengfu",
    name: "Chao Meng-Fu",
    kind: "crater",
    lat: -88.4244,
    lon: -156.3585,
    km: 141,
    note: "A big crater right by the south pole, its floor in shadow for ever. Radar from the Earth sees it shine like ice.",
  },
  {
    id: "hot",
    name: "0° N 0° E",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "One of Mercury’s two hot poles (the other is at 180°): every other time Mercury’s nearest the Sun, the Sun’s straight overhead here, three times as wide as from the Earth. It stops there, goes back a little, and then on again, as Mercury’s quick swing round the Sun outruns its slow turning.",
  },
  {
    id: "hot180",
    name: "Hot pole, 180°",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The other hot pole: here the Sun stands still overhead, at its biggest and brightest, the other times Mercury’s nearest it. The ground reaches about 430 °C at noon, hot enough to melt lead.",
  },
  {
    id: "warm",
    name: "Warm pole, 90° E",
    kind: "point",
    lat: 0,
    lon: 90,
    note: "When Mercury’s nearest the Sun, the Sun is on the horizon here, and as it stops and goes back for a while, it sinks until only a sliver’s left, and climbs back up for a week before it sets. A degree or so either side it really does set, rise again a week later, and set once more. The next time Mercury’s nearest the Sun, it’s the other way round, at sunrise.",
  },
  {
    id: "warm270",
    name: "Warm pole, 90° W",
    kind: "point",
    lat: 0,
    lon: -90,
    note: "When Mercury’s nearest the Sun, the Sun is on the horizon here, and as it stops and goes back for a while, it rises, sinks back until only a sliver’s left, and then climbs on. A degree or so either side it really does rise, set again a week later, and rise once more. The next time Mercury’s nearest the Sun, it’s the other way round, at sunset.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Mercury’s hardly tilted at all (about a thirtieth of a degree, less than any other planet), so there are no seasons, and at the poles the Sun only ever skims along the horizon.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "The middle of the Sun is never more than a thirtieth of a degree above or below the horizon here, so crater floors nearby are always in shadow, cold enough to keep ice.",
  },
];

export const mercurySiteAt = (lat, lon) => siteAt(MERCURY_SITES, MERCURY_RADIUS_KM, lat, lon);
export const mercuryPlaceName = (lat, lon) => placeNameFrom(MERCURY_SITES, MERCURY_RADIUS_KM, lat, lon);
export const formatMercuryLatLon = formatLatLon;

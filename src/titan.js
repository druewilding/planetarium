// Standing on Titan, Saturn's biggest moon: the places on it worth knowing. Latitudes and
// longitudes are from the IAU's gazetteer of planetary names, as east longitudes, from
// −180° to 180°; 0° N 0° E is the middle of the side that always faces Saturn. `km` is
// how big a place is across.
//
// Titan is bigger than Mercury, under air half as thick again as the Earth's, and so
// cold (−179 °C) that methane falls as rain, runs in rivers, and fills lakes and seas.
// Its ground is ice as hard as rock, under sand and dunes of dark grains that fell out
// of the haze. Its seas are named after sea monsters, its lakes after lakes on the
// Earth, its bright and dark lands after paradises and goddesses of happiness, and its
// craters after gods of wisdom. The haze and what's on the way down through it are in
// titanair.js.

import { TITAN_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Saturn's middle it goes round (km), its pull
 * at the ground (times the Earth's), and how fast you'd need to go to leave it (km/s).
 */
export const TITAN_FACTS = { size: [5149], orbitKm: 1221870, gravity: 0.138, escapeKms: 2.64 };

/** `kind`: landing, sea, lake, region, crater, patera (perhaps an ice volcano), or point. */
export const TITAN_SITES = [
  {
    id: "subsaturn",
    name: "Under Saturn",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Saturn. Above the haze, Saturn would hang straight overhead, nearly 6° across, eleven times as wide as the full Moon from home; from the ground, the haze hides it completely.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Saturn: from here Saturn could never be seen, even without the haze, and it never covers the Sun.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Titan’s north pole, among its seas and lakes: nearly all of Titan’s liquid is in the far north. Titan is tipped with Saturn, so its seasons last over seven years: here, winter brings a darker hood of haze, and summer clouds and rain.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Titan’s south pole. Its lakes are fewer and smaller than the north’s, and many are dry: Titan’s summers are hotter in the south, where it’s nearer the Sun then, and the methane has been slowly carried north.",
  },
  {
    id: "huygens",
    name: "Huygens",
    kind: "landing",
    year: 2005,
    lat: -10.57,
    lon: 167.67,
    note: "On 14 January 2005, ESA’s Huygens probe, carried there by Cassini, floated down here on its parachutes for two and a half hours, and landed at 16 km an hour, like something dropped from a metre up: the furthest landing ever made from the Earth. It came down on a flat, damp plain like wet sand, strewn with rounded pebbles of ice the size of potatoes, smoothed by flowing methane, perhaps a dried-up riverbed. It sent back pictures and measurements for over an hour on the ground before Cassini went below the horizon.",
  },
  {
    id: "kraken",
    name: "Kraken Mare",
    kind: "sea",
    lat: 68,
    lon: 50,
    km: 1170,
    note: "Titan’s biggest sea, bigger than the Caspian Sea, of liquid methane and ethane, hundreds of metres deep in places. Cassini saw sunlight glint off it, as off the sea at home: its surface is mostly as smooth as glass, ruffled now and then by the wind. It’s named after the Kraken, the sea monster of Norwegian legend.",
  },
  {
    id: "ligeia",
    name: "Ligeia Mare",
    kind: "sea",
    lat: 79.7,
    lon: 112.1,
    km: 500,
    note: "Titan’s second biggest sea, nearly all methane, up to 160 m deep, and so clear that Cassini’s radar reached its floor. Bright patches came and went on it, the “magic islands”: perhaps waves, or bubbles, or floating solids. It’s named after Ligeia, one of the sirens of Greek myth.",
  },
  {
    id: "punga",
    name: "Punga Mare",
    kind: "sea",
    lat: 85.1,
    lon: 20.3,
    km: 380,
    note: "The third biggest sea, nearest the north pole. It’s named after Punga, in Māori myth the father of sharks and lizards.",
  },
  {
    id: "ontario",
    name: "Ontario Lacus",
    kind: "lake",
    lat: -72,
    lon: 177,
    km: 235,
    note: "The biggest lake in the south, a shallow pool of methane and ethane in a flat basin, its shores shifting as it dries and fills. Cassini found it in 2005, the first liquid seen on Titan. It’s named after Lake Ontario.",
  },
  {
    id: "xanadu",
    name: "Xanadu",
    kind: "region",
    lat: -15,
    lon: -100,
    km: 3400,
    note: "A bright land as big as Australia, the first thing ever made out on Titan’s ground, through the haze, by the Hubble Space Telescope in 1994. It’s rugged, cut by valleys and mountains of ice, and channels where methane rain has flowed. It’s named after Xanadu, in Coleridge’s poem Kubla Khan.",
  },
  {
    id: "shangrila",
    name: "Shangri-La",
    kind: "region",
    lat: -10,
    lon: -165,
    km: 3000,
    note: "A dark sea of dunes round the equator, the biggest on Titan, its dunes up to 100 m high and hundreds of kilometres long, in lines like the dunes of the Namib, but made of dark grains of the haze’s soot, not of rock. It’s named after Shangri-La, the hidden paradise in James Hilton’s novel Lost Horizon.",
  },
  {
    id: "belet",
    name: "Belet",
    kind: "region",
    lat: -5,
    lon: 105,
    km: 2500,
    note: "A dark sea of dunes round the equator, on the side Titan trails behind it. It’s named after the Malay afterworld, reached by a bridge lined with flowers.",
  },
  {
    id: "selk",
    name: "Selk",
    kind: "crater",
    lat: 7,
    lon: 161,
    km: 80,
    note: "A young crater 80 km across, on the edge of the dunes. NASA’s Dragonfly, a drone the size of a car, is due to land near here in the mid 2030s and fly from place to place, sampling the ground: the crater’s floor may once have held liquid water, melted by the impact, mixed with the haze’s chemicals. It’s named after Selk, an Egyptian goddess.",
  },
  {
    id: "menrva",
    name: "Menrva",
    kind: "crater",
    lat: 20.1,
    lon: -87.2,
    km: 392,
    note: "Titan’s biggest crater, 392 km across. It has few craters for its size: winds, rain and dunes soon wear them away. It’s named after Menrva, the Etruscan goddess of wisdom.",
  },
  {
    id: "sotra",
    name: "Sotra Patera",
    kind: "patera",
    lat: -14.54,
    lon: -40,
    km: 40,
    note: "A pit 1.7 km deep beside a mountain, Doom Mons, 1.5 km high: perhaps an ice volcano, where water, not lava, once poured out. It’s named after Sotra, an island off Norway.",
  },
];

export const titanSiteAt = (lat, lon) => siteAt(TITAN_SITES, TITAN_RADIUS_KM, lat, lon);
export const titanPlaceName = (lat, lon) => placeNameFrom(TITAN_SITES, TITAN_RADIUS_KM, lat, lon);

// What you find at each of the height buttons' stops (km above the ground: see `stops` in
// worlds.js), going down as Huygens did.
const HEIGHT_NOTES = {
  350: "Above the haze, in nearly black sky: Titan below you is a fuzzy orange ball, its ground hidden, and round its edge a thin rim of bluer haze, high above the rest. Huygens fell in here from space, slowed by its heat shield from 20,000 km an hour.",
  250: "In the top of the haze, the orange soot made where sunlight breaks up methane high above you. The sky is turning orange, and the stars are fading. It’s about −90 °C, warmer than lower down.",
  150: "In the haze: Huygens opened its parachutes about here. Above you it’s orange and murky; below, still no sign of the ground.",
  45: "At the top of the lower air, the coldest place in it, at −203 °C. The haze still lies thick over you; below, methane clouds can form, and it can rain.",
  30: "Out of the bottom of the haze: Huygens first saw the ground about here, dark plains with bright hills cut by branching channels, like river valleys on the Earth, cut by methane rain.",
  10: "Ten kilometres up, in thicker air, about as thick as at home: Huygens may have drifted through a fine drizzle of methane about here. The sky is a dim orange all round, a little brighter where the Sun is.",
  1: "Just above the ground, in air half as thick again as the Earth’s and so cold that it’s four times as dense: with Titan’s weak pull, you could fly in it with wings strapped to your arms. The light is a dull orange, about a thousandth of a sunny day at home.",
};

/** A few words on what's round you `km` above Titan's ground, at the nearest of the height stops. */
export function titanHeightNote(km) {
  const stop = Object.keys(HEIGHT_NOTES).reduce((a, b) => (Math.abs(b - km) < Math.abs(a - km) ? b : a));
  return HEIGHT_NOTES[stop];
}

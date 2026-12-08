// Over Saturn (and in it): the places in its clouds worth knowing, its bands, and the
// numbers for its days and years.
//
// Saturn has no ground, and its clouds don't keep still, as Jupiter's don't (see
// jupiter.js): each band goes round at its own speed. Its map (Hubble's, from 2026,
// with the north from 2022: see tools/fetch-saturn-map.sh) is a snapshot, and its
// longitudes here are the IAU's System III (see saturnAxes in worlds.js): east, from
// −180° to 180°. Latitudes are planetocentric (seen from its middle), as worlds.js
// places things everywhere: the astronomers' planetographic latitudes, square to its
// squashed surface, are a little further from the equator, by up to 6°. `km` is how big
// a place is across.

import { SATURN_RADIUS_KM } from "./constants.js";
import { kmText } from "./jupiter.js";
import { SATURN_CLOUDS } from "./saturnair.js";
import { siteAt } from "./sites.js";

/** How long Saturn takes to go round the Sun, in Earth days (29 and a half years). */
export const SATURN_YEAR_DAYS = 10759.22;
/** How long it takes to turn once (System III: its magnetic field's, as Voyager timed it), 10 hours 39 minutes 22 seconds. */
export const SATURN_SPIN_DAYS = 0.4440092;
/** Sunrise to sunrise. */
export { SATURN_DAY_DAYS } from "./constants.js";
/** Nearest the Sun, and furthest from it (million km). */
export const SATURN_PERIHELION_MKM = 1352.6;
export const SATURN_APHELION_MKM = 1514.5;
/** How far its axis is tilted (degrees), and its pull at the top of the clouds (times the Earth's). */
export const SATURN_FACTS = { tilt: 26.7, gravity: 1.07 };

/** (1 − f)², f being how squashed it is: for turning planetographic latitudes into planetocentric. */
const SQUASH = (54364 / 60268) ** 2;
/** A planetographic latitude (degrees), as the astronomers give them, as a planetocentric one. */
export const centric = (lat) => (Math.atan(SQUASH * Math.tan((lat * Math.PI) / 180)) * 180) / Math.PI;

/**
 * The bands of cloud, from north to south, each running all the way round: `to`, their
 * southern edge (planetographic degrees, roughly: they're fainter than Jupiter's, and
 * shift with the seasons).
 */
const BANDS = [
  { name: "North Polar Region", to: 63 },
  { name: "North Temperate Zone", to: 45 },
  { name: "North Temperate Belt", to: 33 },
  { name: "North Tropical Zone", to: 25 },
  { name: "North Equatorial Belt", to: 15 },
  { name: "Equatorial Zone", to: -15 },
  { name: "South Equatorial Belt", to: -25 },
  { name: "South Tropical Zone", to: -33 },
  { name: "South Temperate Belt", to: -45 },
  { name: "South Temperate Zone", to: -63 },
  { name: "South Polar Region", to: -90 },
];

/** The band of cloud at a (planetocentric) latitude. */
export function saturnBand(lat) {
  return BANDS.find((b) => lat >= centric(b.to)) ?? BANDS[BANDS.length - 1];
}

/**
 * `kind`: storm (round a pole, its edge `km` across), track (a latitude storms break
 * out along: its dot is anywhere along it, with the `year` of the last big one), zone
 * or belt (a band all the way round), landing (where something came down into it, in
 * `year`) or point.
 */
export const SATURN_SITES = [
  {
    id: "hexagon",
    name: "Hexagon",
    kind: "storm",
    lat: 90,
    lon: 0,
    km: 29000,
    note: "A six-sided jet stream round the north pole, each side longer than the Earth is wide, its winds blowing at over 300 km an hour. Voyager’s pictures showed it in 1981, and it has kept its shape ever since: no one is sure why it has six sides, though spinning fluids in the lab can make such shapes. Cassini watched the inside of it turn from blue to gold as spring came to the north and the sunlight made a haze.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "In the middle of the hexagon a storm like a hurricane sits right on the pole, its eye 2,000 km across, its winds up to 500 km an hour. Saturn is tipped nearly 27°, and its rings with it, so the poles have seasons of 15 years of sunlight, then 15 of night.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Cassini found a storm like a hurricane here in 2006, its eye 8,000 km across, ringed by towering clouds 30 to 75 km high, casting shadows inwards: the first eye seen on any planet but the Earth. Unlike a hurricane, it doesn’t wander: it’s stuck to the pole.",
  },
  {
    id: "gws",
    name: "Great White Spot of 2010",
    kind: "track",
    year: 2010,
    lat: 33,
    lon: 0,
    note: "In December 2010 a white storm burst up through the clouds along this latitude, grew bigger than the Earth, and within two months its tail had wrapped all the way round Saturn. Cassini heard its lightning on its radio, up to ten flashes a second, and it raged until the following August. Storms like it come every 30 years or so, about once a Saturn year: they were seen from the Earth in 1876, 1903, 1933, 1960 and 1990.",
  },
  {
    id: "stormalley",
    name: "Storm Alley",
    kind: "track",
    year: 2004,
    lat: -35,
    lon: 0,
    note: "A band where Cassini found storm after storm, from 2004 to 2008, while it was summer in the south. The biggest, the Dragon Storm, flashed with lightning far stronger than the Earth’s, crackling on Cassini’s radio like static on an AM radio.",
  },
  {
    id: "cassini",
    name: "Cassini",
    kind: "landing",
    year: 2017,
    lat: 9.4,
    lon: -53,
    note: "On 15 September 2017, after 13 years going round Saturn, the Cassini spacecraft dived into it here, on purpose, at 113,000 km an hour, so that it could never crash into Titan or Enceladus and bring life from the Earth with it. It sent back what it found in the air until the last moment, when it tumbled and burned up like a meteor. Before that, for five months, it had dived through the gap between Saturn and its rings, 22 times.",
  },
  {
    id: "ez",
    name: "Equatorial Zone",
    kind: "zone",
    lat: 0,
    lon: 100,
    note: "A broad, pale yellow zone round the equator, where the wind blows at up to 1,800 km an hour, the fastest on any planet but Neptune. Right over the equator you’re in the plane of the rings: they’re a thin line straight overhead from east to west, and their shadow falls on the clouds to the north or the south, with the seasons. In 1990 the last Great White Spot burst out here, and spread right round it.",
  },
  {
    id: "neb",
    name: "North Equatorial Belt",
    kind: "belt",
    lat: centric(20),
    lon: -100,
    note: "A darker belt along the northern edge of the Equatorial Zone. Saturn’s belts are far fainter than Jupiter’s: a haze high over its clouds, thicker than Jupiter’s since Saturn’s weaker pull lets it spread higher, hides them.",
  },
];

/** The site you're at or near (a pole, the hexagon, Cassini's plunge: see sites.js), or null. */
export const saturnSiteAt = (lat, lon) => siteAt(SATURN_SITES, SATURN_RADIUS_KM, lat, lon);

/** A name for a place on Saturn: the storm or landing it's at or near, or else the band of cloud it's in. */
export function saturnPlaceName(lat, lon) {
  const at = saturnSiteAt(lat, lon);
  if (at) return at.near ? `Near ${at.site.name}` : at.site.name;
  return saturnBand(lat).name;
}

// What you find at each of the height buttons' stops, going down (see `stops` in
// worlds.js): km down from the top of the clouds (negative above them).
const HEIGHT_NOTES = {
  "-250000":
    "Far out over Saturn, beyond its rings: they spread round it, bright and wide, with the dark Cassini Division between the A and B rings, and Saturn’s shadow cut out of them on its night side.",
  "-40000":
    "Forty thousand kilometres above the clouds: Saturn is 75° across below you, and its rings sweep round it, out to more than twice as far from its middle.",
  "-2000":
    "Two thousand kilometres above the clouds: Saturn fills nearly half the sky, its pale bands stretching away under the arch of the rings.",
  "-100":
    "Just above the clouds, under a hazy sky, with the rings arching across it from horizon to horizon on the side towards the equator, 14,000 to 80,000 km away. Over the equator itself they’re edge on: a thin line straight overhead.",
  10: "Into the top deck of clouds, of ammonia ice, at about −130 °C, in air about as thick as at home: a pale yellow fog.",
  95: "In the second deck of clouds, of ammonium hydrosulphide, at about −70 °C, in air over four times as thick as at home.",
  205: "In the deepest deck, of water, like the Earth’s clouds, at about 10 °C, in air fourteen times as thick as at home. Lightning flashes through them: Cassini heard it on its radio.",
  400: "Four hundred kilometres down, in the dark: the sunlight is gone, and it’s 160 °C, in air sixty times as thick as at home. No probe has ever been below Saturn’s clouds: from here on, it’s all worked out from models.",
  2000: "Two thousand kilometres down: the hydrogen glows red-hot, at over 1,000 °C, and is thousands of times as thick as the air at home. There was no surface on the way: the air just got thicker.",
  8000: "Eight thousand kilometres down, at about 3,000 °C: the hydrogen is as dense as a liquid now, glowing yellow-white all round you.",
  25000:
    "Twenty-five thousand kilometres down, at about 6,700 °C and two million times the air pressure at home, the hydrogen turns into a liquid metal, making Saturn’s magnetic field. Here helium no longer mixes with it, and falls through it as rain: that’s part of why Saturn gives out nearly twice as much heat as it gets from the Sun.",
  38000: "Nearing the middle, at about 9,500 °C, under six million times the air pressure at home.",
  [SATURN_CLOUDS.top - 1]:
    "At the core: nearly 12,000 °C, under ten million times the air pressure at home. The Cassini spacecraft found it’s fuzzy, watching Saturn’s insides make its rings ripple: its rock and ice are mixed through more than half of Saturn.",
};

/** A few words on what's round you `km` above Saturn's core, at the nearest of the height stops. */
export function saturnHeightNote(km) {
  const d = SATURN_CLOUDS.belowTops(km);
  const stop = Object.keys(HEIGHT_NOTES).reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));
  return HEIGHT_NOTES[stop];
}

/**
 * A place name from saturnPlaceName, for after "over": "the Hexagon", "the Equatorial
 * Zone", "near the North pole", "Storm Alley", "6.50°N 4.50°W".
 */
export function overSaturn(name) {
  if (name.startsWith("Near ")) return `near ${overSaturn(name.slice(5))}`;
  const the = /^(Hexagon|Great White Spot|North pole|South pole)|(Belt|Zone|Region)$/.test(name);
  return the ? `the ${name}` : name;
}

/** Where you are `km` above Saturn's core, for words on screen: "100 km above the clouds", "205 km below the clouds", "At the core". */
export function saturnDepthText(km) {
  if (km < 10) return "At the core";
  const down = SATURN_CLOUDS.belowTops(km);
  return down > 0 ? `${kmText(down)} below the clouds` : `${kmText(-down)} above the clouds`;
}

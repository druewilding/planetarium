// Over Jupiter (and in it): the places in its clouds worth knowing, its bands, and
// the numbers for its days and years.
//
// Jupiter has no ground, and its clouds don't keep still. Each band of them goes round
// at its own speed, and the storms in them drift. So its map (Hubble's, from December
// 2025: see tools/fetch-jupiter-map.sh) is a snapshot, and its longitudes here are a
// frame that turns with the Great Red Spot (see jupiterAxes in worlds.js), so the spot
// stays where the map has it: east longitudes, from −180° to 180°, from where System
// III's 0° was when Hubble took the map. Latitudes are planetocentric (seen from its
// middle), as worlds.js places things everywhere: the astronomers' planetographic
// latitudes, square to its squashed surface, are a little further from the equator,
// by up to 4°. `km` is how big a place is across.

import { JUPITER_RADIUS_KM } from "./constants.js";
import { belowTops, JUPITER_DEPTH_KM } from "./jupiterair.js";
import { formatLatLon, siteAt } from "./sites.js";

/** How long Jupiter takes to go round the Sun, in Earth days (nearly 12 years). */
export const JUPITER_YEAR_DAYS = 4332.59;
/** How long it takes to turn once (System III: its magnetic field's), 9 hours 55 minutes 30 seconds. */
export const JUPITER_SPIN_DAYS = 0.413538;
/** Sunrise to sunrise. */
export { JUPITER_DAY_DAYS } from "./constants.js";
/** Nearest the Sun, and furthest from it (million km). */
export const JUPITER_PERIHELION_MKM = 740.6;
export const JUPITER_APHELION_MKM = 816.4;
/** How far its axis is tilted (degrees), and its pull at the top of the clouds (times the Earth's). */
export const JUPITER_FACTS = { tilt: 3.1, gravity: 2.5 };

/** (1 − f)², f being how squashed it is: for turning planetographic latitudes into planetocentric. */
const SQUASH = (66854 / 71492) ** 2;
/** A planetographic latitude (degrees), as the astronomers give them, as a planetocentric one. */
export const centric = (lat) => (Math.atan(SQUASH * Math.tan((lat * Math.PI) / 180)) * 180) / Math.PI;

/**
 * The bands of cloud, from north to south: dark belts and pale zones, each running
 * all the way round. `to`: their southern edge (planetographic degrees, as the British
 * Astronomical Association's guide has them, roughly: they shift a little from year
 * to year).
 */
const BANDS = [
  { name: "North Polar Region", to: 45 },
  { name: "North North Temperate Belts", to: 36 },
  { name: "North Temperate Zone", to: 28 },
  { name: "North Temperate Belt", to: 21 },
  { name: "North Tropical Zone", to: 17 },
  { name: "North Equatorial Belt", to: 7 },
  { name: "Equatorial Zone", to: -7 },
  { name: "South Equatorial Belt", to: -19 },
  { name: "South Tropical Zone", to: -26 },
  { name: "South Temperate Belt", to: -32 },
  { name: "South Temperate Zone", to: -39 },
  { name: "South South Temperate Belts", to: -46 },
  { name: "South Polar Region", to: -90 },
];

/** The band of cloud at a (planetocentric) latitude. */
export function jupiterBand(lat) {
  return BANDS.find((b) => lat >= centric(b.to)) ?? BANDS[BANDS.length - 1];
}

/**
 * `kind`: storm (an oval that keeps going for years, its edge `km` across), belt or
 * zone (a band all the way round: its dot is anywhere along it), landing (where
 * something came down into it, in `year`) or point.
 */
export const JUPITER_SITES = [
  {
    id: "grs",
    name: "Great Red Spot",
    kind: "storm",
    lat: -20.1,
    lon: 38.2,
    km: 14000,
    note: "A storm bigger than the Earth, turning anticlockwise once every six days, with winds of over 400 km an hour round its edge. It has been watched since at least 1831, and perhaps since 1665. It’s shrinking: in the 1880s it was nearly three times as long as it is now, and it has turned from long and oval to almost round. Its clouds stand some 8 km higher than those round it, and its colour, deeper red some years than others, may come from sunlight breaking down chemicals welling up from below.",
  },
  {
    id: "ovalba",
    name: "Oval BA",
    kind: "storm",
    lat: -29.9,
    lon: 146.8,
    km: 6000,
    note: "The second biggest storm on Jupiter, about as wide as the Earth, nicknamed Red Spot Junior. It formed between 1998 and 2000, when three white ovals that had circled Jupiter since 1939 merged one by one. In 2005 it turned red, as the Great Red Spot is, and it has faded to beige and back since. Every two years or so it passes the Great Red Spot, just to the north of it.",
  },
  {
    id: "galileo",
    name: "Galileo probe",
    kind: "landing",
    lat: 6.5,
    lon: -4.5,
    year: 1995,
    note: "On 7 December 1995 a probe from the Galileo spacecraft plunged into Jupiter here, at 170,000 km an hour, slowed by its heat shield and then a parachute. For 58 minutes it measured the air on the way down, until 150 km below the cloud tops, at 150 °C and 22 times the pressure at home, its signal stopped. It had fallen into a “hot spot”, a rare clear, dry patch, so it found far less water, and fewer clouds, than expected. It melted, and then turned to vapour, further down.",
  },
  {
    id: "sl9",
    name: "Shoemaker–Levy 9",
    kind: "landing",
    lat: -40.2,
    lon: -26,
    year: 1994,
    note: "In July 1994, over six days, 21 pieces of the comet Shoemaker–Levy 9, torn apart by Jupiter’s pull two years before, crashed into its southern hemisphere along this latitude, one after another, as Jupiter turned. The biggest exploded with the force of six million megatons, leaving dark scars bigger than the Earth that could be seen in small telescopes for months. It was the first time anyone had seen two bodies in the Solar System collide.",
  },
  {
    id: "ez",
    name: "Equatorial Zone",
    kind: "zone",
    lat: 0,
    lon: -100,
    note: "A pale zone all the way round the equator, about 13,000 km wide, where the clouds race round five minutes faster than in the bands either side: at its edges, at 400 km an hour. Bright plumes and dark blue-grey festoons trail along its northern edge.",
  },
  {
    id: "neb",
    name: "North Equatorial Belt",
    kind: "belt",
    lat: centric(12),
    lon: 100,
    note: "The darkest, broadest belt, nearly always the easiest to see in a small telescope. In belts the air sinks, and the white ammonia clouds thin out, so you see down to the browner clouds below. Dark, clear patches along its southern edge (“hot spots”) let you see deeper still. Through the gaps, its warmth shines out in infrared light.",
  },
  {
    id: "seb",
    name: "South Equatorial Belt",
    kind: "belt",
    lat: centric(-13.5),
    lon: -60,
    note: "A broad dark belt, home to the Great Red Spot, which sits in a hollow in its southern edge. Every few years or decades it fades away, as if it had been painted over with white cloud, for a year or two, and then springs back in a few weeks, in an outbreak of dark spots and storms.",
  },
  {
    id: "ntb",
    name: "North Temperate Belt",
    kind: "belt",
    lat: centric(24),
    lon: -150,
    note: "Along its southern edge blows the fastest wind on Jupiter, a jet stream of up to 600 km an hour. Every few years, brilliant white plumes burst up into it and are smeared along it, all the way round Jupiter, within a couple of months.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Jupiter is hardly tilted, so the Sun never gets more than about 3° up here. The Juno spacecraft, the first to look straight down on the poles, found eight cyclones, each nearly as wide as the Earth, in a ring round a ninth at the pole, packed tightly together and lasting for years. Here the bands give way to a jumble of storms, under a haze. Jupiter’s auroras are here too: rings of light bigger than the Earth, hundreds of times as strong as ours.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Juno found five cyclones in a ring round a sixth at this pole, in 2016. In 2019 another one joined them, squeezing in to make a hexagon. They nudge each other about but never merge, held in place by the spin of the planet and the storms around them.",
  },
];

/** The site you're at or near (a storm, the probe, a pole: see sites.js), or null. */
export const jupiterSiteAt = (lat, lon) => siteAt(JUPITER_SITES, JUPITER_RADIUS_KM, lat, lon);

/** A name for a place on Jupiter: the storm or landing it's at or near, or else the band of cloud it's in. */
export function jupiterPlaceName(lat, lon) {
  const at = jupiterSiteAt(lat, lon);
  if (at) return at.near ? `Near ${at.site.name}` : at.site.name;
  return jupiterBand(lat).name;
}
export const formatJupiterLatLon = formatLatLon;

// What you find at each of the height buttons' stops, going down (see `stops` in
// worlds.js): km down from the top of the clouds (negative above them).
const HEIGHT_NOTES = {
  "-20000": "High above the clouds: Jupiter’s bands, and the Great Red Spot, turning beneath you in under ten hours.",
  "-2000": "Two thousand kilometres above the clouds: Jupiter fills half the sky.",
  "-60":
    "Just above the clouds: their bands stretch away to a horizon so far off you can hardly tell it’s curved, under a dark blue sky.",
  5: "Into the top deck of clouds, of ammonia ice, at −110 °C, in air about as thick as at home: a white fog, and above it, a blue sky.",
  40: "In the second deck of clouds, browner, of ammonium hydrosulphide, at −40 °C, in air three times as thick as at home.",
  80: "In the deepest deck, of water, like the Earth’s clouds: lightning flashes through them, far stronger than ours. It’s about 30 °C, in air eight times as thick as at home.",
  150: "Where the Galileo probe’s signal stopped, in 1995: 150 km below the cloud tops, at 150 °C, in air over twenty times as thick as at home. The sunlight is almost gone.",
  1000: "A thousand kilometres down, in the dark: the hydrogen glows red-hot here, at 1,700 °C, and is thousands of times as thick as the air at home. There was no surface on the way: the air just got thicker.",
  3000: "Three thousand kilometres down, at 3,000 °C: the hydrogen is as dense as a liquid now, glowing yellow-white all round you.",
  10000:
    "Ten thousand kilometres down, at about 7,000 °C and over a million times the air pressure at home, the hydrogen turns into a liquid metal. Swirling as Jupiter turns, it makes its huge magnetic field.",
  20000:
    "Deep in the ocean of liquid metallic hydrogen, at 10,000 °C, nearly twice as hot as the Sun’s surface, glowing white.",
  40000: "Nearing the middle, at 15,000 °C, under tens of millions of times the air pressure at home.",
  [JUPITER_DEPTH_KM - 1]:
    "At the core: about 20,000 °C, under 40 million times the air pressure at home. Whether there’s a solid core at all is still argued: the Juno spacecraft found it’s fuzzy, its rock and ice mixed far out into the hydrogen.",
};

/** A few words on what's round you `km` above Jupiter's core, at the nearest of the height stops. */
export function jupiterHeightNote(km) {
  const d = belowTops(km);
  const stop = Object.keys(HEIGHT_NOTES).reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));
  return HEIGHT_NOTES[stop];
}

/**
 * A place name from jupiterPlaceName, for after "over": "the Great Red Spot", "the North
 * Equatorial Belt", "near the Galileo probe", "Oval BA", "6.50°N 4.50°W".
 */
export function overJupiter(name) {
  if (name.startsWith("Near ")) return `near ${overJupiter(name.slice(5))}`;
  const the = /^(Great Red Spot|Galileo probe|North pole|South pole)$|(Belts?|Zone|Region)$/.test(name);
  return the ? `the ${name}` : name;
}

/** A distance for words on screen: "5.0 km", "150 km", "60,000 km". */
export const kmText = (km) =>
  km < 10
    ? `${km.toFixed(1)} km`
    : km < 10000
      ? `${Math.round(km).toLocaleString("en-GB")} km`
      : `${Math.round(km / 1000).toLocaleString("en-GB")},000 km`;

/** Where you are `km` above Jupiter's core, for words on screen: "60 km above the clouds", "150 km below the clouds", "At the core". */
export function jupiterDepthText(km) {
  if (km < 10) return "At the core";
  const down = belowTops(km);
  return down > 0 ? `${kmText(down)} below the clouds` : `${kmText(-down)} above the clouds`;
}

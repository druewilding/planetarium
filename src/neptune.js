// Over Neptune (and in it): the places in its clouds worth knowing, its regions, and the
// numbers for its days and years.
//
// Neptune has no ground, and its marks come and go: Voyager 2 saw a storm as big as the
// Earth, the Great Dark Spot, in 1989, and by 1994 it had gone. Hubble has watched others
// come and go since, and bright white clouds of methane ice, high over the rest, which
// nearly all vanished from 2019 to 2023. Its map (Hubble's, from 2026: see
// tools/fetch-neptune-map.sh) is of the south, tipped towards the Sun (and the Earth) now;
// the far north, in a night decades long, is filled in from the south. Its longitudes are
// the IAU's (see neptuneAxes in worlds.js): east, from −180° to 180°. It turns as the
// Earth does, so the Sun rises in the east. Latitudes are planetocentric (seen from its
// middle), as worlds.js places things everywhere: the astronomers' planetographic
// latitudes, square to its squashed surface, are a little further from the equator, by up
// to 1°. `km` is how big a place is across.

import { NEPTUNE_RADIUS_KM } from "./constants.js";
import { kmText } from "./jupiter.js";
import { NEPTUNE_CLOUDS } from "./neptuneair.js";
import { siteAt } from "./sites.js";

/** How long Neptune takes to go round the Sun, in Earth days (165 years). */
export const NEPTUNE_YEAR_DAYS = 60189;
/** How long it takes to turn once (the IAU's), 15 hours 58 minutes. */
export const NEPTUNE_SPIN_DAYS = 0.66526;
/** Sunrise to sunrise. */
export { NEPTUNE_DAY_DAYS } from "./constants.js";
/** Nearest the Sun, and furthest from it (million km). */
export const NEPTUNE_PERIHELION_MKM = 4471.1;
export const NEPTUNE_APHELION_MKM = 4558.9;
/** How far its axis is tilted (degrees), and its pull at the top of the clouds (times the Earth's). */
export const NEPTUNE_FACTS = { tilt: 28.3, gravity: 1.14 };

/** (1 − f)², f being how squashed it is: for turning planetographic latitudes into planetocentric. */
const SQUASH = (24341 / 24764) ** 2;
/** A planetographic latitude (degrees), as the astronomers give them, as a planetocentric one. */
export const centric = (lat) => (Math.atan(SQUASH * Math.tan((lat * Math.PI) / 180)) * 180) / Math.PI;

/**
 * Its regions, from north to south, each running all the way round: `to`, their
 * southern edge (planetographic degrees, roughly: Neptune's bands are faint, and change
 * with its seasons).
 */
const BANDS = [
  { name: "North Polar Region", to: 60 },
  { name: "Northern Mid-latitudes", to: 20 },
  { name: "Equatorial Region", to: -20 },
  { name: "Southern Mid-latitudes", to: -60 },
  { name: "South Polar Region", to: -90 },
];

/** The region of cloud at a (planetocentric) latitude. */
export function neptuneBand(lat) {
  return BANDS.find((b) => lat >= centric(b.to)) ?? BANDS[BANDS.length - 1];
}

/**
 * `kind`: track (a latitude a storm kept to: its dot is anywhere along it, with the `year`
 * it was seen), drift (the same, for a bright cloud), zone (a band all the way round) or
 * point.
 */
export const NEPTUNE_SITES = [
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Neptune is tipped over by 28°, a little more than the Earth, so it has seasons too, each about 41 years long. This pole has been in the dark since about 1963, its long winter, and the Sun won’t rise over it again until about 2046. Voyager 2 flew in over it in August 1989, the only spacecraft ever to visit Neptune, but it was night here, and from the Earth it can only be seen at a slant.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "In summer now, and in sunlight without a break since about 1963. In 2007 telescopes on the Earth found it about 10 °C warmer than the rest of Neptune: warm enough, perhaps, for methane to leak up out of the top of the air.",
  },
  {
    id: "polar",
    name: "South Polar Feature",
    kind: "drift",
    year: 1989,
    lat: centric(-70),
    lon: 0,
    note: "Two marks near the south pole, the South Polar Feature and the South Polar Wave, went round together every 15 hours 58 minutes, from Voyager 2’s pictures in 1989 to Hubble’s 20 years later, so steadily that they were used to work out how fast Neptune itself turns: a few minutes faster than the radio measurements had it.",
  },
  {
    id: "wizard",
    name: "Wizard’s Eye",
    kind: "track",
    year: 1989,
    lat: centric(-55),
    lon: 0,
    note: "A smaller dark storm that Voyager 2 saw in 1989, with a bright cloud in its middle: its team called it the Wizard’s Eye. It went round Neptune about every 16 hours, carried by the wind along this latitude.",
  },
  {
    id: "scooter",
    name: "Scooter",
    kind: "drift",
    year: 1989,
    lat: centric(-42),
    lon: 0,
    note: "A small, bright patch of cloud that changed shape from one turn to the next, and went round Neptune faster than the storms near it, so Voyager 2’s team called it the Scooter.",
  },
  {
    id: "gds",
    name: "Great Dark Spot",
    kind: "track",
    year: 1989,
    lat: centric(-20),
    lon: 0,
    note: "In 1989 Voyager 2 found a dark storm here as big as the Earth, about 13,000 by 6,600 km, with bright white clouds of methane ice over its edge, like clouds over a mountain. It drifted slowly towards the equator, and when Hubble looked in 1994, it had gone. Dark spots on Neptune last a few years: Hubble has seen several since.",
  },
  {
    id: "nds",
    name: "Northern Dark Spot",
    kind: "track",
    year: 2018,
    lat: centric(23),
    lon: 0,
    note: "In 2018 Hubble found a dark storm here, about 11,000 km across, where bright clouds had been gathering for a couple of years. Dark spots usually drift towards the equator and fade, but in 2020 this one turned round and drifted back north, and a smaller one appeared beside it. In 2023 one was seen from the ground for the first time, with a big telescope in Chile.",
  },
  {
    id: "equator",
    name: "Equator",
    kind: "zone",
    lat: 0,
    lon: 0,
    note: "The fastest wind of any planet blows here, against the way Neptune turns, at up to 2,000 km an hour: near the poles it blows the other way. No one is sure how such a cold, faraway planet drives it: Neptune gives out more than twice as much heat as it gets from the Sun, and its air is very smooth, with little to slow the wind. Overhead, edge on, run its five faint rings of dust and dark rubble: the outermost, the Adams ring, 38,000 km above you, with its clumps that don’t spread out round it.",
  },
];

/** The site you're at or near (a pole, a storm's track: see sites.js), or null. */
export const neptuneSiteAt = (lat, lon) => siteAt(NEPTUNE_SITES, NEPTUNE_RADIUS_KM, lat, lon);

/** A name for a place on Neptune: the pole it's at or near, or else the region it's in. */
export function neptunePlaceName(lat, lon) {
  const at = neptuneSiteAt(lat, lon);
  if (at) return at.near ? `Near ${at.site.name}` : at.site.name;
  return neptuneBand(lat).name;
}

// What you find at each of the height buttons' stops, going down (see `stops` in
// worlds.js): km down from the top of the clouds (negative above them).
const HEIGHT_NOTES = {
  "-200000":
    "Far out over Neptune, between the orbits of its moons Proteus and Triton: Neptune is a blue ball 13° across below you, with faint bands, and now and then a white streak of cloud.",
  "-30000":
    "Thirty thousand kilometres above the clouds: Neptune is 54° across below you, blue, as Voyager 2 saw it in 1989, though it’s really paler than Voyager’s pictures made it look, nearly as pale as Uranus.",
  "-2000": "Two thousand kilometres above the clouds: Neptune fills most of the sky below you.",
  "-100":
    "Just above the clouds, under a deep blue sky: the methane in the air takes the red out of the sunlight. It’s −201 °C at the cloud tops below you, and about −218 °C a little higher up, yet Neptune, half as far again from the Sun as Uranus, is no colder: it has heat of its own.",
  5: "Into the top deck of clouds, of methane ice, at about −196 °C, in air a quarter thicker than at home: a thin, pale blue fog. Brighter white streaks of the same ice, higher up, cast their shadows on it.",
  50: "In the thick deck of hydrogen sulphide ice, at about −150 °C, in air six times as thick as at home: the gas that makes rotten eggs smell.",
  150: "In a deck of ammonium hydrosulphide, at about −65 °C, in air forty times as thick as at home: the sunlight is almost gone. No one has seen this deep into Neptune: from here on, it’s all worked out from models.",
  300: "Three hundred kilometres down, among clouds of water, in the dark: about 45 °C, in air 185 times as thick as at home.",
  2000: "Two thousand kilometres down: the hydrogen glows red-hot, at about 1,200 °C, and is twenty thousand times as thick as the air at home. There was no surface on the way: the air just got thicker.",
  5000: "Five thousand kilometres down, at about 2,500 °C and 200,000 times the air pressure at home, the hydrogen gives way to the “ices”: a hot, dense fluid of water, ammonia and methane, which makes up most of Neptune. Swirling, it makes its lopsided magnetic field, tipped 47° to its axis and well off its middle, as Uranus’s is.",
  10000:
    "Ten thousand kilometres down, at about 4,000 °C and two million times the air pressure at home. Water this squeezed may be superionic: its oxygen locked into a crystal, its hydrogen flowing through it like a liquid. Experiments suggest methane breaks up here, and its carbon could rain down as diamonds.",
  15000: "Nearing the middle, at about 5,000 °C, under five million times the air pressure at home.",
  [NEPTUNE_CLOUDS.top - 1]:
    "At the core: about 5,400 °C, under eight million times the air pressure at home, rock and iron a little smaller than the Earth, though no one knows how sharp its edge is, or how hot it really is. Neptune is still giving out heat left over from when it formed, far more than Uranus does.",
};

/** A few words on what's round you `km` above Neptune's core, at the nearest of the height stops. */
export function neptuneHeightNote(km) {
  const d = NEPTUNE_CLOUDS.belowTops(km);
  const stop = Object.keys(HEIGHT_NOTES).reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));
  return HEIGHT_NOTES[stop];
}

/**
 * A place name from neptunePlaceName, for after "over": "the Great Dark Spot", "the
 * Equatorial Region", "near the North pole", "the Scooter", "6.50°N 4.50°W".
 */
export function overNeptune(name) {
  if (name.startsWith("Near ")) return `near ${overNeptune(name.slice(5))}`;
  const the =
    /^(Great Dark Spot|Northern Dark Spot|South Polar Feature|Wizard’s Eye|Scooter|North pole|South pole|Equator$)|(Region|Mid-latitudes)$/.test(
      name
    );
  return the ? `the ${name}` : name;
}

/** Where you are `km` above Neptune's core, for words on screen: "100 km above the clouds", "60 km below the clouds", "At the core". */
export function neptuneDepthText(km) {
  if (km < 10) return "At the core";
  const down = NEPTUNE_CLOUDS.belowTops(km);
  return down > 0 ? `${kmText(down)} below the clouds` : `${kmText(-down)} above the clouds`;
}

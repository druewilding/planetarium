// The worlds you can stand on: the Earth, the Moon, Mercury, Venus, Mars, Mars's
// little moons, Phobos and Deimos, Jupiter (or rather, in it), and its four big moons,
// Io, Europa, Ganymede and Callisto, and Saturn (in it, too) and its seven big moons,
// Mimas, Enceladus, Tethys, Dione, Rhea, Titan and Iapetus, and Uranus (in it) and its five
// big moons, Miranda, Ariel, Umbriel, Titania and Oberon, Neptune (in it) and Triton, and Pluto and
// Charon, and the Sun, to float over. Each has a centre (in
// space.js's J2000 frame, measured from the Earth's centre, in AU), a size, and
// its own axes, turning as it spins, so a place on it (latitude and longitude)
// can be found in space, and the sky seen from there worked out.
//
// On the Moon, latitude and longitude are its own (selenographic): 0° N 0° E is
// the middle of the side that faces the Earth, and east is towards the Sea of
// Crises, as on maps of the Moon since 1961. On Mercury, Venus and Mars, east
// longitudes too, as MESSENGER's, Magellan's and Viking's maps have them. On Phobos and
// Deimos, 0° N 0° E is the middle of the side that faces Mars, with east longitudes. On
// Jupiter, east longitudes too, in a frame turning with the Great Red Spot (see
// jupiterAxes). On Jupiter's moons, as on Phobos: 0° N 0° E faces Jupiter, with east
// longitudes (the IAU's gazetteer gives all four big moons' in west longitudes: here
// they're turned round. Its downloadable files for Ganymede and Callisto are already
// in east longitudes, from 0° to 360°). On Saturn, east longitudes, as its magnetic
// field turns (System III), the frame Hubble's map of it is in. On Saturn's moons, as on
// Jupiter's: 0° N 0° E faces Saturn, with east longitudes (the gazetteer's files are in
// east longitudes, from 0° to 360°). On Uranus, east longitudes as the IAU has them, about
// the pole on the north side of the Solar System's plane: it turns backwards. On its moons,
// too: they turn backwards with it, so their north poles, as the IAU has them, point down
// their orbits' poles, not up them (see lockedAxes). 0° N 0° E faces Uranus, with east
// longitudes, as the gazetteer has them (from 0° to 360°), so the side each leads with is at 90° E.
// On Neptune, east longitudes as the IAU has them. On Triton, as on Uranus's moons: it goes
// round backwards, so its north pole (the IAU's, on Neptune's north side) is down its
// orbit's pole, and 0° N 0° E faces Neptune, with east longitudes, as the gazetteer has them.
// Pluto and Charon each keep one face to the other: 0° N 0° E on each faces the other, with
// east longitudes, and north poles up Charon's orbit's pole, as the IAU has them (Pluto's
// turn is backwards, so that's on the south side of the Solar System's plane).
// Over the Sun (which has no ground: you're always up above it), east longitudes from the
// IAU's 0°, turning once in 25.4 days, as it does at the sunspots' latitudes.

import { Matrix4 } from "three";

import { A, AU_KM, D2R, helioVector, MOON_RADIUS_KM } from "./astro.js";
import { VENUS_CLOUDS } from "./clouds.js";
import {
  ARIEL_DAY_DAYS,
  ARIEL_RADIUS_KM,
  CALLISTO_DAY_DAYS,
  CALLISTO_RADIUS_KM,
  CHARON_DAY_DAYS,
  CHARON_RADIUS_KM,
  DEIMOS_DAY_DAYS,
  DEIMOS_RADIUS_KM,
  DIONE_DAY_DAYS,
  DIONE_RADIUS_KM,
  EARTH_RADIUS_KM,
  ENCELADUS_DAY_DAYS,
  ENCELADUS_RADIUS_KM,
  EUROPA_DAY_DAYS,
  EUROPA_RADIUS_KM,
  GANYMEDE_DAY_DAYS,
  GANYMEDE_RADIUS_KM,
  IAPETUS_DAY_DAYS,
  IAPETUS_RADIUS_KM,
  IO_DAY_DAYS,
  IO_RADIUS_KM,
  JUPITER_CORE_KM,
  JUPITER_DAY_DAYS,
  JUPITER_EQUATOR_KM,
  JUPITER_POLAR_KM,
  MARS_DAY_DAYS,
  MARS_RADIUS_KM,
  MERCURY_DAY_DAYS,
  MERCURY_RADIUS_KM,
  MIMAS_DAY_DAYS,
  MIMAS_RADIUS_KM,
  MIRANDA_DAY_DAYS,
  MIRANDA_RADIUS_KM,
  MOON_DAY_DAYS,
  NEPTUNE_CORE_KM,
  NEPTUNE_DAY_DAYS,
  NEPTUNE_EQUATOR_KM,
  NEPTUNE_POLAR_KM,
  OBERON_DAY_DAYS,
  OBERON_RADIUS_KM,
  PHOBOS_DAY_DAYS,
  PHOBOS_RADIUS_KM,
  PLUTO_DAY_DAYS,
  PLUTO_RADIUS_KM,
  RHEA_DAY_DAYS,
  RHEA_RADIUS_KM,
  SATURN_CORE_KM,
  SATURN_DAY_DAYS,
  SATURN_EQUATOR_KM,
  SATURN_POLAR_KM,
  SUN_RADIUS_KM,
  TETHYS_DAY_DAYS,
  TETHYS_RADIUS_KM,
  TITAN_DAY_DAYS,
  TITAN_RADIUS_KM,
  TITANIA_DAY_DAYS,
  TITANIA_RADIUS_KM,
  TRITON_DAY_DAYS,
  TRITON_RADIUS_KM,
  UMBRIEL_DAY_DAYS,
  UMBRIEL_RADIUS_KM,
  URANUS_CORE_KM,
  URANUS_DAY_DAYS,
  URANUS_EQUATOR_KM,
  URANUS_POLAR_KM,
  VENUS_DAY_DAYS,
  VENUS_RADIUS_KM,
} from "./constants.js";
import { JUPITER_CLOUDS } from "./jupiterair.js";
import { NEPTUNE_CLOUDS } from "./neptuneair.js";
import { moonOffset, MOONS_OF } from "./satellites.js";
import { SATURN_CLOUDS } from "./saturnair.js";
import { earthAxes } from "./space.js";
import { PARKER_KM, SUN_STOPS } from "./sun.js";
import { TITAN_HAZE } from "./titanair.js";
import { URANUS_CLOUDS } from "./uranusair.js";

/**
 * Which way a body is turned at an instant: its own axes (x out through
 * 0° N 0° E, y through 0° N 90° E, z through its north pole) as J2000
 * directions, from the IAU's model of its spin (for the Moon, with its wobble,
 * the libration).
 */
const turned = new Map(); // body → { ms, axes }: asked for several times a frame, for the same instant
function bodyAxes(body, ms, spin = null) {
  const kept = turned.get(body);
  if (kept?.ms === ms) return kept.axes;
  const axis = A.RotationAxis(body, new Date(ms));
  const a0 = axis.ra * 15 * D2R;
  const n = axis.north;
  const node = { x: -Math.sin(a0), y: Math.cos(a0), z: 0 }; // where its equator crosses the Earth's, going north
  const nxq = cross(n, node);
  const w = ((spin?.(ms) ?? axis.spin) % 360) * D2R;
  const x = add(scale(node, Math.cos(w)), scale(nxq, Math.sin(w)));
  const axes = { x, y: cross({ x: n.x, y: n.y, z: n.z }, x), z: { x: n.x, y: n.y, z: n.z } };
  turned.set(body, { ms, axes });
  return axes;
}
export const moonAxes = (ms) => bodyAxes(A.Body.Moon, ms);
export const mercuryAxes = (ms) => bodyAxes(A.Body.Mercury, ms);
// (Venus turns backwards: its north pole is on the same side as the Earth's, but it
// turns clockwise round it, so the Sun rises in the west.)
export const venusAxes = (ms) => bodyAxes(A.Body.Venus, ms);
export const marsAxes = (ms) => bodyAxes(A.Body.Mars, ms);

// Jupiter's clouds don't turn together: the bands near the equator go round five
// minutes faster than the rest (System I), and the rest a little slower than its
// magnetic field, the IAU's System III. The Great Red Spot keeps to System II, the
// slower bands', drifting a little along it: by about 15° a year, lately. So its map
// (Hubble's, from December 2025) turns with the spot: as System III then, and since
// at System II's rate, less the spot's drift. (Far from 2026, the spot will be off by
// as much as its drift has changed.)
const JUPITER_MAP_MS = Date.UTC(2025, 11, 11, 16); // when Hubble took the map
const SYSTEM_II_DEG_A_DAY = 870.27;
const GRS_DRIFT_DEG_A_DAY = 15.4 / 365.25;
let mapSpin = null; // System III's 0° then (degrees round from the equator's node, as astronomy-engine's `spin`)
/** How far round Jupiter's map's 0° is at `ms` (degrees, as astronomy-engine's `spin`). */
export function jupiterSpin(ms) {
  mapSpin ??= A.RotationAxis(A.Body.Jupiter, new Date(JUPITER_MAP_MS)).spin;
  return mapSpin + (SYSTEM_II_DEG_A_DAY - GRS_DRIFT_DEG_A_DAY) * ((ms - JUPITER_MAP_MS) / 86400000);
}
export const jupiterAxes = (ms) => bodyAxes(A.Body.Jupiter, ms, jupiterSpin);
// (Saturn's clouds have no Great Red Spot to keep to: its map turns as the IAU's System
// III does, every 10 hours 39 minutes.)
export const saturnAxes = (ms) => bodyAxes(A.Body.Saturn, ms);
// (Uranus's turn as the IAU has it: backwards, once in 17 hours 14 minutes, about the pole
// on the north side of the Solar System's plane, so the Sun rises in the west.)
export const uranusAxes = (ms) => bodyAxes(A.Body.Uranus, ms);
// (Neptune's as the IAU has it: once in 15 hours 58 minutes, its pole wobbling by under a
// degree over a few thousand years.)
export const neptuneAxes = (ms) => bodyAxes(A.Body.Neptune, ms);
// (The Sun's: the IAU's, turning once in 25.4 days, as it does at the sunspots' latitudes.)
export const sunAxes = (ms) => bodyAxes(A.Body.Sun, ms);

/**
 * A moon that keeps one face to its planet, as Phobos and Deimos do to Mars: its x
 * towards the planet (so 0° N 0° E is where the planet's overhead), z up its orbit's
 * pole, and y the way it's come from (so its leading side is at 90° W). (Phobos
 * rocks to and fro by about a degree as it goes round: left out.) `backwards`: one of
 * Uranus's, whose north pole, as the IAU has it, is down its orbit's pole, as Uranus's
 * is, or Triton, which goes round backwards: then y is the way it's going, and its leading
 * side is at 90° E.
 */
function lockedAxes(id, ms, backwards = false) {
  const { pos, vel } = moonOffset(id, ms);
  const x = unit(scale(pos, -1));
  const z = unit(scale(cross(pos, vel), backwards ? -1 : 1));
  return { x, y: cross(z, x), z };
}
/**
 * Pluto, kept face to face with Charon: x towards Charon (so 0° N 0° E is where Charon's
 * overhead), z up Charon's orbit's pole (the IAU's north pole), y the way Charon's going.
 */
function plutoAxes(ms) {
  const { pos, vel } = moonOffset("Charon", ms);
  const x = unit(pos);
  const z = unit(cross(pos, vel));
  return { x, y: cross(z, x), z };
}
/** Where a moon is (J2000, AU, from the Earth's centre): its planet's centre, and out from there. */
function moonCentre(id, planet, ms) {
  const c = WORLDS[planet].centre(ms);
  const { pos } = moonOffset(id, ms);
  return { x: c.x + pos.x, y: c.y + pos.y, z: c.z + pos.z };
}

const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const unit = (a) => scale(a, 1 / Math.hypot(a.x, a.y, a.z));

// Each world: its `name`, `radiusKm`, what hangs big in its sky (`companion`), where its
// centre is and how it's turned (`centre`, `axes`), and:
// - `airless`: no air (the sky's black by day, no twilight, a sharp horizon).
// - `albedo`: how much of the sunlight it sends back, as the eye sees it from up above
//   (the Earth's is a quarter, from far off: close by, it's from its map).
// - `rock`: off the Earth, the colour of the bare ground you stand on (RGB albedo).
// - `heights` (km): Lift off rises to `rise`, and you can go up to `highest` (well
//   short of where something else's pull outdoes its own); a flight to it ends its
//   glide a third of `glideEnd` over it (see glideEndKm in voyage.js), and one from it
//   first rises `leave`. A flight to a world
//   with `arrive` comes down only that far, and stays up; and through thick air, the
//   height buttons stop at each of its `stops` (see nextHeight).
// - `clouds`: where its clouds are, and what they do to the light (VENUS_CLOUDS in
//   clouds.js, JUPITER_CLOUDS in jupiterair.js, SATURN_CLOUDS in saturnair.js); the globe
//   drawn from above is their top.
// - `equatorKm`, `poleKm`: a world squashed by its turning (Jupiter, Saturn, Uranus, Neptune), the size of
//   its globe across its equator and through its poles (see surfaceLift).
// - `rings`: Saturn's and Uranus's, round their equators (see rings.js).
// - `day`: off the Earth, a day lasts weeks or months, and the Sun's path is drawn
//   over a whole one (`days` long), a point every `stepHours`, a date every `markDays`.
// - `orbits`: a moon of a planet (its id in PLANETS: "Mars"), and `satellite`, its own
//   id in satellites.js. The planet hangs huge in its sky, and can hide the Sun.
export const WORLDS = {
  earth: {
    id: "earth",
    name: "Earth",
    radiusKm: EARTH_RADIUS_KM,
    // What hangs big in its sky, besides the Sun (for "Enlarge Sun & …"), and could
    // cover it. On Mars it's Phobos and Deimos (`moons`); on Enceladus, it would be Saturn.
    companion: "Moon",
    centre: () => ({ x: 0, y: 0, z: 0 }),
    axes: earthAxes,
    albedo: 0.25,
    // (Well short of the Moon, 384,000 km away, which stays beyond the Earth.)
    heights: { rise: 20000, highest: 250000, glideEnd: 20000, leave: 300 }, // (it leaves from just above the air)
  },
  moon: {
    id: "moon",
    name: "Moon",
    radiusKm: MOON_RADIUS_KM,
    companion: "Earth",
    centre: (ms) => {
      const v = A.GeoMoon(A.MakeTime(new Date(ms)));
      return { x: v.x, y: v.y, z: v.z };
    },
    axes: moonAxes,
    airless: true,
    albedo: 0.12,
    rock: [0.12, 0.115, 0.11], // (grey, as the astronauts saw it)
    // (Well short of where the Earth's pull outdoes the Moon's.)
    heights: { rise: 5000, highest: 50000, glideEnd: 3000, leave: 100 },
    day: { days: MOON_DAY_DAYS, stepHours: 1, markDays: 1 },
  },
  // A planet: its centre is where the planets are worked out from (the Sun's), less
  // the Earth's, at the same instant. Its longitudes run east, as MESSENGER's maps
  // have them, from 0° set by the small crater Hun Kal, at 20° W.
  mercury: {
    id: "mercury",
    name: "Mercury",
    radiusKm: MERCURY_RADIUS_KM,
    companion: null,
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const m = A.HelioVector(A.Body.Mercury, t);
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: m.x - e.x, y: m.y - e.y, z: m.z - e.z };
    },
    axes: mercuryAxes,
    airless: true,
    albedo: 0.12,
    rock: [0.12, 0.115, 0.11],
    // (Well short of where the Sun's pull outdoes Mercury's: about 175,000 km, at its
    // nearest the Sun.)
    heights: { rise: 7500, highest: 100000, glideEnd: 5000, leave: 100 },
    // (On Mercury the Sun stops and goes back for a while, near its nearest the Sun, and
    // the path doubles back.)
    day: { days: MERCURY_DAY_DAYS, stepHours: 4, markDays: 4 },
    planet: "Mercury", // (its id in PLANETS)
  },
  // Venus: its longitudes run east, as Magellan's maps have them, from 0° set by the
  // middle of the small crater Ariadne. It's wrapped in cloud, so a flight there comes in
  // just above the clouds and stays up; from there, the − button goes down into them.
  venus: {
    id: "venus",
    name: "Venus",
    radiusKm: VENUS_RADIUS_KM,
    companion: null,
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const v = A.HelioVector(A.Body.Venus, t);
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: v.x - e.x, y: v.y - e.y, z: v.z - e.z };
    },
    axes: venusAxes,
    albedo: 0.75, // (the clouds' top: the brightest of the planets)
    rock: [0.1, 0.095, 0.09], // (dark basalt slabs, as Venera 13 saw them, in orange light)
    clouds: VENUS_CLOUDS,
    // (Well short of where the Sun's pull outdoes Venus's: about a million km.) Down
    // through the clouds: into their top, their middle (where the air's as thick as at
    // home, and nearly as warm), near their base, and on below them.
    heights: {
      rise: 75,
      highest: 250000,
      glideEnd: 5000,
      leave: 150,
      arrive: 75,
      stops: [1, 5, 20, 40, 52, 60, 66, 75],
    },
    day: { days: VENUS_DAY_DAYS, stepHours: 4, markDays: 4 },
    planet: "Venus",
  },
  // Mars: its longitudes run east, as Viking's maps have them, from 0° set by the tiny
  // crater Airy-0. Its air is a hundredth as thick as the Earth's, and dusty.
  mars: {
    id: "mars",
    name: "Mars",
    radiusKm: MARS_RADIUS_KM,
    companion: null,
    // (Its two little moons: in its sky, and close enough to cover part of the Sun.
    // Their ids in satellites.js.)
    moons: ["Phobos", "Deimos"],
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const m = A.HelioVector(A.Body.Mars, t);
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: m.x - e.x, y: m.y - e.y, z: m.z - e.z };
    },
    axes: marsAxes,
    albedo: 0.17,
    rock: [0.3, 0.17, 0.09], // (rusty dust, as the rovers' cameras see it)
    // (Well short of where the Sun's pull outdoes Mars's: about a million km. Lift off
    // takes you up past Phobos, 6,000 km up; Deimos goes round 20,000 km up.)
    heights: { rise: 10000, highest: 250000, glideEnd: 5000, leave: 150 },
    // (A sol is only 40 minutes longer than a day at home: the Sun's path, as on the
    // Earth, an hour at a time.)
    day: { days: MARS_DAY_DAYS, stepHours: 0.25, markDays: 1 },
    planet: "Mars",
  },
  // Phobos: a lump of dark rock 27 km long, going round Mars every 7 hours 39 minutes
  // (its day, too: it keeps one face to Mars), only 6,000 km above it. Mars fills a
  // quarter of the sky from the side that faces it. Like the Moon, it has no air.
  phobos: {
    id: "phobos",
    name: "Phobos",
    radiusKm: PHOBOS_RADIUS_KM,
    companion: null, // (Mars hangs huge in its sky, but is never enlarged: see shownRadius in main.js)
    orbits: "Mars",
    satellite: "Phobos",
    centre: (ms) => moonCentre("Phobos", "mars", ms),
    axes: (ms) => lockedAxes("Phobos", ms),
    airless: true,
    albedo: 0.071,
    rock: [0.072, 0.066, 0.06], // (dark, a little reddish grey: darker than the Moon)
    // (It's far too small to hold on to you much above it: these are just for the view. Mars
    // is 6,000 km below it.)
    heights: { rise: 40, highest: 3000, glideEnd: 40, leave: 5 },
    day: { days: PHOBOS_DAY_DAYS, stepHours: 0.05, markDays: 1 },
  },
  // Deimos: smaller, smoother, and three times as far out, going round in 30 hours.
  deimos: {
    id: "deimos",
    name: "Deimos",
    radiusKm: DEIMOS_RADIUS_KM,
    companion: null,
    orbits: "Mars",
    satellite: "Deimos",
    centre: (ms) => moonCentre("Deimos", "mars", ms),
    axes: (ms) => lockedAxes("Deimos", ms),
    airless: true,
    albedo: 0.068,
    rock: [0.075, 0.069, 0.063],
    // (Mars is 20,000 km below it.)
    heights: { rise: 25, highest: 10000, glideEnd: 25, leave: 3 },
    day: { days: DEIMOS_DAY_DAYS, stepHours: 0.2, markDays: 1 },
  },
  // Jupiter: no ground at all, only air getting hotter and thicker the further down,
  // till it's liquid. Its "ground" here is its core (see JUPITER_CORE_KM), 60,000 km
  // below the clouds, so heights over it are from there: a flight there comes in just
  // above the clouds and stays up, and from there the − button goes down through them,
  // and on down, a stop at a time, to the core.
  jupiter: {
    id: "jupiter",
    name: "Jupiter",
    radiusKm: JUPITER_CORE_KM,
    equatorKm: JUPITER_EQUATOR_KM,
    poleKm: JUPITER_POLAR_KM,
    companion: null,
    // (Its moons, close by: from the clouds, Io is wider than the full Moon from home.)
    moons: MOONS_OF.Jupiter.map((m) => m.id),
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const j = A.HelioVector(A.Body.Jupiter, t);
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: j.x - e.x, y: j.y - e.y, z: j.z - e.z };
    },
    axes: jupiterAxes,
    albedo: 0.54, // (the clouds' top)
    rock: [0.3, 0.3, 0.3], // (the core: lost in the white-hot glow round it, whatever it is)
    clouds: JUPITER_CLOUDS,
    // (Well short of where the Sun's pull outdoes Jupiter's: 50 million km. Callisto, its
    // outermost big moon, goes round 1.9 million km out.) The stops: high over it, just
    // above the clouds, into each of their three decks, where the Galileo probe stopped,
    // and on down to the core (see jupiterHeightNote in jupiter.js).
    heights: {
      rise: JUPITER_CLOUDS.top + 60,
      highest: 3000000,
      glideEnd: JUPITER_CLOUDS.top + 150000,
      leave: JUPITER_CLOUDS.top + 300,
      arrive: JUPITER_CLOUDS.top + 60,
      // (Each, km down from the top of the clouds: the last, a kilometre above the core.)
      stops: [-20000, -2000, -60, 5, 40, 80, 150, 1000, 3000, 10000, 20000, 40000, JUPITER_CLOUDS.top - 1]
        .map((down) => JUPITER_CLOUDS.top - down)
        .reverse(),
    },
    day: { days: JUPITER_DAY_DAYS, stepHours: 0.1, markDays: 1 },
    planet: "Jupiter",
  },
  // Saturn: like Jupiter, no ground, only air getting hotter and thicker the further
  // down. Its "ground" here is its core (see SATURN_CORE_KM), 46,000 km below the clouds.
  // A flight there comes in just above them, under its rings, and stays up; from there
  // the − button goes down through them, a stop at a time, to the core.
  saturn: {
    id: "saturn",
    name: "Saturn",
    radiusKm: SATURN_CORE_KM,
    equatorKm: SATURN_EQUATOR_KM,
    poleKm: SATURN_POLAR_KM,
    companion: null,
    moons: MOONS_OF.Saturn.map((m) => m.id),
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const v = A.HelioVector(A.Body.Saturn, t);
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: v.x - e.x, y: v.y - e.y, z: v.z - e.z };
    },
    axes: saturnAxes,
    albedo: 0.5, // (the clouds' top)
    rock: [0.3, 0.3, 0.3], // (the core: lost in the white-hot glow round it, whatever it is)
    clouds: SATURN_CLOUDS,
    rings: true,
    // (Well short of where the Sun's pull outdoes Saturn's: 65 million km. Iapetus, the
    // furthest out of its moons here, goes round 3.6 million km out; the rings end 80,000
    // km over the clouds.) The stops: far out over the rings, over them, just above the
    // clouds, into each of their decks, and on down to the core (see saturnHeightNote in
    // saturn.js).
    heights: {
      rise: SATURN_CLOUDS.top + 100,
      highest: 4000000,
      glideEnd: SATURN_CLOUDS.top + 250000,
      leave: SATURN_CLOUDS.top + 400,
      arrive: SATURN_CLOUDS.top + 100,
      // (Each, km down from the top of the clouds: the last, a kilometre above the core.)
      stops: [-250000, -40000, -2000, -100, 10, 95, 205, 400, 2000, 8000, 25000, 38000, SATURN_CLOUDS.top - 1]
        .map((down) => SATURN_CLOUDS.top - down)
        .reverse(),
    },
    day: { days: SATURN_DAY_DAYS, stepHours: 0.1, markDays: 1 },
    planet: "Saturn",
  },
  // Uranus: an ice giant, no ground either, and lying on its side. Its "ground" here is its
  // core (see URANUS_CORE_KM), 20,000 km below the clouds. A flight there comes in just
  // above them, and stays up; from there the − button goes down through them, a stop at a
  // time, to the core.
  uranus: {
    id: "uranus",
    name: "Uranus",
    radiusKm: URANUS_CORE_KM,
    equatorKm: URANUS_EQUATOR_KM,
    poleKm: URANUS_POLAR_KM,
    companion: null,
    moons: MOONS_OF.Uranus.map((m) => m.id),
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const v = A.HelioVector(A.Body.Uranus, t);
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: v.x - e.x, y: v.y - e.y, z: v.z - e.z };
    },
    axes: uranusAxes,
    albedo: 0.49, // (the clouds' top)
    rock: [0.3, 0.3, 0.3], // (the core: lost in the white-hot glow round it, whatever it is)
    clouds: URANUS_CLOUDS,
    rings: true,
    // (Well short of where the Sun's pull outdoes Uranus's: 70 million km. Oberon, the
    // furthest out of its big moons, goes round 584,000 km out; the rings end 26,000 km
    // over the clouds.) The stops: out among its
    // moons, high over it, just above the clouds, into each of their decks, and on down to
    // the core (see uranusHeightNote in uranus.js).
    heights: {
      rise: URANUS_CLOUDS.top + 100,
      highest: 1500000,
      glideEnd: URANUS_CLOUDS.top + 120000,
      leave: URANUS_CLOUDS.top + 400,
      arrive: URANUS_CLOUDS.top + 100,
      // (Each, km down from the top of the clouds: the last, a kilometre above the core.)
      stops: [-200000, -30000, -2000, -100, 5, 60, 180, 350, 2000, 5000, 10000, 16000, URANUS_CLOUDS.top - 1]
        .map((down) => URANUS_CLOUDS.top - down)
        .reverse(),
    },
    day: { days: URANUS_DAY_DAYS, stepHours: 0.1, markDays: 1 },
    planet: "Uranus",
  },
  // Neptune: the other ice giant, no ground either. Its "ground" here is its core (see
  // NEPTUNE_CORE_KM), nearly 20,000 km below the clouds. A flight there comes in just
  // above them, and stays up; from there the − button goes down through them, a stop at a
  // time, to the core.
  neptune: {
    id: "neptune",
    name: "Neptune",
    radiusKm: NEPTUNE_CORE_KM,
    equatorKm: NEPTUNE_EQUATOR_KM,
    poleKm: NEPTUNE_POLAR_KM,
    companion: null,
    moons: MOONS_OF.Neptune.map((m) => m.id),
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const v = A.HelioVector(A.Body.Neptune, t);
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: v.x - e.x, y: v.y - e.y, z: v.z - e.z };
    },
    axes: neptuneAxes,
    albedo: 0.44, // (the clouds' top)
    rock: [0.3, 0.3, 0.3], // (the core: lost in the white-hot glow round it, whatever it is)
    clouds: NEPTUNE_CLOUDS,
    // (Well short of where the Sun's pull outdoes Neptune's: 116 million km. Triton goes
    // round 355,000 km out.) The stops: out among its moons, high over it, just above the
    // clouds, into each of their decks, and on down to the core (see neptuneHeightNote in
    // neptune.js).
    heights: {
      rise: NEPTUNE_CLOUDS.top + 100,
      highest: 1000000,
      glideEnd: NEPTUNE_CLOUDS.top + 120000,
      leave: NEPTUNE_CLOUDS.top + 400,
      arrive: NEPTUNE_CLOUDS.top + 100,
      // (Each, km down from the top of the clouds: the last, a kilometre above the core.)
      stops: [-200000, -30000, -2000, -100, 5, 50, 150, 300, 2000, 5000, 10000, 15000, NEPTUNE_CLOUDS.top - 1]
        .map((down) => NEPTUNE_CLOUDS.top - down)
        .reverse(),
    },
    day: { days: NEPTUNE_DAY_DAYS, stepHours: 0.1, markDays: 1 },
    planet: "Neptune",
  },
  // Pluto: a dwarf planet out in the Kuiper belt, with ground to stand on, of nitrogen,
  // methane and water ice. Its middle is 2,100 km from the point it and Charon go round,
  // where astronomy-engine has it: the other way from Charon. Its air is a hundred-
  // thousandth as thick as at home, far too thin to light the sky (its blue haze is left
  // out).
  pluto: {
    id: "pluto",
    name: "Pluto",
    radiusKm: PLUTO_RADIUS_KM,
    companion: null,
    // (Charon: in its sky, still, 3.8° across, over the side facing it.)
    moons: ["Charon"],
    centre: (ms) => {
      const t = A.MakeTime(new Date(ms));
      const p = helioVector(A.Body.Pluto, t); // (its middle: see setCentreShift in astro.js)
      const e = A.HelioVector(A.Body.Earth, t);
      return { x: p.x - e.x, y: p.y - e.y, z: p.z - e.z };
    },
    axes: plutoAxes,
    airless: true,
    albedo: 0.52,
    rock: [0.62, 0.52, 0.44], // (pale ice, tinted by the reddish stuff sunlight makes of its methane)
    // (Charon goes round 18,400 km up: Lift off takes you part way, and you can go on past it.)
    heights: { rise: 5000, highest: 60000, glideEnd: 3000, leave: 100 },
    day: { days: PLUTO_DAY_DAYS, stepHours: 0.3, markDays: 1 },
    planet: "Pluto",
  },
  // The Sun: no ground at all, and too bright to stand on anyway. Its "ground" here is its
  // visible surface, the photosphere, and you're always up above it (`star`): a flight
  // there comes in high over its north pole, where Parker Solar Probe went closest, and
  // stays up. From there the − button goes down to just above its surface, a stop at a
  // time, and + out over the planets' orbits, to where Voyager 1 left the Sun's wind.
  sun: {
    id: "sun",
    name: "Sun",
    radiusKm: SUN_RADIUS_KM,
    companion: null,
    star: true,
    centre: (ms) => {
      const e = A.HelioVector(A.Body.Earth, A.MakeTime(new Date(ms)));
      return { x: -e.x, y: -e.y, z: -e.z };
    },
    axes: sunAxes,
    airless: true,
    // (No `albedo`: it shines with its own light. See the glowing globe in scene/earth.js.)
    // (Where the planets go round: its pull outdoes everything else's out to a light-year or more.)
    heights: {
      rise: PARKER_KM,
      highest: SUN_STOPS.at(-1),
      lowest: SUN_STOPS[0],
      glideEnd: 3 * PARKER_KM,
      leave: PARKER_KM,
      arrive: PARKER_KM,
      stops: SUN_STOPS,
      over: { lat: 90, lon: 0 }, // (where a flight there comes in: see arrivalSpot in main.js)
    },
  },
  // Io: the innermost of Jupiter's big moons, a little bigger than the Moon, 422,000 km
  // from Jupiter's middle, going round every 42 hours. It keeps one face to Jupiter,
  // which hangs nearly 20° across over that side, never moving. Its volcanoes breathe out a
  // whiff of air, far too thin to colour the sky: here it has none.
  io: {
    id: "io",
    name: "Io",
    radiusKm: IO_RADIUS_KM,
    companion: null, // (Jupiter hangs huge in its sky, but is never enlarged: see shownRadius in main.js)
    orbits: "Jupiter",
    satellite: "Io",
    centre: (ms) => moonCentre("Io", "jupiter", ms),
    axes: (ms) => lockedAxes("Io", ms),
    airless: true,
    albedo: 0.63,
    rock: [0.62, 0.56, 0.36], // (sulphur yellow, with white frost and dark lava: see its map)
    // (Short of where Jupiter's pull outdoes its own, about 10,000 km out from its middle.)
    heights: { rise: 5000, highest: 8000, glideEnd: 3000, leave: 100 },
    day: { days: IO_DAY_DAYS, stepHours: 0.25, markDays: 1 },
  },
  // Europa: the next one out, a little smaller than the Moon, 671,000 km from Jupiter's
  // middle, going round in three and a half days. Jupiter hangs 12° across over the
  // side facing it. Its ice sends up a whiff of oxygen, far too thin to see: no air.
  europa: {
    id: "europa",
    name: "Europa",
    radiusKm: EUROPA_RADIUS_KM,
    companion: null,
    orbits: "Jupiter",
    satellite: "Europa",
    centre: (ms) => moonCentre("Europa", "jupiter", ms),
    axes: (ms) => lockedAxes("Europa", ms),
    airless: true,
    albedo: 0.67,
    rock: [0.64, 0.61, 0.56], // (ice, a faint cream, browner along its cracks: see its map)
    // (Short of where Jupiter's pull outdoes its own, about 13,000 km out from its middle.)
    heights: { rise: 5000, highest: 10000, glideEnd: 3000, leave: 100 },
    day: { days: EUROPA_DAY_DAYS, stepHours: 0.5, markDays: 1 },
  },
  // Ganymede: the third, the biggest moon in the Solar System, 1,070,000 km from
  // Jupiter's middle, going round in a week. Jupiter hangs more than 7½° across over the side
  // facing it. Like Europa's, its ice sends up a whiff of oxygen: no air.
  ganymede: {
    id: "ganymede",
    name: "Ganymede",
    radiusKm: GANYMEDE_RADIUS_KM,
    companion: null,
    orbits: "Jupiter",
    satellite: "Ganymede",
    centre: (ms) => moonCentre("Ganymede", "jupiter", ms),
    axes: (ms) => lockedAxes("Ganymede", ms),
    airless: true,
    albedo: 0.43,
    rock: [0.45, 0.42, 0.38], // (dark old ice and paler grooved bands, a brownish grey: see its map)
    // (Short of where Jupiter's pull outdoes its own, about 32,000 km out from its middle.)
    heights: { rise: 5000, highest: 20000, glideEnd: 3000, leave: 100 },
    day: { days: GANYMEDE_DAY_DAYS, stepHours: 1, markDays: 1 },
  },
  // Callisto: the outermost, 1,883,000 km from Jupiter's middle, going round in 17
  // days. Jupiter hangs more than 4° across over the side facing it. No air to speak of.
  callisto: {
    id: "callisto",
    name: "Callisto",
    radiusKm: CALLISTO_RADIUS_KM,
    companion: null,
    orbits: "Jupiter",
    satellite: "Callisto",
    centre: (ms) => moonCentre("Callisto", "jupiter", ms),
    axes: (ms) => lockedAxes("Callisto", ms),
    airless: true,
    albedo: 0.22,
    rock: [0.24, 0.22, 0.19], // (dark, dusty, brownish, with bright crater rims: see its map)
    // (Short of where Jupiter's pull outdoes its own, about 50,000 km out from its middle.)
    heights: { rise: 5000, highest: 30000, glideEnd: 3000, leave: 100 },
    day: { days: CALLISTO_DAY_DAYS, stepHours: 1, markDays: 1 },
  },
  // Mimas: the innermost of Saturn's big moons, 186,000 km from its middle, going round in
  // under a day. Saturn hangs 38° across over the side facing it, its rings edge on.
  mimas: {
    id: "mimas",
    name: "Mimas",
    radiusKm: MIMAS_RADIUS_KM,
    companion: null,
    orbits: "Saturn",
    satellite: "Mimas",
    centre: (ms) => moonCentre("Mimas", "saturn", ms),
    axes: (ms) => lockedAxes("Mimas", ms),
    airless: true,
    albedo: 0.6,
    rock: [0.62, 0.62, 0.6], // (grey-white ice, crowded with craters)
    // (Saturn's pull outdoes its own only about 300 km up: as over Phobos, you can go higher, to see it whole)
    heights: { rise: 300, highest: 3000, glideEnd: 200, leave: 20 },
    day: { days: MIMAS_DAY_DAYS, stepHours: 0.1, markDays: 1 },
  },
  // Enceladus: 238,000 km out, going round in 33 hours. Saturn hangs 29° across over the side
  // facing it. The jets from its south pole make a thin cloud round it, far too thin to see from the ground: no air.
  enceladus: {
    id: "enceladus",
    name: "Enceladus",
    radiusKm: ENCELADUS_RADIUS_KM,
    companion: null,
    orbits: "Saturn",
    satellite: "Enceladus",
    centre: (ms) => moonCentre("Enceladus", "saturn", ms),
    axes: (ms) => lockedAxes("Enceladus", ms),
    airless: true,
    albedo: 0.81,
    rock: [0.92, 0.94, 0.96], // (fresh, brilliant white snow: the whitest ground in the Solar System)
    // (Saturn's pull outdoes its own about 700 km up: you can go higher, to see it whole)
    heights: { rise: 500, highest: 5000, glideEnd: 300, leave: 30 },
    day: { days: ENCELADUS_DAY_DAYS, stepHours: 0.1, markDays: 1 },
  },
  // Tethys: 295,000 km out, going round in 45 hours. Saturn hangs 23° across over the side facing it.
  tethys: {
    id: "tethys",
    name: "Tethys",
    radiusKm: TETHYS_RADIUS_KM,
    companion: null,
    orbits: "Saturn",
    satellite: "Tethys",
    centre: (ms) => moonCentre("Tethys", "saturn", ms),
    axes: (ms) => lockedAxes("Tethys", ms),
    airless: true,
    albedo: 0.8,
    rock: [0.85, 0.85, 0.84], // (nearly pure water ice)
    // (Saturn's pull outdoes its own about 1,600 km up)
    heights: { rise: 1000, highest: 8000, glideEnd: 600, leave: 50 },
    day: { days: TETHYS_DAY_DAYS, stepHours: 0.2, markDays: 1 },
  },
  // Dione: 377,000 km out, going round in 2 days 18 hours. Saturn hangs 18° across over the side facing it.
  dione: {
    id: "dione",
    name: "Dione",
    radiusKm: DIONE_RADIUS_KM,
    companion: null,
    orbits: "Saturn",
    satellite: "Dione",
    centre: (ms) => moonCentre("Dione", "saturn", ms),
    axes: (ms) => lockedAxes("Dione", ms),
    airless: true,
    albedo: 0.6,
    rock: [0.64, 0.63, 0.61], // (ice, a little darker on the side it trails with)
    // (Saturn's pull outdoes its own about 2,700 km up)
    heights: { rise: 1500, highest: 10000, glideEnd: 800, leave: 50 },
    day: { days: DIONE_DAY_DAYS, stepHours: 0.25, markDays: 1 },
  },
  // Rhea: Saturn's second biggest moon, 527,000 km out, going round in four and a half days.
  // Saturn hangs 13° across over the side facing it.
  rhea: {
    id: "rhea",
    name: "Rhea",
    radiusKm: RHEA_RADIUS_KM,
    companion: null,
    orbits: "Saturn",
    satellite: "Rhea",
    centre: (ms) => moonCentre("Rhea", "saturn", ms),
    axes: (ms) => lockedAxes("Rhea", ms),
    airless: true,
    albedo: 0.6,
    rock: [0.64, 0.62, 0.59], // (old, cratered ice)
    // (Saturn's pull outdoes its own about 5,000 km up)
    heights: { rise: 2500, highest: 15000, glideEnd: 1200, leave: 80 },
    day: { days: RHEA_DAY_DAYS, stepHours: 0.5, markDays: 1 },
  },
  // Titan: Saturn's biggest moon, 1,222,000 km out, going round in 16 days, under air
  // half as thick again as the Earth's, and a haze that hides the ground (see titanair.js).
  // Saturn hangs nearly 6° across over the side facing it, but from the ground the haze hides it.
  titan: {
    id: "titan",
    name: "Titan",
    radiusKm: TITAN_RADIUS_KM,
    companion: null,
    orbits: "Saturn",
    satellite: "Titan",
    centre: (ms) => moonCentre("Titan", "saturn", ms),
    axes: (ms) => lockedAxes("Titan", ms),
    albedo: 0.22, // (the haze's top)
    rock: [0.16, 0.13, 0.1], // (dark, damp sand and pebbles of ice, as Huygens saw them)
    clouds: TITAN_HAZE,
    // (Well short of where Saturn's pull outdoes its own, about 50,000 km out from its middle.)
    // Down through the haze: above it, in its top, where Huygens opened its parachute, at
    // the cold top of the lower air, out of the bottom of the haze, and near the ground.
    heights: {
      rise: 350,
      highest: 40000,
      glideEnd: 3000,
      leave: 400,
      arrive: 350,
      stops: [1, 10, 30, 45, 150, 250, 350],
    },
    day: { days: TITAN_DAY_DAYS, stepHours: 2, markDays: 2 },
  },
  // Iapetus: far out, 3,561,000 km from Saturn's middle, going round in 79 days, on an
  // orbit tipped 15° to the rings. Saturn hangs under 2° across over the side facing it.
  iapetus: {
    id: "iapetus",
    name: "Iapetus",
    radiusKm: IAPETUS_RADIUS_KM,
    companion: null,
    orbits: "Saturn",
    satellite: "Iapetus",
    centre: (ms) => moonCentre("Iapetus", "saturn", ms),
    axes: (ms) => lockedAxes("Iapetus", ms),
    airless: true,
    albedo: 0.3,
    rock: [0.3, 0.26, 0.22], // (its two sides: snow-white behind, coal-dark in front, where most places are)
    // (Short of where Saturn's pull outdoes its own, about 35,000 km out from its middle)
    heights: { rise: 3000, highest: 30000, glideEnd: 1500, leave: 100 },
    day: { days: IAPETUS_DAY_DAYS, stepHours: 4, markDays: 4 },
  },
  // Miranda: the innermost of Uranus's big moons, 130,000 km from its middle, going round in
  // 34 hours. Uranus hangs nearly 23° across over the side facing it.
  miranda: {
    id: "miranda",
    name: "Miranda",
    radiusKm: MIRANDA_RADIUS_KM,
    companion: null,
    orbits: "Uranus",
    satellite: "Miranda",
    centre: (ms) => moonCentre("Miranda", "uranus", ms),
    axes: (ms) => lockedAxes("Miranda", ms, true),
    airless: true,
    albedo: 0.2,
    rock: [0.34, 0.34, 0.33], // (grey ice, darkened by long ages in space)
    // (Uranus's pull outdoes its own about 600 km up: as over Mimas, you can go higher, to see it whole)
    heights: { rise: 300, highest: 3000, glideEnd: 200, leave: 20 },
    day: { days: MIRANDA_DAY_DAYS, stepHours: 0.1, markDays: 1 },
  },
  // Ariel: 191,000 km out, going round in two and a half days. Uranus hangs 15° across over
  // the side facing it.
  ariel: {
    id: "ariel",
    name: "Ariel",
    radiusKm: ARIEL_RADIUS_KM,
    companion: null,
    orbits: "Uranus",
    satellite: "Ariel",
    centre: (ms) => moonCentre("Ariel", "uranus", ms),
    axes: (ms) => lockedAxes("Ariel", ms, true),
    airless: true,
    albedo: 0.23,
    rock: [0.4, 0.4, 0.4], // (the brightest of the five: younger ice)
    // (Uranus's pull outdoes its own about 2,600 km up)
    heights: { rise: 1500, highest: 10000, glideEnd: 800, leave: 50 },
    day: { days: ARIEL_DAY_DAYS, stepHours: 0.2, markDays: 1 },
  },
  // Umbriel: 266,000 km out, going round in four days. Uranus hangs 11° across over the side
  // facing it.
  umbriel: {
    id: "umbriel",
    name: "Umbriel",
    radiusKm: UMBRIEL_RADIUS_KM,
    companion: null,
    orbits: "Uranus",
    satellite: "Umbriel",
    centre: (ms) => moonCentre("Umbriel", "uranus", ms),
    axes: (ms) => lockedAxes("Umbriel", ms, true),
    airless: true,
    albedo: 0.1,
    rock: [0.17, 0.17, 0.17], // (the darkest of the five: old ice, as dark as weathered asphalt)
    // (Uranus's pull outdoes its own about 3,900 km up)
    heights: { rise: 1500, highest: 10000, glideEnd: 800, leave: 50 },
    day: { days: UMBRIEL_DAY_DAYS, stepHours: 0.25, markDays: 1 },
  },
  // Titania: Uranus's biggest moon, 436,000 km out, going round in nearly nine days. Uranus
  // hangs nearly 7° across over the side facing it.
  titania: {
    id: "titania",
    name: "Titania",
    radiusKm: TITANIA_RADIUS_KM,
    companion: null,
    orbits: "Uranus",
    satellite: "Titania",
    centre: (ms) => moonCentre("Titania", "uranus", ms),
    axes: (ms) => lockedAxes("Titania", ms, true),
    airless: true,
    albedo: 0.17,
    rock: [0.3, 0.28, 0.27], // (grey ice, a little reddish)
    // (Uranus's pull outdoes its own about 9,500 km up)
    heights: { rise: 2500, highest: 15000, glideEnd: 1200, leave: 80 },
    day: { days: TITANIA_DAY_DAYS, stepHours: 0.5, markDays: 1 },
  },
  // Oberon: the outermost, 584,000 km out, going round in 13 and a half days. Uranus hangs
  // 5° across over the side facing it.
  oberon: {
    id: "oberon",
    name: "Oberon",
    radiusKm: OBERON_RADIUS_KM,
    companion: null,
    orbits: "Uranus",
    satellite: "Oberon",
    centre: (ms) => moonCentre("Oberon", "uranus", ms),
    axes: (ms) => lockedAxes("Oberon", ms, true),
    airless: true,
    albedo: 0.14,
    rock: [0.25, 0.23, 0.22], // (dark grey ice, a little reddish)
    // (Uranus's pull outdoes its own about 12,500 km up)
    heights: { rise: 2500, highest: 15000, glideEnd: 1200, leave: 80 },
    day: { days: OBERON_DAY_DAYS, stepHours: 1, markDays: 1 },
  },
  // Triton: Neptune's one big moon, 355,000 km out, going round backwards in under six
  // days, on an orbit tipped 23° to Neptune's equator. Neptune hangs 8° across over the
  // side facing it.
  triton: {
    id: "triton",
    name: "Triton",
    radiusKm: TRITON_RADIUS_KM,
    companion: null,
    orbits: "Neptune",
    satellite: "Triton",
    centre: (ms) => moonCentre("Triton", "neptune", ms),
    axes: (ms) => lockedAxes("Triton", ms, true),
    // (Its air, of nitrogen, is a hundred-thousandth as thick as at home: far too thin to
    // light the sky. Its faint haze is left out.)
    airless: true,
    albedo: 0.76,
    rock: [0.78, 0.72, 0.7], // (frost of nitrogen and methane, pale and a little pink)
    // (Neptune's pull outdoes its own about 13,000 km up: as over the others, you can go
    // higher, to see it whole)
    heights: { rise: 4000, highest: 25000, glideEnd: 2000, leave: 100 },
    day: { days: TRITON_DAY_DAYS, stepHours: 0.3, markDays: 1 },
  },
  // Charon: Pluto's big moon, half its size, 19,600 km from its middle, going round in six
  // days nine hours, as Pluto turns: so Pluto hangs still over the side facing it, 7° across,
  // and Charon still in Pluto's sky.
  charon: {
    id: "charon",
    name: "Charon",
    radiusKm: CHARON_RADIUS_KM,
    companion: null,
    orbits: "Pluto",
    satellite: "Charon",
    // (From Pluto it's nearly 4° across, still over the side facing it: drawn as its globe, with
    // its map, as Pluto is from Charon, not as a plain disc, as the other planets' moons are.)
    globeInSky: true,
    centre: (ms) => moonCentre("Charon", "pluto", ms),
    axes: (ms) => lockedAxes("Charon", ms),
    airless: true,
    albedo: 0.41,
    rock: [0.4, 0.39, 0.38], // (grey water ice)
    // (Pluto's pull outdoes its own about 4,500 km up: as over the others, you can go
    // higher, to see it whole)
    heights: { rise: 2000, highest: 15000, glideEnd: 1000, leave: 50 },
    day: { days: CHARON_DAY_DAYS, stepHours: 0.3, markDays: 1 },
  },
};

/** Whether `id` is one of the worlds (and not, say, "constructor", from a link). */
export const isWorld = (id) => typeof id === "string" && Object.hasOwn(WORLDS, id);

/** Whether a world has air (the Earth, Venus, Mars, Jupiter, Saturn, Uranus, Neptune and Titan do; the Moon, Mercury, Pluto and the other moons don't, to speak of). */
export const hasAir = (world) => isWorld(world) && !WORLDS[world].airless;

/**
 * Not the Earth or the Moon: a planet, a planet's moon, or the Sun, out among the planets,
 * where the sky's worked out from the Sun (see computeSky).
 */
export const isPlanetWorld = (world) =>
  isWorld(world) && !!(WORLDS[world].planet || WORLDS[world].orbits || WORLDS[world].star);

/** A moon of a planet you can stand on (Phobos, Deimos, Jupiter's big four, Saturn's seven, Uranus's five, Triton, Charon): the planet it goes round's world ("mars"), or null. */
export const planetAbove = (world) => (isWorld(world) && WORLDS[world].orbits?.toLowerCase()) || null;

/** The worlds that are a planet's moons (Phobos, Deimos, Jupiter's big four, Saturn's seven, Uranus's five, Triton, Charon). */
export const MOON_WORLDS = Object.keys(WORLDS).filter((w) => WORLDS[w].orbits);

/**
 * Whether world `id` is drawn at its true size in the sky of world `from`, never enlarged:
 * a moon's planet (Mars from Phobos), or a moon drawn as its own globe (Charon from Pluto).
 */
export const trueSizeFrom = (id, from) =>
  planetAbove(from) === id || (isWorld(id) && !!WORLDS[id].globeInSky && planetAbove(id) === from);

/**
 * What Enlarge makes bigger besides the Sun, named for the switch ("Moon", "moons",
 * "other moons"), or null: on Mars, its two little moons; on a moon, its planet's others.
 * Never one drawn at true size as a globe (Charon, from Pluto) or the one you're on.
 */
export function enlargedBesideSun(world) {
  const w = WORLDS[world];
  if (w.companion) return w.companion;
  const others = (ids) =>
    (ids ?? []).filter((id) => id.toLowerCase() !== world && !WORLDS[id.toLowerCase()]?.globeInSky).length > 0;
  if (w.moons) return others(w.moons) ? "moons" : null;
  if (w.orbits) return others(WORLDS[w.orbits.toLowerCase()].moons) ? "other moons" : null;
  return null;
}

/**
 * Whether Enlarge changes anything there: not on Pluto or Charon, with nothing beside the
 * Sun to enlarge and the Sun itself about a minute of arc across at most (49″ to 66″ over
 * Pluto's year), a point in its own glare however big it's drawn; and not over the Sun,
 * which is the world below you.
 */
export const enlargesAnything = (world) =>
  world !== "sun" && (!!enlargedBesideSun(world) || (planetAbove(world) ?? world) !== "pluto");

/** The giant planets you can go into (Jupiter, Saturn, Uranus, Neptune): no ground, only air, squashed by their turning. */
export const GIANTS = Object.keys(WORLDS).filter((w) => WORLDS[w].equatorKm);

/** A world's name in a sentence: "the Earth", "the Moon", but "Mars", "Phobos", "Io". */
export const theWorld = (world) =>
  WORLDS[world].planet || WORLDS[world].orbits ? WORLDS[world].name : `the ${WORLDS[world].name}`;

/** How far out from a world's centre its globe is drawn, seen from above (km): its clouds' top, if it has them. */
export const globeRadiusKm = (world) => WORLDS[world].radiusKm + (WORLDS[world].clouds?.top ?? 0);

/** Its globe's radius across its equator (km): more than globeRadiusKm on a squashed world (see surfaceLift). */
export const equatorKm = (world) => WORLDS[world].equatorKm ?? globeRadiusKm(world);

/**
 * How far out from its mean size a world's surface is towards `d` (a J2000 direction
 * from its centre), in km: 0, but on Jupiter, squashed by its fast turning, 1,600 km
 * more over the equator and 3,000 km less over the poles (on Saturn, 2,000 and 3,900; on Uranus, 200 and 400; on Neptune, 140 and 280).
 * Heights are measured from there (see positionOn), so its cloud tops are at the same
 * height all round it.
 */
export function surfaceLift(world, d, ms) {
  const w = WORLDS[world];
  if (!w.equatorKm) return 0;
  const z = dot(unit(d), w.axes(ms).z);
  const a = w.equatorKm;
  const c = w.poleKm;
  return (a * c) / Math.sqrt(c * c * (1 - z * z) + a * a * z * z) - globeRadiusKm(world);
}

/**
 * Rising off a world, how far the land below has faded into its globe: 0 standing
 * on it, 1 gone. Over most worlds it goes between 3 and 15 km up. Under clouds, the
 * globe drawn is their top, so the land (lost in the haze, but solid, hiding what's
 * below the horizon) stays until you're out over them.
 */
export function landFall(world, km) {
  const c = WORLDS[world].clouds;
  // (On a world as small as Phobos, sooner: 15 km up, you can see all of its side below you.)
  const r = WORLDS[world].radiusKm;
  const [from, to] = c ? [c.top, c.top + 2] : [Math.min(3, r / 10), Math.min(15, r / 2)];
  const t = Math.min(1, Math.max(0, (km - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * Whether, `km` up over a world, you're in the air of its clouds (Venus's, Jupiter's),
 * where you're carried round with it as it turns, not held still against the stars.
 */
export function carriedRound(world, km) {
  const c = WORLDS[world].clouds;
  return !!c && km < c.top + c.airTop[1];
}

/**
 * How a world has turned between two moments, as a Matrix4 (J2000 to J2000): a
 * direction fixed to it at `fromMs`, turned by this, is where it points at `toMs`.
 */
export function worldTurn(world, fromMs, toMs, out = new Matrix4()) {
  const basis = (ms, m) => {
    const { x, y, z } = WORLDS[world].axes(ms);
    return m.set(x.x, y.x, z.x, 0, x.y, y.y, z.y, 0, x.z, y.z, z.z, 0, 0, 0, 0, 1); // (its own axes → J2000)
  };
  return basis(toMs, out).multiply(basis(fromMs, new Matrix4()).transpose());
}

/**
 * Where the height buttons take you next over a world, from `km` up: three times as
 * high (`up`) or a third as high, or, among its `stops`, the next one. Kept between
 * `min` and its `highest`.
 */
export function nextHeight(world, km, up, min = 1) {
  const { highest, stops = [] } = WORLDS[world].heights;
  const top = stops.length ? stops[stops.length - 1] : 0;
  // (A stop you're at, give or take a metre: over Jupiter, heights are from its core, 60,000 km down.)
  const near = 0.001;
  let to;
  if (up) to = km < top - near ? stops.find((s) => s > km + near) : km * 3;
  else if (km <= top + near) to = [...stops].reverse().find((s) => s < km - near) ?? km / 3;
  else to = Math.max(km / 3, top);
  return Math.min(highest, Math.max(min, to));
}

/** The direction from a world's centre out through a place on it (J2000, a unit vector). */
export function surfaceDirection(world, lat, lon, ms) {
  const { x, y, z } = WORLDS[world].axes(ms);
  const cl = Math.cos(lat * D2R);
  const a = cl * Math.cos(lon * D2R);
  const b = cl * Math.sin(lon * D2R);
  const c = Math.sin(lat * D2R);
  return { x: a * x.x + b * y.x + c * z.x, y: a * x.y + b * y.y + c * z.y, z: a * x.z + b * y.z + c * z.z };
}

/** The other way: the latitude and longitude (degrees) under a J2000 direction from a world's centre. */
export function latLonOf(world, d, ms) {
  const { x, y, z } = WORLDS[world].axes(ms);
  const u = unit(d);
  return { lat: Math.asin(Math.max(-1, Math.min(1, dot(u, z)))) / D2R, lon: Math.atan2(dot(u, y), dot(u, x)) / D2R };
}

/**
 * Where you are, from the Earth's centre (J2000, AU): `km` above a place on a
 * world (0 standing on it).
 */
export function positionOn(world, lat, lon, ms, km = 0) {
  const c = WORLDS[world].centre(ms);
  const d = surfaceDirection(world, lat, lon, ms);
  const r = (WORLDS[world].radiusKm + km + surfaceLift(world, d, ms)) / AU_KM;
  return { x: c.x + d.x * r, y: c.y + d.y * r, z: c.z + d.z * r };
}

/**
 * The view frame standing on a world: J2000 → your horizon (x east, y up, z
 * south), as a Matrix4. North is along the ground towards the world's north pole.
 */
export function surfaceFrame(world, lat, lon, ms, out = new Matrix4()) {
  const up = surfaceDirection(world, lat, lon, ms);
  const pole = WORLDS[world].axes(ms).z;
  let east = cross(pole, up);
  // (At a pole, any way is south: take the one towards 0° longitude as "north".)
  if (Math.hypot(east.x, east.y, east.z) < 1e-9) east = WORLDS[world].axes(ms).y;
  east = unit(east);
  const north = cross(up, east);
  return out.set(east.x, east.y, east.z, 0, up.x, up.y, up.z, 0, -north.x, -north.y, -north.z, 0, 0, 0, 0, 1);
}

/**
 * The place on a world nearest to a point in space (J2000, AU, from the Earth's
 * centre): the one right under it, where it's straight overhead.
 */
export function placeUnder(world, pos, ms) {
  const c = WORLDS[world].centre(ms);
  return latLonOf(world, { x: pos.x - c.x, y: pos.y - c.y, z: pos.z - c.z }, ms);
}

/**
 * `k` of the way (0…1) round from unit vector `a` to unit vector `b`, the shortest
 * way. (From one to its exact opposite, every way's as short: then it goes by the
 * north, the +z end, or along x from a pole, rather than dividing by nothing.)
 */
export function slerp(a, b, k) {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  if (angle < 1e-9) return b;
  const s = Math.sin(angle);
  if (s > 1e-6) return add(scale(a, Math.sin((1 - k) * angle) / s), scale(b, Math.sin(k * angle) / s));
  // (Square to a, towards the north: z, less the part of it along a.)
  const north = Math.abs(a.z) < 0.99 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
  const w = unit(add(north, scale(a, -dot(north, a))));
  return add(scale(a, Math.cos(k * angle)), scale(w, Math.sin(k * angle)));
}

/** Going round a world: the shortest way from one place to another, `k` of the way (0…1). */
export function alongGreatCircle(from, to, k) {
  const v = (p) => {
    const cl = Math.cos(p.lat * D2R);
    return { x: cl * Math.cos(p.lon * D2R), y: cl * Math.sin(p.lon * D2R), z: Math.sin(p.lat * D2R) };
  };
  const a = v(from);
  const b = v(to);
  if (Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) < 1e-9) return { lat: to.lat, lon: to.lon };
  const p = slerp(a, b, k);
  return { lat: Math.asin(Math.max(-1, Math.min(1, p.z))) / D2R, lon: Math.atan2(p.y, p.x) / D2R };
}

/**
 * How much of the part of a world you can see is in sunlight (0…1), seen from
 * up above it: `belowRadius` is how big the world looks (its angular radius, as
 * from above it, radians), `sunAway` how far round it the Sun is from straight
 * over you (radians, at its centre). From far off you see half the world, and
 * about half of that is lit, whichever half; close by (only the ground within
 * 20° of below you shows from the ISS), all of it or none, as you're over day
 * or night.
 */
export function litPartInView(belowRadius, sunAway) {
  const seen = Math.PI / 2 - belowRadius; // the ground in view reaches this far round
  return Math.max(0, Math.min(1, (seen + Math.PI / 2 - sunAway) / (2 * seen)));
}

/**
 * How much of the Sun's light falls on level ground with the Sun this low, as a
 * share of what it would give straight overhead (so sin(altitude) once it's
 * wholly up). Rising, only the part of its disc above the horizon shines, and
 * that part is lower than its middle. On a world with no air it matters: from
 * Mercury the Sun's well over a degree and a half across, and near the warm poles
 * it can hang half-risen for days. `alt`: its middle's height above the horizon,
 * `radius`: its angular radius (both degrees).
 */
export function risenSun(alt, radius) {
  if (alt >= radius) return Math.sin(alt * D2R);
  if (alt <= -radius) return 0;
  // Across the disc, in its radii: a strip u up from its middle is 2√(1 − u²) wide
  // and (alt/radius + u) radii up. Add up the strips above the horizon.
  const c = alt / radius;
  const a = -c;
  const width = Math.PI / 2 - a * Math.sqrt(1 - a * a) - Math.asin(a); // ∫ 2√(1 − u²) du, a to 1
  const height = (2 / 3) * (1 - a * a) ** 1.5; // ∫ 2u√(1 − u²) du, a to 1
  return (radius * D2R * (c * width + height)) / Math.PI;
}

/**
 * How much of the Sun's disc is above the horizon (0…1): `alt` its middle's
 * height, `radius` its angular radius (both degrees). With no air, its glare
 * comes from that part alone, and goes as its top edge does.
 */
export function risenPart(alt, radius) {
  if (alt >= radius) return 1;
  if (alt <= -radius) return 0;
  const a = -alt / radius;
  return (Math.PI / 2 - a * Math.sqrt(1 - a * a) - Math.asin(a)) / Math.PI;
}

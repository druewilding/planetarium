// The worlds you can stand on: the Earth, the Moon, Mercury, Venus, Mars, and Mars's
// little moons, Phobos and Deimos. Each has a centre (in
// space.js's J2000 frame, measured from the Earth's centre, in AU), a size, and
// its own axes, turning as it spins, so a place on it (latitude and longitude)
// can be found in space, and the sky seen from there worked out.
//
// On the Moon, latitude and longitude are its own (selenographic): 0° N 0° E is
// the middle of the side that faces the Earth, and east is towards the Sea of
// Crises, as on maps of the Moon since 1961. On Mercury, Venus and Mars, east
// longitudes too, as MESSENGER's, Magellan's and Viking's maps have them. On Phobos and
// Deimos, 0° N 0° E is the middle of the side that faces Mars, with east longitudes.

import { Matrix4 } from "three";

import { A, AU_KM, D2R, MOON_RADIUS_KM } from "./astro.js";
import { CLOUDS } from "./clouds.js";
import {
  DEIMOS_DAY_DAYS,
  DEIMOS_RADIUS_KM,
  EARTH_RADIUS_KM,
  MARS_DAY_DAYS,
  MARS_RADIUS_KM,
  MERCURY_DAY_DAYS,
  MERCURY_RADIUS_KM,
  MOON_DAY_DAYS,
  PHOBOS_DAY_DAYS,
  PHOBOS_RADIUS_KM,
  VENUS_DAY_DAYS,
  VENUS_RADIUS_KM,
} from "./constants.js";
import { moonOffset } from "./satellites.js";
import { earthAxes } from "./space.js";

/**
 * Which way a body is turned at an instant: its own axes (x out through
 * 0° N 0° E, y through 0° N 90° E, z through its north pole) as J2000
 * directions, from the IAU's model of its spin (for the Moon, with its wobble,
 * the libration).
 */
const turned = new Map(); // body → { ms, axes }: asked for several times a frame, for the same instant
function bodyAxes(body, ms) {
  const kept = turned.get(body);
  if (kept?.ms === ms) return kept.axes;
  const axis = A.RotationAxis(body, new Date(ms));
  const a0 = axis.ra * 15 * D2R;
  const n = axis.north;
  const node = { x: -Math.sin(a0), y: Math.cos(a0), z: 0 }; // where its equator crosses the Earth's, going north
  const nxq = cross(n, node);
  const w = (axis.spin % 360) * D2R;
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

/**
 * A moon that keeps one face to its planet, as Phobos and Deimos do to Mars: its x
 * towards the planet (so 0° N 0° E is where the planet's overhead), z up its orbit's
 * pole, and y the way it's come from (so its leading side is at 90° W). (Phobos
 * rocks to and fro by about a degree as it goes round: left out.)
 */
function lockedAxes(id, ms) {
  const { pos, vel } = moonOffset(id, ms);
  const x = unit(scale(pos, -1));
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
//   glide `glideEnd` over it, and one from it first rises `leave`. A flight to a world
//   with `arrive` comes down only that far, and stays up; and through thick air, the
//   height buttons stop at each of its `stops` (see nextHeight).
// - `clouds`: where its clouds are (see clouds.js); the globe drawn from above is
//   their top.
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
    clouds: CLOUDS,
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
};

/** Whether `id` is one of the worlds (and not, say, "constructor", from a link). */
export const isWorld = (id) => typeof id === "string" && Object.hasOwn(WORLDS, id);

/** Whether a world has air (the Earth, Venus and Mars do; the Moon and Mercury don't). */
export const hasAir = (world) => isWorld(world) && !WORLDS[world].airless;

/**
 * Not the Earth or the Moon: a planet, or a planet's moon, out among the planets,
 * where the sky's worked out from the Sun (see computeSky).
 */
export const isPlanetWorld = (world) => isWorld(world) && !!(WORLDS[world].planet || WORLDS[world].orbits);

/** A moon of a planet you can stand on (Phobos, Deimos): the planet it goes round's world ("mars"), or null. */
export const planetAbove = (world) => (isWorld(world) && WORLDS[world].orbits?.toLowerCase()) || null;

/** A world's name in a sentence: "the Earth", "the Moon", but "Mars", "Phobos". */
export const theWorld = (world) =>
  WORLDS[world].planet || WORLDS[world].orbits ? WORLDS[world].name : `the ${WORLDS[world].name}`;

/** How far out from a world's centre its globe is drawn, seen from above (km): its clouds' top, if it has them. */
export const globeRadiusKm = (world) => WORLDS[world].radiusKm + (WORLDS[world].clouds?.top ?? 0);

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
 * Where the height buttons take you next over a world, from `km` up: three times as
 * high (`up`) or a third as high, or, among its `stops`, the next one. Kept between
 * `min` and its `highest`.
 */
export function nextHeight(world, km, up, min = 1) {
  const { highest, stops = [] } = WORLDS[world].heights;
  const top = stops.length ? stops[stops.length - 1] : 0;
  let to;
  if (up) to = km < top * 0.999 ? stops.find((s) => s > km * 1.001) : km * 3;
  else if (km <= top * 1.001) to = [...stops].reverse().find((s) => s < km * 0.999) ?? km / 3;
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
  const r = (WORLDS[world].radiusKm + km) / AU_KM;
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

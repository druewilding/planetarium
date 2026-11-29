// The worlds you can stand on: the Earth, the Moon and Mercury. Each has a centre (in
// space.js's J2000 frame, measured from the Earth's centre, in AU), a size, and
// its own axes, turning as it spins, so a place on it (latitude and longitude)
// can be found in space, and the sky seen from there worked out.
//
// On the Moon, latitude and longitude are its own (selenographic): 0° N 0° E is
// the middle of the side that faces the Earth, and east is towards the Sea of
// Crises, as on maps of the Moon since 1961. On Mercury, east longitudes too,
// as MESSENGER's maps have them.

import { Matrix4 } from "three";

import { A, AU_KM, D2R, MOON_RADIUS_KM } from "./astro.js";
import { EARTH_RADIUS_KM, MERCURY_DAY_DAYS, MERCURY_RADIUS_KM, MOON_DAY_DAYS } from "./constants.js";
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
// - `heights` (km): Lift off rises to `rise`, and you can go up to `highest` (well
//   short of where something else's pull outdoes its own); a flight to it ends its
//   glide `glideEnd` over it, and one from it first rises `leave`.
// - `day`: off the Earth, a day lasts weeks or months, and the Sun's path is drawn
//   over a whole one (`days` long), a point every `stepHours`, a date every `markDays`.
export const WORLDS = {
  earth: {
    id: "earth",
    name: "Earth",
    radiusKm: EARTH_RADIUS_KM,
    // What hangs big in its sky, besides the Sun (for "Enlarge Sun & …"). On Mars it
    // would be "Phobos & Deimos"; on Enceladus, "Saturn".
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
    // (Well short of where the Sun's pull outdoes Mercury's: about 175,000 km, at its
    // nearest the Sun.)
    heights: { rise: 7500, highest: 100000, glideEnd: 5000, leave: 100 },
    // (On Mercury the Sun stops and goes back for a while, near its nearest the Sun, and
    // the path doubles back.)
    day: { days: MERCURY_DAY_DAYS, stepHours: 4, markDays: 4 },
    planet: "Mercury", // (its id in PLANETS)
  },
};

/** Whether `id` is one of the worlds (and not, say, "constructor", from a link). */
export const isWorld = (id) => typeof id === "string" && Object.hasOwn(WORLDS, id);

/** Whether a world has air (the Earth does; the Moon and Mercury don't). */
export const hasAir = (world) => isWorld(world) && !WORLDS[world].airless;

/** Not the Earth or the Moon: a planet, where the sky's worked out from the Sun (see computeSky). */
export const isPlanetWorld = (world) => isWorld(world) && !!WORLDS[world].planet;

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

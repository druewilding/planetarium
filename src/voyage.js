// Flying from one world to another (the Earth, the Moon, the planets, Mars's moons), faster
// than light: the clock keeps going as it was, and the trip takes seconds.
//
// You rise off the ground as in Lift off, then glide from high over the place
// you left to high over the place you're going, and come down there as in Land.
// This is the glide in between. It's worked out in powers of ten, like the
// climb: half the way out from the world you left, then half the way in to the
// other, so the first fades behind you as the second grows ahead. It heads
// straight out and straight in, and turns round a world (never through it)
// only close to it: to land on the far side of the Earth, say, you come in
// towards it, and then fly round over it.
//
// Or it can end at a point in space (where a spacecraft is as the glide sets
// off: the trip's `to.pos`), from the Moon to the Webb telescope, say: then it
// heads straight for it, not for the Earth first. (A fixed point, not the craft
// itself: with time running fast, a low orbit would whip the whole way round the
// Earth many times over. The ride catches it up from there.)

import { A, AU_KM } from "./astro.js";
import { globeRadiusKm, isPlanetWorld, positionOn, slerp, surfaceLift, WORLDS } from "./worlds.js";

/** How long the glide takes, in seconds. */
export const GLIDE_SECONDS = 4;

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const unit = (a) => {
  const r = len(a);
  return { x: a.x / r, y: a.y / r, z: a.z / r };
};
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

// Between the planets, the straight way can pass right by the Sun (to Mercury when
// it's beyond the Sun, say). Then the halfway point swings out to one side, far
// enough that the way round it never comes nearer the Sun than this (AU: a bit
// nearer than Mercury ever gets).
const SUN_CLEAR_AU = 0.2;
const SWING = 2.5; // how much further out than that the halfway point goes

function clearOfSun(mid, ca, cb, ms) {
  const e = A.HelioVector(A.Body.Earth, A.MakeTime(new Date(ms)));
  const sun = { x: -e.x, y: -e.y, z: -e.z }; // (from the Earth's centre, as the worlds are)
  const ab = sub(cb, ca);
  const k = Math.max(0, Math.min(1, dot(sub(sun, ca), ab) / dot(ab, ab)));
  const off = sub({ x: ca.x + ab.x * k, y: ca.y + ab.y * k, z: ca.z + ab.z * k }, sun);
  if (len(off) >= SUN_CLEAR_AU * SWING) return mid;
  // Out to the side the straight way passes (or, straight through it, north of it),
  // square to the way.
  let side = len(off) > 1e-6 ? off : { x: ab.y, y: -ab.x, z: 0 };
  side = unit(sub(side, scale(ab, dot(side, ab) / dot(ab, ab))));
  const along = sub(mid, sun);
  const across = dot(along, side);
  const out = SUN_CLEAR_AU * SWING - across;
  return out > 0 ? { x: mid.x + side.x * out, y: mid.y + side.y * out, z: mid.z + side.z * out } : mid;
}
const scale = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });

/** How near the straight way from `p` to `q` comes to `c`. */
function nearestOnWay(c, p, q) {
  const pq = sub(q, p);
  const k = Math.max(0, Math.min(1, dot(sub(c, p), pq) / dot(pq, pq)));
  return len(sub(c, { x: p.x + pq.x * k, y: p.y + pq.y * k, z: p.z + pq.z * k }));
}

// Between two moons of one planet (Phobos and Deimos), the way can pass right through
// the planet, when they're on opposite sides of it. Then the halfway point swings out to
// one side, until neither half of the way comes nearer its middle than this many of its radii.
const PLANET_CLEAR = 1.2;

/** A halfway point between two moons, `ca` and `cb`, clear of the planet they go round (centre `c`, `clear` AU). */
function clearOfPlanet(mid, ca, cb, c, clear) {
  const clearAt = (m) => nearestOnWay(c, ca, m) >= clear && nearestOnWay(c, m, cb) >= clear;
  if (clearAt(mid)) return mid;
  // Out to the side the straight way passes (or, straight through it, north of it), square to the way.
  const ab = sub(cb, ca);
  const k = Math.max(0, Math.min(1, dot(sub(c, ca), ab) / dot(ab, ab)));
  let side = sub({ x: ca.x + ab.x * k, y: ca.y + ab.y * k, z: ca.z + ab.z * k }, c);
  if (len(side) < clear * 1e-3) side = { x: ab.y, y: -ab.x, z: 0 };
  side = unit(sub(side, scale(ab, dot(side, ab) / dot(ab, ab))));
  let out = { x: c.x + side.x * clear, y: c.y + side.y * clear, z: c.z + side.z * clear };
  for (let d = clear; d < 100 * clear && !clearAt(out); d *= 1.05)
    out = { x: c.x + side.x * d, y: c.y + side.y * d, z: c.z + side.z * d };
  return out;
}
/**
 * Slow, fast, slow: an even cubic ease, except that it can start already going,
 * `lead` times as fast as an even pace (up to 3), to carry on from the climb.
 */
function ease(x, lead = 0) {
  const m0 = Math.min(3, Math.max(0, lead));
  const m1 = Math.sqrt(9 - m0 * m0); // (as fast as it can be halfway without overshooting)
  const half = (X, p0, m0, p1, m1) =>
    (2 * X ** 3 - 3 * X ** 2 + 1) * p0 +
    (X ** 3 - 2 * X ** 2 + X) * 0.5 * m0 +
    (-2 * X ** 3 + 3 * X ** 2) * p1 +
    (X ** 3 - X ** 2) * 0.5 * m1;
  return x < 0.5 ? half(x * 2, 0, m0, 0.5, m1) : half(x * 2 - 1, 0.5, m1, 1, 0);
}
const smooth = (x) => x * x * (3 - 2 * x);

// The turn round a world happens within this many times as far from its centre
// as where you leave or land, taking at least this share of that half of the way.
const TURN_WITHIN = 3;
const TURN_SHARE = 0.4;
// A world's globe is big in the view (about 6° across) within this many times its radius.
export const GLOBE_WITHIN = 20;

/**
 * How much bigger than its true size to draw the world you're flying to, `radii`
 * of its radius from its centre, when far-off bodies are drawn `scale` times as
 * big (see eyeScale): all of that where the glide starts (`startRadii`), none
 * where it ends (`endRadii`), so it's its true size as you come down. Eased off
 * evenly in powers of ten of the distance, over three times as many as the scale
 * spans (or the whole way, if that's shorter), so it always grows as you come in:
 * never slower than half as fast as it truly does, or, on the short way between
 * the Earth and the Moon, a fifth. (Eased off any quicker, it would shrink for a
 * while on the way.)
 */
export function enlargedOnArrival(radii, scale, endRadii, startRadii = Infinity) {
  const span = Math.min(scale ** 3, startRadii / endRadii);
  if (scale <= 1 || span <= 1) return 1;
  const x = Math.min(1, Math.max(0, Math.log(radii / endRadii) / Math.log(span)));
  return scale ** (x * x * (3 - 2 * x));
}

// Every glide ends this share of each world's `glideEnd` over it (or over where you stop,
// over a world you hover above: `arrive`), nearer than it used to, so you see more of the
// way in before you turn and land.
export const ARRIVE_NEARER = 1 / 3;
// From a moon to its own planet, the glide ends at most this share of the way out to where
// you set off, nearer the planet than the moon (see glideEndKm).
const MOON_TO_PLANET_END = 0.7;

/**
 * How high over the world `to` a glide there from `from` ends (km, over its `radiusKm`), when
 * you set off `outKm` from its centre: a third of its `glideEnd` over it (or a third of the way
 * down from it to `arrive`, over a world you hover above: see ARRIVE_NEARER). Or, from one of
 * its own moons, if that's no nearer it than the moon, 70% of the way out to you: a guard,
 * as today every planet's end is nearer it than all its moons that you can stand on. (Before
 * ARRIVE_NEARER, Uranus's was further out than Miranda goes round, and Saturn's further than
 * Mimas, Enceladus and Tethys: going there, you headed out through the moon you were
 * leaving, and came back in past it.)
 */
export function glideEndKm(from, to, outKm) {
  const { glideEnd, arrive = 0 } = WORLDS[to].heights;
  // (Over the Sun, the glide ends right where you stay: there's no coming down after it.)
  if (WORLDS[to].star) return arrive;
  const usual = arrive + (glideEnd - arrive) * ARRIVE_NEARER;
  const R = WORLDS[to].radiusKm;
  // (From Phobos, Mars's is nearer it already.)
  if (WORLDS[from].orbits?.toLowerCase() !== to || R + usual < outKm) return usual;
  return MOON_TO_PLANET_END * outKm - R;
}

/** Where the trip ends at the instant `ms` (J2000, AU, from the Earth's centre). */
function endOf({ to, toKm }, ms) {
  return to.pos ?? positionOn(to.world, to.lat, to.lon, ms, toKm);
}

/**
 * Between the planets: GLOBE_WITHIN, or, for a trip that ends further out than
 * that (out at the Webb telescope), just before the end.
 */
function planetChangeRadii(trip, ms) {
  const { to } = trip;
  const end = len(sub(endOf(trip, ms), WORLDS[to.world].centre(ms))) * AU_KM;
  return Math.max(GLOBE_WITHIN, (1.01 * end) / globeRadiusKm(to.world));
}

/**
 * How far from the centre of the world you're going to, in its radii, you change
 * over to it (see at): halfway between the Earth and the Moon, and GLOBE_WITHIN
 * between the planets (or just before the end, if that's further out).
 */
export function changeOverRadii(trip, ms) {
  const { from, to } = trip;
  if (isPlanetWorld(from.world) || isPlanetWorld(to.world)) return planetChangeRadii(trip, ms);
  const cb = WORLDS[to.world].centre(ms);
  return (len(sub(midway(trip, ms).mid, cb)) * AU_KM) / globeRadiusKm(to.world);
}

/**
 * The turning point between the way out and the way in: halfway between the two
 * worlds (swung round the Sun if need be), or, to a point in space, halfway there. If you set off from so high over the
 * world you're leaving that the straight way to the other never comes nearer it
 * than that (from high over the Earth, on the Moon's side of it), or so close to the
 * other that halfway is nearer it than where you end up (from Phobos to Mars), it's on ahead of
 * you instead, on that straight way (evenly between you and where you're going, in
 * powers of ten), so the way out never heads away from it, nor round past it:
 * { mid, ahead }.
 */
function midway(trip, ms) {
  const { from, to, km } = trip;
  const ca = WORLDS[from.world].centre(ms);
  const cb = WORLDS[to.world].centre(ms);
  const a = positionOn(from.world, from.lat, from.lon, ms, km);
  if (to.pos) {
    const b = endOf(trip, ms);
    return { mid: clearOfSun({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }, a, b, ms), ahead: false };
  }
  let mid = clearOfSun({ x: (ca.x + cb.x) / 2, y: (ca.y + cb.y) / 2, z: (ca.z + cb.z) / 2 }, ca, cb, ms);
  const around = WORLDS[from.world].orbits;
  if (around && around === WORLDS[to.world].orbits) {
    const planet = WORLDS[around.toLowerCase()];
    mid = clearOfPlanet(mid, ca, cb, planet.centre(ms), (PLANET_CLEAR * globeRadiusKm(planet.id)) / AU_KM);
  }
  const fromYou = sub(a, cb);
  // (How near the straight way from you to it comes to the world you're leaving.)
  const k = Math.max(0, Math.min(1, -dot(sub(ca, a), fromYou) / dot(fromYou, fromYou)));
  const nearest = len(sub(ca, sub(a, scale(fromYou, k))));
  const rb = len(sub(endOf(trip, ms), cb));
  // (From a moon close to its planet, Phobos to Mars, halfway between their middles is
  // nearer the planet than where the glide ends over it: going there, you'd dive in and
  // bounce back out. Then it's on ahead of you too.)
  if (nearest < len(sub(mid, ca)) && len(sub(mid, cb)) > rb) return { mid, ahead: false };
  const out = scale(fromYou, Math.sqrt(rb / len(fromYou))); // (√ of your distance times rb, from it)
  return { mid: { x: cb.x + out.x, y: cb.y + out.y, z: cb.z + out.z }, ahead: true };
}

/**
 * Half the way: `u` (0…1) out from `near` (high over a world, centre `c`) to
 * `far` (halfway). Evenly in powers of ten of the distance from `c`, turning
 * round `c` only in the part nearer than TURN_WITHIN, and straight on beyond.
 */
function leg(c, near, far, u) {
  const rn = len(sub(near, c));
  const rf = len(sub(far, c));
  const rt = Math.min(rf, rn * TURN_WITHIN);
  const whole = Math.log(rf / rn);
  const share = whole > 1e-9 ? Math.max(TURN_SHARE, Math.log(rt / rn) / whole) : 1;
  const r = u <= share ? rn * (rt / rn) ** (u / share) : rt * (rf / rt) ** ((u - share) / (1 - share));
  const dir = slerp(unit(sub(near, c)), unit(sub(far, c)), smooth(Math.min(1, u / share)));
  return { dir, r };
}

/**
 * Where you are, `t` (0…1) of the way through the glide at the instant `ms`:
 * from `km` over `from` ({ world, lat, lon }) to `toKm` over `to`. Returns the
 * world you're nearer (the one you're over: you change over halfway), the
 * direction from its centre (J2000) and your height above it, and your
 * position (J2000, AU, from the Earth's centre). With `lead` in the trip, it
 * starts already going (see ease).
 */
export function glide(trip, t, ms) {
  return at(trip, ease(Math.min(1, Math.max(0, t)), trip.lead), ms);
}

/**
 * How fast the glide leaves, at an even pace: powers of ten of your height per
 * whole glide. (To start it as fast as the climb up to it ended: `lead`.)
 */
export function leavingRate(trip, ms) {
  const s = 1e-4;
  return Math.log10(at(trip, s, ms).km / at(trip, 0, ms).km) / s;
}

function at(trip, s, ms) {
  const { from, to, km } = trip;
  const a = positionOn(from.world, from.lat, from.lon, ms, km);
  const b = endOf(trip, ms);
  const ca = WORLDS[from.world].centre(ms);
  const cb = WORLDS[to.world].centre(ms);
  const { mid, ahead } = midway(trip, ms);
  const out = s < 0.5;
  // (With the turning point ahead of you, the way out is straight on towards where
  // you're going, the same powers of ten nearer it all the way.)
  const c = out && !ahead ? ca : cb;
  const { dir, r } = !out ? leg(cb, b, mid, 2 - s * 2) : ahead ? leg(cb, mid, a, 1 - s * 2) : leg(ca, a, mid, s * 2);
  const pos = { x: c.x + dir.x * r, y: c.y + dir.y * r, z: c.z + dir.z * r };
  // You change over to the world you're going to halfway, or (between the planets)
  // later, once it's near enough for its globe to be big in the view: till then
  // it's a light in the sky, like any planet, growing into its globe (see arriving
  // in main.js).
  const planets = isPlanetWorld(from.world) || isPlanetWorld(to.world);
  const there = !out && (!planets || r * AU_KM < globeRadiusKm(to.world) * planetChangeRadii(trip, ms));
  const world = there ? to.world : from.world;
  const off = sub(pos, there ? cb : ca);
  const up = unit(off);
  return { world, dir: up, km: len(off) * AU_KM - WORLDS[world].radiusKm - surfaceLift(world, up, ms), pos };
}

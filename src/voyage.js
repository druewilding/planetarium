// Flying from one world to another (the Earth to the Moon, and back), faster
// than light: the clock keeps going as it was, and the trip takes seconds.
//
// You rise off the ground as in Lift off, then glide from high over the place
// you left to high over the place you're going, and come down there as in Land.
// This is the glide in between. It's worked out in powers of ten, like the
// climb: half the way out from the world you left, then half the way in to the
// other, so the first fades behind you as the second grows ahead. Out, it arcs
// round the world you leave and in, round the one you're going to, never
// through either.

import { AU_KM } from "./astro.js";
import { positionOn, WORLDS } from "./worlds.js";

/** How long the glide takes, in seconds. */
export const GLIDE_SECONDS = 4;

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const unit = (a) => {
  const r = len(a);
  return { x: a.x / r, y: a.y / r, z: a.z / r };
};
function slerp(a, b, k) {
  const angle = Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)));
  if (angle < 1e-9) return b;
  const s = Math.sin(angle);
  const p = Math.sin((1 - k) * angle) / s;
  const q = Math.sin(k * angle) / s;
  return { x: a.x * p + b.x * q, y: a.y * p + b.y * q, z: a.z * p + b.z * q };
}
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

/**
 * Where you are, `t` (0…1) of the way through the glide at the instant `ms`:
 * from `km` over `from` ({ world, lat, lon }) to `toKm` over `to`. Returns the
 * world you're nearer (the one you're over: you change over halfway), the
 * direction from its centre (J2000) and your height above it, and your
 * position (J2000, AU, from the Earth's centre).
 */
export function glide({ from, to, km, toKm }, t, ms) {
  const a = positionOn(from.world, from.lat, from.lon, ms, km);
  const b = positionOn(to.world, to.lat, to.lon, ms, toKm);
  const ca = WORLDS[from.world].centre(ms);
  const cb = WORLDS[to.world].centre(ms);
  const mid = { x: (ca.x + cb.x) / 2, y: (ca.y + cb.y) / 2, z: (ca.z + cb.z) / 2 };
  const s = ease(Math.min(1, Math.max(0, t)));
  // Out, then in: each half evenly in powers of ten of the distance from the world's centre.
  const leg =
    s < 0.5
      ? { c: ca, start: a, end: mid, k: s * 2, world: from.world }
      : { c: cb, start: mid, end: b, k: s * 2 - 1, world: to.world };
  const r0 = len(sub(leg.start, leg.c));
  const r1 = len(sub(leg.end, leg.c));
  const r = r0 * (r1 / r0) ** leg.k;
  const dir = slerp(unit(sub(leg.start, leg.c)), unit(sub(leg.end, leg.c)), leg.k);
  const pos = { x: leg.c.x + dir.x * r, y: leg.c.y + dir.y * r, z: leg.c.z + dir.z * r };
  return { world: leg.world, dir, km: r * AU_KM - WORLDS[leg.world].radiusKm, pos };
}

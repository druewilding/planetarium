// Riding along with a spacecraft (Go there on its card).
//
// Going round the Earth (the ISS, Tiangong, Hubble), you turn with the orbit, as
// the crew do: the Earth stays below you, and the way you're flying stays ahead.
// The view's frame is built from where the craft is and which way it's going:
// up is straight away from the Earth, ahead is along its path, level with the
// Earth below. So the Earth turns past beneath you and the stars stream by
// overhead, once round every hour and a half.
//
// Out at L2 (Webb) there's no orbit round the Earth to follow: you float there,
// still against the stars, with the Earth below you and north (the sky's) up
// ahead. Its frame only turns as the Earth goes round the Sun, once a year.
//
// Both are worked out afresh from the moment alone, so a link to a ride opens
// on the same view.

import { Matrix4 } from "three";

import { EARTH_RADIUS_KM } from "./constants.js";

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = (a) => Math.hypot(a.x, a.y, a.z);
const unit = (a) => {
  const r = len(a);
  return { x: a.x / r, y: a.y / r, z: a.z / r };
};
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const along = (a, n) => {
  const d = dot(a, n);
  return { x: a.x - n.x * d, y: a.y - n.y * d, z: a.z - n.z * d };
};

/**
 * The view's frame riding a spacecraft at `at` ({ pos, vel }, J2000, from the
 * Earth's centre: see craftAt): J2000 → view, as the ground's horizon frame is
 * (x right, y up, −z ahead). `far`: out at L2, held against the stars instead,
 * with the sky's north ahead.
 */
export function rideFrame(at, far, out = new Matrix4()) {
  const up = unit(at.pos);
  let ahead = along(far ? { x: 0, y: 0, z: 1 } : at.vel, up);
  // (Straight over a pole, or not moving: any way will do.)
  if (len(ahead) < 1e-9) ahead = along({ x: 1, y: 0, z: 0 }, up);
  ahead = unit(ahead);
  const right = cross(ahead, up);
  return out.set(right.x, right.y, right.z, 0, up.x, up.y, up.z, 0, -ahead.x, -ahead.y, -ahead.z, 0, 0, 0, 0, 1);
}

/**
 * Where to look on arriving, `km` above the Earth: round the Earth, ahead, with
 * its edge across the middle of the view (it dips below level the higher you
 * are); out at L2, straight down at the Earth.
 */
export function arrivalView(km, far) {
  if (far) return { alt: -90, az: 0, roll: 0, fov: 60 };
  const dip = (Math.acos(EARTH_RADIUS_KM / (EARTH_RADIUS_KM + km)) * 180) / Math.PI;
  return { alt: -dip, az: 0, roll: 0, fov: 90 };
}

/**
 * On the way to a spacecraft, `k` (0…1) of the way from `from` to `to` (both
 * from the Earth's centre, any units): round the Earth, never through it, with
 * the distance from its centre changing evenly in powers of ten (so the long
 * flight out to Webb doesn't rush past the Earth).
 */
export function approachPoint(from, to, k) {
  const r0 = len(from);
  const r1 = len(to);
  const a = unit(from);
  const b = unit(to);
  const r = r0 * (r1 / r0) ** k;
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  if (angle < 1e-9) return { x: b.x * r, y: b.y * r, z: b.z * r };
  // (Exactly opposite, there's no one shortest way round: go over the side.)
  if (Math.PI - angle < 1e-6) {
    const side = unit(along(Math.abs(a.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 }, a));
    const t = k * Math.PI;
    const d = {
      x: a.x * Math.cos(t) + side.x * Math.sin(t),
      y: a.y * Math.cos(t) + side.y * Math.sin(t),
      z: a.z * Math.cos(t) + side.z * Math.sin(t),
    };
    return { x: d.x * r, y: d.y * r, z: d.z * r };
  }
  const s = Math.sin(angle);
  const p = Math.sin((1 - k) * angle) / s;
  const q = Math.sin(k * angle) / s;
  return { x: (a.x * p + b.x * q) * r, y: (a.y * p + b.y * q) * r, z: (a.z * p + b.z * q) * r };
}

/**
 * How much of the longest flight across (0.35…1) the hop from `from` to `to`
 * (from the Earth's centre, any units) takes: all of it halfway round the Earth,
 * or out from near it to L2; a third of it for a short hop along an orbit, or to
 * catch up with one you've almost reached. But as long as it takes to turn the
 * view `turn` (radians) to the ride's, at the pace of a half turn in the whole.
 */
export function approachShare(from, to, turn = 0) {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(unit(from), unit(to)))));
  const out = Math.abs(Math.log10(len(to) / len(from)));
  return Math.max(0.35, Math.min(1, Math.max(angle / Math.PI, out / 2, turn / Math.PI)));
}

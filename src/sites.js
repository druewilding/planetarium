// Places on worlds other than the Earth (the Moon, Mercury): naming where you
// are after the landing site, crater or plain you're at, near or in, and when
// things rise and set there, where a day lasts a month or more.

import { A, D2R, seenFrom } from "./astro.js";
import { positionOn, surfaceDirection } from "./worlds.js";

/** Great-circle distance between two places on a world `radiusKm` in size, in km. */
export function distanceOn(radiusKm, a, b) {
  const h =
    Math.sin(((b.lat - a.lat) * D2R) / 2) ** 2 +
    Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(((b.lon - a.lon) * D2R) / 2) ** 2;
  return 2 * radiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatLatLon(lat, lon) {
  const f = (v, p, n) => `${Math.abs(v).toFixed(2)}°${v >= 0 ? p : n}`;
  return `${f(lat, "N", "S")} ${f(lon, "E", "W")}`;
}

/**
 * The place a spot is at, on, near or in, from a world's `sites`: { site, near }.
 * At a landing or point (within a few km), on a crater, near either, or a cliff
 * (`near` true), or else in a sea, plain or basin (taken as round: they roughly
 * are), the smallest that holds it. Null if none.
 */
export function siteAt(sites, radiusKm, lat, lon) {
  const here = { lat, lon };
  const d = (s) => distanceOn(radiusKm, here, s);
  // (A landing or point you're right at comes first, even inside a crater: the Moon's south pole is in Shackleton's rim.)
  const pin = sites.find((s) => (s.kind === "landing" || s.kind === "point") && d(s) <= 5);
  if (pin) return { site: pin, near: false };
  let best = null;
  for (const s of sites) {
    const km = d(s);
    if (s.kind === "crater" && km <= s.km / 2) return { site: s, near: false };
    const near =
      s.kind === "landing" || s.kind === "crater"
        ? Math.max(40, (s.km ?? 0) * 1.2)
        : s.kind === "scarp"
          ? s.km / 2 // (a long cliff: along it, roughly)
          : 0;
    if (km <= near && (!best || km < best.km)) best = { km, site: s };
  }
  if (best) return { site: best.site, near: true };
  const wide = sites.filter((s) => (s.kind === "sea" || s.kind === "basin" || s.kind === "plain") && d(s) < s.km / 2);
  wide.sort((a, b) => a.km - b.km);
  return wide.length ? { site: wide[0], near: false } : null;
}

/**
 * A name for a place on a world: a landing or crater it's at, or near, or the
 * sea, plain or basin it's in, or else its latitude and longitude.
 */
export function placeNameFrom(sites, radiusKm, lat, lon) {
  const at = siteAt(sites, radiusKm, lat, lon);
  if (!at) return formatLatLon(lat, lon);
  if (at.near) return `Near ${at.site.name}`;
  return at.site.kind === "basin" ? `In the ${at.site.name}` : at.site.name;
}

/** How high (degrees) something at a J2000 direction from your place is, for a place on `world`. */
function altitudeOf(world, dir, lat, lon, ms) {
  const up = surfaceDirection(world, lat, lon, ms);
  const r = Math.hypot(dir.x, dir.y, dir.z);
  return Math.asin(Math.max(-1, Math.min(1, (dir.x * up.x + dir.y * up.y + dir.z * up.z) / r))) / D2R;
}

/**
 * When something rises, is highest and sets, seen from a place on `world`, in
 * the `days` from `start`, looking every `stepHours`: { rise, set, highest: {
 * ms, alt }, always: "up" | "down" | null }. `highest` is the next time it's
 * highest above the horizon (or, if it never is, or only climbs or only sinks
 * in the window, its highest in it). `towards(ms, pos)` is its J2000 direction from your position `pos` (from
 * the Earth's centre, AU; any length). On a world that turns once a month, or
 * slower, these are days apart. Each is the next one after `start` (null if
 * none in the window).
 */
export function riseSetOn(world, place, towards, start, { days = 30, stepHours = 3 } = {}) {
  const { lat, lon } = place;
  const altAt = (ms) => altitudeOf(world, towards(ms, positionOn(world, lat, lon, ms)), lat, lon, ms);
  const step = stepHours * 3600000;
  const end = start + days * 86400000;
  let rise = null;
  let set = null;
  let highest = { ms: start, alt: -Infinity };
  let next = null; // the first time it's highest, after `start` (going up, then down)
  let up = 0;
  let down = 0;
  let prevMs = start;
  let prev = altAt(start);
  // (Climbing already at `start`, it may be highest before the first step.)
  let rising = altAt(start + 60000) > prev;
  const crossing = (a, b) => {
    // Halve the gap until it's under a minute.
    let [ta, tb] = [a, b];
    const fa = altAt(ta);
    while (tb - ta > 60000) {
      const mid = (ta + tb) / 2;
      if (Math.sign(altAt(mid)) === Math.sign(fa)) ta = mid;
      else tb = mid;
    }
    return (ta + tb) / 2;
  };
  for (let ms = start; ms <= end; ms += step) {
    const alt = ms === start ? prev : altAt(ms);
    if (alt > 0) up++;
    else down++;
    if (alt > highest.alt) highest = { ms, alt };
    if (ms > start) {
      // (Only one above the horizon: on Mercury, the Sun loops back for a while, below it too.)
      if (rising && alt < prev && !next && prev > 0) next = { ms: prevMs, alt: prev };
      rising = alt > prev;
      if (prev <= 0 && alt > 0 && rise == null) rise = crossing(prevMs, ms);
      if (prev > 0 && alt <= 0 && set == null) set = crossing(prevMs, ms);
    }
    prev = alt;
    prevMs = ms;
  }
  // The highest, to within a few minutes: walk in from either side of the best sample.
  if (next) highest = next;
  let [a, b] = [Math.max(start, highest.ms - step), Math.min(end, highest.ms + step)];
  while (b - a > 120000) {
    const m1 = a + (b - a) / 3;
    const m2 = b - (b - a) / 3;
    if (altAt(m1) < altAt(m2)) a = m1;
    else b = m2;
  }
  const peak = (a + b) / 2;
  highest = { ms: peak, alt: altAt(peak) };
  const always = !rise && !set ? (up > down ? "up" : "down") : null;
  return { rise, set, highest, always };
}

/**
 * A J2000 direction to a body in the solar system from `pos` (from the Earth's
 * centre, AU), as its light arrives there: for riseSetOn, out among the planets,
 * where the light's time on the way is minutes.
 */
export const towardsFrom = (body) => (ms, pos) => {
  const t = A.MakeTime(new Date(ms));
  const e = A.HelioVector(A.Body.Earth, t);
  return seenFrom(body, t, { x: e.x + pos.x, y: e.y + pos.y, z: e.z + pos.z });
};

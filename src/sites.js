// Places on worlds other than the Earth (the Moon, Mercury, Venus, Mars, Phobos, Deimos, Jupiter, Saturn, Uranus and their big moons, Neptune and Triton, Pluto and Charon): naming where you
// are after the landing site, crater or plain you're at, near or in, and when
// things rise and set there, where a day lasts a month or more.

import { A, AU_KM, D2R, seenFrom } from "./astro.js";
import { positionOn, surfaceDirection, WORLDS } from "./worlds.js";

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
 * At a landing, point or geyser (within a few km), on a crater (or a mountain or volcano),
 * near any of those, or a cliff or channel (`near` true), or else in a sea, plain,
 * basin or highland (taken as round: they roughly are), the smallest that holds
 * it. A jet stream (`jet`) is a band all the way round, `km` wide, at its latitude;
 * a polar cap (`cap`) is round, `km` across, and only near it a little past its edge.
 * A site with an `area` ({ lat, lon, km }) is named over that, not round its dot: Triton's
 * polar cap, whose dot is where the IAU puts its middle, but which reaches the pole.
 * Null if none.
 */
export function siteAt(sites, radiusKm, lat, lon) {
  const here = { lat, lon };
  // (A jet stream runs all the way round: how far from it is how far north or south.)
  const d = (s) =>
    s.kind === "jet" ? Math.abs(lat - s.lat) * D2R * radiusKm : distanceOn(radiusKm, here, s.area ?? s);
  const across = (s) => s.area?.km ?? s.km;
  // (How close is "at" or "near" a place: a few km, and 40 km, or on a world as small as
  // Phobos, about a kilometre, and a few km: there, near a crater is only a few km past its rim.)
  const atKm = Math.min(5, radiusKm / 10);
  const nearKm = Math.min(40, radiusKm / 4);
  // (A landing or point you're right at comes first, even inside a crater: the Moon's south pole is in Shackleton's rim.)
  const pin = sites.find((s) => ["landing", "point", "plume"].includes(s.kind) && d(s) <= atKm);
  if (pin) return { site: pin, near: false };
  const isPeak = (s) => ["crater", "ring", "mountain", "volcano", "patera", "mesa", "storm"].includes(s.kind);
  // (Inside more than one, the smallest: a crater high on a mountain's slopes, say. A chain of
  // craters, or one of Enceladus's tiger stripes, is long and narrow: in it only close to its
  // middle, and near it along its length. Inside two of those, the nearer.)
  const narrow = (s) => s.kind === "catena" || s.kind === "stripe";
  const inReach = (s) => (narrow(s) ? Math.min(s.km / 2, nearKm) : s.km / 2);
  const inside = sites
    .filter((s) => (isPeak(s) || narrow(s) || s.kind === "jet" || s.kind === "cap") && d(s) <= inReach(s))
    .sort((a, b) => (narrow(a) && narrow(b) ? d(a) - d(b) : a.km - b.km));
  if (inside.length) return { site: inside[0], near: false };
  let best = null;
  for (const s of sites) {
    const km = d(s);
    const peak = isPeak(s);
    const near =
      s.kind === "cap"
        ? s.km / 2 + Math.max(nearKm, s.km / 20) // (a little past its edge: its band's beyond that)
        : s.kind === "landing" || s.kind === "plume" || peak
          ? Math.min(Math.max(nearKm, (s.km ?? 0) * 1.2), nearKm < 40 ? (s.km ?? 0) / 2 + nearKm : Infinity)
          : ["scarp", "channel", "chasma", "ridge", "catena", "stripe"].includes(s.kind)
            ? s.km / 2 // (a long cliff: along it, roughly)
            : 0;
    if (near > 0 && km <= near && (!best || km < best.km)) best = { km, site: s };
  }
  if (best) return { site: best.site, near: true };
  const wide = sites.filter(
    (s) =>
      ["sea", "lake", "basin", "plain", "highland", "corona", "region", "chaos", "macula", "sulcus", "facula"].includes(
        s.kind
      ) && d(s) < across(s) / 2
  );
  wide.sort((a, b) => across(a) - across(b));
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

/**
 * Where a J2000 direction (any length) is from a place on `world`: its hour angle
 * (degrees west of the line from north to south overhead, round the world's
 * axis: it grows as the sky turns), and its azimuth (degrees from north, through
 * east) and altitude.
 */
function localOf(world, dir, lat, lon, ms) {
  const u = surfaceDirection(world, lat, lon, ms);
  const p = WORLDS[world].axes(ms).z;
  const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const e = cross(p, u); // east (along the ground, and across the meridian)
  const n = cross(u, e); // north along the ground
  const m = cross(e, p); // out from the axis, through the meridian above you
  const r = Math.hypot(dir.x, dir.y, dir.z);
  return {
    hourAngle: Math.atan2(-dot(dir, e), dot(dir, m)) / D2R,
    az: (Math.atan2(dot(dir, e), dot(dir, n)) / D2R + 360) % 360,
    alt: Math.asin(Math.max(-1, Math.min(1, dot(dir, u) / r))) / D2R,
  };
}

/** How far east (+) or west (−) of the line from north to south overhead a J2000 direction is (any length). */
function eastOf(world, dir, lat, lon, ms) {
  const up = surfaceDirection(world, lat, lon, ms);
  const pole = WORLDS[world].axes(ms).z;
  const east = {
    x: pole.y * up.z - pole.z * up.y,
    y: pole.z * up.x - pole.x * up.z,
    z: pole.x * up.y - pole.y * up.x,
  };
  return dir.x * east.x + dir.y * east.y + dir.z * east.z;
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
 * ms, alt, from?, to? }, always: "up" | "down" | null }. `towards(ms, pos)` is
 * its J2000 direction from your position `pos` (from the Earth's centre, AU; any
 * length). On a world that turns once a month, or slower, these are days apart.
 * Each is the next one after `start` (null if none in the window).
 *
 * `highest` is its next noon while it's up, when it crosses the line from north to
 * south overhead (the meridian): in the stretch it's up for now, if that's still to
 * come, or else the next one. Something that never sets: its next highest.
 *
 * On Mercury, near the Sun, the Sun stops in the sky and goes back for a while.
 * If it does that while it's up, from now to that noon, `still` says when: { from, to,
 * ms, alt, az, part }, from when it first gets to the patch of sky it loops over to
 * when it leaves it, with `ms` in the middle, where that is, and whether it's in
 * the "morning", round "noon" or in the "afternoon". Where the loop
 * comes at noon (near 0° and 180° longitude), it crosses the meridian three times,
 * and `highest` is the middle of them.
 *
 * With `radiusKm` (the Sun, the Earth, the Moon), it rises when its top edge
 * appears and sets when its top edge goes, as sunrise and sunset do on the
 * Earth: from Mercury the Sun is well over a degree and a half across, and can
 * take days to come up. (`towards` must then give the real distance, in AU.)
 * `highest` is still its middle.
 *
 * `backDays` looks back that far too, so a stop or a noon going on now counts:
 * `still.from` (and `highest.ms`, at a noon stop) can be before `start`.
 */
export function riseSetOn(world, place, towards, start, { days = 30, stepHours = 3, radiusKm = 0, backDays = 0 } = {}) {
  const { lat, lon } = place;
  const centreAt = (ms) => altitudeOf(world, towards(ms, positionOn(world, lat, lon, ms)), lat, lon, ms);
  /** How high its top edge is (its middle, for a point). */
  const altAt = !radiusKm
    ? centreAt
    : (ms) => {
        const v = towards(ms, positionOn(world, lat, lon, ms));
        const r = Math.asin(Math.min(1, radiusKm / (Math.hypot(v.x, v.y, v.z) * AU_KM))) / D2R;
        return altitudeOf(world, v, lat, lon, ms) + r;
      };
  const step = stepHours * 3600000;
  const end = start + days * 86400000;
  let rise = null;
  let set = null;
  let up = 0;
  let down = 0;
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
  // (A first look just after `start`: climbing already, it may be highest before the first step.)
  const samples = [{ ms: start, alt: altAt(start) }];
  for (let ms = start + step; ms <= end; ms += step) samples.push({ ms, alt: altAt(ms) });
  const rising0 = altAt(start + 60000) > samples[0].alt;
  samples.forEach(({ ms, alt }, i) => {
    if (alt > 0) up++;
    else down++;
    const prev = samples[i - 1];
    if (!prev) return;
    if (prev.alt <= 0 && alt > 0 && rise == null) rise = crossing(prev.ms, ms);
    if (prev.alt > 0 && alt <= 0 && set == null) set = crossing(prev.ms, ms);
  });
  const always = !rise && !set ? (up > down ? "up" : "down") : null;

  /** Is sample i a peak (higher than either side; at `start`, if it's still climbing, but not for long)? */
  const peakAt = (i) => {
    const here = samples[i].alt;
    const before = i > 0 ? samples[i - 1].alt > here : !rising0;
    const after = i < samples.length - 1 && samples[i + 1].alt > here;
    return !before && !after && i < samples.length - 1;
  };
  /** The top near sample i, to within a few minutes: walk in from either side. */
  const refine = (i) => {
    let [a, b] = [Math.max(start, samples[i].ms - step), Math.min(end, samples[i].ms + step)];
    while (b - a > 120000) {
      const m1 = a + (b - a) / 3;
      const m2 = b - (b - a) / 3;
      if (altAt(m1) < altAt(m2)) a = m1;
      else b = m2;
    }
    const ms = (a + b) / 2;
    return { ms, alt: centreAt(ms) };
  };

  // Something that never sets (or rises), in the window: its next top, or else the
  // highest it gets.
  const fallback = () => {
    const first = samples.findIndex((x, i) => x.alt > 0 && peakAt(i));
    return refine(first >= 0 ? first : samples.reduce((best, x, i) => (x.alt > samples[best].alt ? i : best), 0));
  };
  if (always) return { rise, set, highest: fallback(), always };
  // (Looking back `backDays` too, for a noon or a stop that's going on now: on Mercury, the
  // Sun can be standing still overhead for a couple of weeks.)
  const earlier = [];
  for (let ms = start - Math.floor((backDays * 86400000) / step) * step; ms < start; ms += step) {
    earlier.push({ ms, alt: altAt(ms) });
  }
  const all = [...earlier, ...samples];
  // Each stretch it's up for, in turn, as [a, b] (indices in `all`), from the one it's in now.
  const stretches = [];
  for (let i = 0; i < all.length; i++) {
    if (all[i].alt <= 0 || (i > 0 && all[i - 1].alt > 0)) continue;
    let j = i;
    while (j < all.length - 1 && all[j + 1].alt > 0) j++;
    if (all[j].ms >= start) stretches.push([i, j]);
  }
  const local = (ms) => localOf(world, towards(ms, positionOn(world, lat, lon, ms)), lat, lon, ms);
  const eastAt = (ms) => eastOf(world, towards(ms, positionOn(world, lat, lon, ms)), lat, lon, ms);
  /** Each time in a stretch that it crosses the line from north to south overhead (the meridian) on the high side: noon. */
  const noonsIn = ([a, b]) => {
    const noons = [];
    for (let i = a; i < b; i++) {
      let [ta, tb] = [all[i].ms, all[i + 1].ms];
      const ea = eastAt(ta);
      if (Math.sign(ea) === Math.sign(eastAt(tb))) continue;
      while (tb - ta > 60000) {
        const mid = (ta + tb) / 2;
        if (Math.sign(eastAt(mid)) === Math.sign(ea)) ta = mid;
        else tb = mid;
      }
      const ms = (ta + tb) / 2;
      if (Math.abs(local(ms).hourAngle) < 90) noons.push(ms);
    }
    return noons;
  };
  // Highest is the next noon while it's up: in the stretch it's in, if that's still to
  // come, or else the next one's. Usually once; on Mercury, where the Sun stops and goes
  // back for a while overhead, it crosses three times, and it's the middle of them (even
  // if that's gone by, while it's still standing there). A stop that's over doesn't count.
  let highest = null;
  let still = null;
  for (const s of stretches) {
    const stop = stillIn(all.slice(s[0], s[1] + 1), (ms) => local(ms).hourAngle, local);
    if (stop && stop.to > start) still ??= stop;
    const noons = noonsIn(s);
    if (!noons.length || noons[noons.length - 1] < start) continue;
    const ms = noons.length < 2 ? noons[0] : (noons[0] + noons[noons.length - 1]) / 2;
    highest = { ms, alt: Math.max(...[ms, ...noons].map(centreAt)) };
    break;
  }
  return { rise, set, highest: highest ?? fallback(), always, still };
}

/**
 * The stretch, in `samples` (all of them while it's up, a step apart), when it
 * stops and goes back for a while: its hour angle, which grows as the sky turns,
 * shrinks. From when it first reaches the hour angle it'll go back to, to when
 * it passes the one it turned back at; null if it doesn't, or the loop isn't all
 * while it's up.
 */
function stillIn(samples, hourAngle, local) {
  if (samples.length < 3) return null;
  // (Unwrapped, so it only ever grows by a little or shrinks by a little.)
  const ha = [];
  for (const { ms } of samples) {
    let h = hourAngle(ms);
    if (ha.length) h += 360 * Math.round((ha[ha.length - 1] - h) / 360);
    ha.push(h);
  }
  const unwrap = (h, near) => h + 360 * Math.round((near - h) / 360);
  const haAt = (ms, near) => unwrap(hourAngle(ms), near);
  const back = ha.findIndex((h, i) => i > 0 && i < ha.length - 1 && h > ha[i - 1] && h >= ha[i + 1]);
  if (back < 0) return null;
  const on = ha.findIndex((h, i) => i > back && i < ha.length - 1 && h <= ha[i - 1] && h < ha[i + 1]);
  if (on < 0) return null;
  /** Where it turns, to within a few minutes (`sign` 1 for the furthest it gets, −1 for where it turns back from). */
  const turn = (i, sign) => {
    let [a, b] = [samples[i - 1].ms, samples[i + 1].ms];
    while (b - a > 120000) {
      const m1 = a + (b - a) / 3;
      const m2 = b - (b - a) / 3;
      if (sign * haAt(m1, ha[i]) < sign * haAt(m2, ha[i])) a = m1;
      else b = m2;
    }
    const ms = (a + b) / 2;
    return { ms, h: haAt(ms, ha[i]) };
  };
  const furthest = turn(back, 1);
  const turnsBack = turn(on, -1);
  /** When, between samples i and j, it's at hour angle `h` (going forward). */
  const when = (i, j, h) => {
    if (i < 0 || j >= samples.length) return null;
    let [a, b] = [samples[i].ms, samples[j].ms];
    if (!(haAt(a, h) <= h && haAt(b, h) >= h)) return null;
    while (b - a > 60000) {
      const mid = (a + b) / 2;
      if (haAt(mid, h) < h) a = mid;
      else b = mid;
    }
    return (a + b) / 2;
  };
  // Reaching, before it goes back, the hour angle it'll go back to; and passing, after,
  // the one it went back from.
  let i = back;
  while (i > 0 && ha[i - 1] > turnsBack.h) i--;
  const from = when(i - 1, i, turnsBack.h);
  let j = on;
  while (j < ha.length - 1 && ha[j + 1] < furthest.h) j++;
  const to = when(j, j + 1, furthest.h);
  if (from == null || to == null) return null;
  const ms = (from + to) / 2;
  const { alt, az } = local(ms);
  // Whether it's round noon (the line from north to south overhead is in the patch it loops
  // over), or in the afternoon (west of it) or the morning.
  const around = (h) => ((((h + 180) % 360) + 360) % 360) - 180;
  const [lo, hi] = [around(turnsBack.h), around(furthest.h)];
  const part = lo <= 0 && hi >= 0 && hi - lo < 180 ? "noon" : around(local(ms).hourAngle) > 0 ? "afternoon" : "morning";
  return { from, to, ms, alt, az, part };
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

/**
 * Where something is in the sky from a place on `world` at each of `times`, as
 * { ms, alt, az } (degrees): for drawing its path, such as the Sun's over a whole
 * day there. `towards` as for riseSetOn.
 */
export function pathOn(world, place, towards, times) {
  const { lat, lon } = place;
  return times.map((ms) => {
    const { alt, az } = localOf(world, towards(ms, positionOn(world, lat, lon, ms)), lat, lon, ms);
    return { ms, alt, az };
  });
}

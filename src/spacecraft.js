// Spacecraft: the International Space Station, China's Tiangong and the Hubble
// Space Telescope going round the Earth, and the James Webb Space Telescope far
// out beyond the Moon. Where each of the first three is comes from its latest
// orbit, as published every day by CelesTrak from the US Space Force's tracking
// (as "two-line elements"), worked forward with SGP4, the method those orbits
// are made for (via satellite.js). The Webb telescope goes round the Sun–Earth
// L2 point, where SGP4 doesn't work: its path comes from JPL's Horizons instead,
// as flown and as planned (data/jwst.json, from tools/fetch-jwst.mjs).
//
// SGP4 gives positions in its own frame (TEME, turned with the Earth's mean
// sidereal time). They're turned to the Earth's own axes, then on into
// space.js's J2000 frame, so the spacecraft can be seen, measured and ridden on
// like everything else.
//
// They're low (the ISS is about 420 km up), so where you stand on the Earth
// matters a lot: your place is put on the Earth's true, slightly flattened shape
// (its geodetic latitude), or the ISS would be a few degrees out from the ground.

import * as SGP4 from "satellite.js";

import { A, AU_KM, Body, D2R, R2D, sunVisibleFraction } from "./astro.js";
import { EARTH_RADIUS_KM, SUN_RADIUS_KM } from "./constants.js";
import { earthAxes } from "./space.js";

/**
 * The spacecraft. `stdMag` is how bright each one looks from 1000 km away, half
 * lit (the convention Heavens-Above uses); the ISS's is well measured, the other
 * two are estimates from how bright they're seen to get. `color` is the tint of
 * its point. `short` is the name on the sky, and `aka` the other names the search finds it by.
 */
export const SPACECRAFT = [
  {
    id: "iss",
    norad: 25544,
    name: "International Space Station",
    short: "ISS",
    aka: ["ISS"],
    kind: "Space station",
    stdMag: -1.3,
    color: [1, 0.96, 0.88],
    launched: Date.UTC(1998, 10, 20),
    sizeM: 109,
    crew: "Usually seven",
    note: "The biggest thing people have ever built in space, about the size of a football pitch, mostly solar panels. People have lived on board since November 2000, and it goes round the Earth every hour and a half, so the crew sees sixteen sunrises a day.",
  },
  {
    id: "tiangong",
    norad: 48274,
    name: "Tiangong",
    short: "Tiangong",
    aka: ["Chinese Space Station", "CSS"],
    kind: "Space station",
    stdMag: 0.7,
    color: [1, 0.95, 0.9],
    launched: Date.UTC(2021, 3, 29),
    sizeM: 55,
    crew: "Three, six at handovers",
    note: "China’s space station, its name means “heavenly palace”. Its first part, Tianhe, went up in April 2021 and the last of its three modules joined in 2022. It’s about a quarter of the size of the International Space Station, and a little lower.",
  },
  {
    id: "hubble",
    norad: 20580,
    name: "Hubble Space Telescope",
    short: "Hubble",
    aka: ["HST"],
    kind: "Space telescope",
    stdMag: 3,
    color: [0.95, 0.96, 1],
    launched: Date.UTC(1990, 3, 24),
    sizeM: 13.2,
    crew: "None",
    note: "A telescope the size of a bus, above the air that blurs and dims the view from the ground. It was carried up by the Space Shuttle Discovery in April 1990, and astronauts visited it five times to mend and improve it, the last in 2009.",
  },
  {
    id: "jwst",
    name: "James Webb Space Telescope",
    short: "Webb",
    aka: ["JWST", "Webb", "James Webb"],
    kind: "Space telescope",
    // Far out, at the Sun–Earth L2 point: its path is a table from Horizons, not an orbit from CelesTrak.
    far: true,
    // (About magnitude 16 from the Earth, as telescopes have caught it.)
    stdMag: 1.8,
    color: [1, 0.86, 0.6],
    launched: Date.UTC(2021, 11, 25, 12, 20),
    sizeM: 21,
    crew: "None",
    note: "The biggest telescope in space, with a gold-coated mirror 6.5 m across. It sees infrared light, the warmth of things too far away, too old or too hidden in dust to see otherwise, so it has to be kept very cold. It waits a million and a half kilometres away on the side of the Earth away from the Sun, where its sunshield, the size of a tennis court, keeps the Sun, the Earth and the Moon behind it all at once.",
  },
];

/** How long either side of an orbit's date it can be trusted: the air drags low orbits down unevenly. */
export const KNOWN_FOR_DAYS = 10;
const DAY_MS = 86400000;
// The lowest air, thick with cloud and dust, stops the sunlight too: the shadow's a little wider than the Earth.
const SHADOW_RADIUS_KM = EARTH_RADIUS_KM + 12;

/** Two-line elements, as CelesTrak sends them (a name line, then lines 1 and 2): [{ norad, name, line1, line2 }]. */
export function parseTle(text) {
  const lines = String(text)
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(Boolean);
  const out = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!lines[i].startsWith("1 ") || !lines[i + 1].startsWith("2 ")) continue;
    const name = i > 0 && !/^[12] /.test(lines[i - 1]) ? lines[i - 1].trim() : "";
    out.push({ norad: Number(lines[i].slice(2, 7)), name, line1: lines[i], line2: lines[i + 1] });
    i++;
  }
  return out;
}

/** An orbit ready to work from (null if the elements don't make sense). */
export function orbitFrom(tle) {
  try {
    const satrec = SGP4.twoline2satrec(tle.line1, tle.line2);
    if (satrec.error) return null;
    return { norad: tle.norad, satrec, epochMs: (satrec.jdsatepoch - 2440587.5) * DAY_MS, tle };
  } catch {
    return null;
  }
}

/** Whether an orbit can be trusted at an instant (see KNOWN_FOR_DAYS), or a path from Horizons runs then. */
export const knownAt = (orbit, ms) =>
  !!orbit &&
  (orbit.path ? ms >= orbit.from && ms <= orbit.to : Math.abs(ms - orbit.epochMs) <= KNOWN_FOR_DAYS * DAY_MS);

/**
 * A path from Horizons (data/jwst.json: stretches of positions in km, from the
 * Earth's centre, `step` ms apart) as an orbit: { path, from, to, fetched }.
 */
export function pathOrbit(data) {
  const segments = data.segments.map((g) => ({ ...g, n: g.km.length / 3 }));
  const last = segments.at(-1);
  return { path: segments, from: segments[0].start, to: last.start + (last.n - 1) * last.step, fetched: data.fetched };
}

/** Where along a path: position (km) and velocity (km/s), through the four nearest points (a cubic). */
function alongPath(path, ms) {
  const g = path.find((s) => ms <= s.start + (s.n - 1) * s.step) ?? path.at(-1);
  const x = (ms - g.start) / g.step;
  const i = Math.min(Math.max(Math.floor(x) - 1, 0), g.n - 4);
  const u = x - i; // (0…3, mostly 1…2)
  // Lagrange weights for points at 0, 1, 2, 3, and their slopes.
  const w = [
    (-(u - 1) * (u - 2) * (u - 3)) / 6,
    (u * (u - 2) * (u - 3)) / 2,
    -(u * (u - 1) * (u - 3)) / 2,
    (u * (u - 1) * (u - 2)) / 6,
  ];
  const dw = [
    -((u - 2) * (u - 3) + (u - 1) * (u - 3) + (u - 1) * (u - 2)) / 6,
    ((u - 2) * (u - 3) + u * (u - 3) + u * (u - 2)) / 2,
    -((u - 1) * (u - 3) + u * (u - 3) + u * (u - 1)) / 2,
    ((u - 1) * (u - 2) + u * (u - 2) + u * (u - 1)) / 6,
  ];
  const p = [0, 0, 0];
  const v = [0, 0, 0];
  for (let k = 0; k < 4; k++)
    for (let c = 0; c < 3; c++) {
      p[c] += w[k] * g.km[(i + k) * 3 + c];
      v[c] += (dw[k] * g.km[(i + k) * 3 + c]) / (g.step / 1000);
    }
  return { p, v };
}

/** From the Earth's own axes (x through 0° N 0° E, z through the North Pole) to J2000, as a function. */
function fromEarth(ms) {
  const { x, y, z } = earthAxes(ms);
  return (v) => ({
    x: v.x * x.x + v.y * y.x + v.z * z.x,
    y: v.x * x.y + v.y * y.y + v.z * z.y,
    z: v.x * x.z + v.y * y.z + v.z * z.z,
  });
}

/**
 * Where a spacecraft is: its position (J2000, AU, from the Earth's centre) and
 * its velocity (J2000, km/s, against the stars). Null if SGP4 can't place it
 * (it's come down).
 */
export function craftAt(orbit, ms) {
  if (orbit.path) {
    const { p, v } = alongPath(orbit.path, ms);
    return { pos: { x: p[0] / AU_KM, y: p[1] / AU_KM, z: p[2] / AU_KM }, vel: { x: v[0], y: v[1], z: v[2] } };
  }
  const date = new Date(ms);
  const pv = SGP4.propagate(orbit.satrec, date);
  if (!pv?.position || !Number.isFinite(pv.position.x)) return null;
  const gmst = SGP4.gstime(date);
  const toJ2000 = fromEarth(ms);
  const p = toJ2000(SGP4.eciToEcf(pv.position, gmst));
  // (Turned the same way, its velocity stays the one against the stars, not the turning Earth.)
  const v = toJ2000(SGP4.eciToEcf(pv.velocity, gmst));
  return { pos: { x: p.x / AU_KM, y: p.y / AU_KM, z: p.z / AU_KM }, vel: v };
}

/** The point on the Earth straight below it (geodetic latitude and longitude, degrees), or null. */
function subpoint(orbit, ms) {
  const date = new Date(ms);
  const pv = SGP4.propagate(orbit.satrec, date);
  if (!pv?.position || !Number.isFinite(pv.position.x)) return null;
  const g = SGP4.eciToGeodetic(pv.position, SGP4.gstime(date));
  return { lat: g.latitude * R2D, lon: ((((g.longitude * R2D + 180) % 360) + 360) % 360) - 180 };
}

/**
 * Where a spacecraft going round the Earth is over: the point straight below it
 * ({ lat, lon }, degrees), and the compass bearing it's heading along the ground
 * (`heading`, degrees from north, over the turning Earth). Null for one far out
 * (the Webb telescope) or that SGP4 can't place.
 */
export function groundTrack(orbit, ms) {
  if (!orbit?.satrec) return null;
  const a = subpoint(orbit, ms);
  const b = subpoint(orbit, ms + 10000);
  if (!a || !b) return null;
  const [la, lb, dl] = [a.lat * D2R, b.lat * D2R, (b.lon - a.lon) * D2R];
  const y = Math.sin(dl) * Math.cos(lb);
  const x = Math.cos(la) * Math.sin(lb) - Math.sin(la) * Math.cos(lb) * Math.cos(dl);
  return { ...a, heading: (Math.atan2(y, x) * R2D + 360) % 360 };
}

/**
 * A place on the Earth's true shape (latitude and longitude in degrees, height
 * above sea level in km), from the Earth's centre (J2000, AU).
 */
export function groundPosition(lat, lon, heightKm, ms) {
  const e = SGP4.geodeticToEcf({ latitude: lat * D2R, longitude: lon * D2R, height: heightKm });
  const p = fromEarth(ms)(e);
  return { x: p.x / AU_KM, y: p.y / AU_KM, z: p.z / AU_KM };
}

/** How much of the Sun a spacecraft sees past the Earth (1 in sunlight, 0 in its shadow). `sun` from the Earth's centre, J2000, AU. */
export function sunlitFraction(pos, sun) {
  const r = Math.hypot(pos.x, pos.y, pos.z) * AU_KM;
  const toSun = { x: sun.x - pos.x, y: sun.y - pos.y, z: sun.z - pos.z };
  const sunDist = Math.hypot(toSun.x, toSun.y, toSun.z) * AU_KM;
  const earthR = Math.asin(Math.min(1, SHADOW_RADIUS_KM / r));
  const sunR = Math.asin(SUN_RADIUS_KM / sunDist);
  const cos = -(pos.x * toSun.x + pos.y * toSun.y + pos.z * toSun.z) / ((r * sunDist) / (AU_KM * AU_KM));
  return sunVisibleFraction(sunR, earthR, Math.acos(Math.max(-1, Math.min(1, cos))));
}

/**
 * Does it stay in sunlight all the way round, in the orbit it's on at `ms`? A few
 * times a year the ISS's orbit turns side-on to the Sun, and for a few days it rides
 * above the line between day and night, never going into the Earth's shadow. False
 * for one with no orbit round the Earth (the Webb telescope) or that SGP4 can't place.
 */
let lastAllRound = null; // (asked for again each time the card's drawn)
export function sunlitAllRound(orbit, ms) {
  if (orbit.path) return false;
  const minute = Math.floor(ms / 60000);
  if (lastAllRound?.orbit === orbit && lastAllRound.minute === minute) return lastAllRound.all;
  const period = ((2 * Math.PI) / orbit.satrec.no) * 60000;
  let all = true;
  for (let t = ms - period / 2; t < ms + period / 2 && all; t += 30000) {
    const at = craftAt(orbit, t);
    all = !!at && sunlitFraction(at.pos, sunFromEarth(t)) >= 1;
  }
  lastAllRound = { orbit, minute, all };
  return all;
}

/**
 * How bright it looks: from `km` away, with the Sun `phase` (radians) round from
 * behind you (0 lit full on, π lit from behind), and `lit` of the Sun shining
 * on it. Lit like a dull ball, as satellite observers reckon it.
 */
export function brightness(stdMag, km, phase, lit = 1) {
  if (lit <= 0) return 99;
  const f = (Math.sin(phase) + (Math.PI - phase) * Math.cos(phase)) / Math.PI;
  // (Half lit, side on, is the standard: f is 1/π there.)
  return stdMag + 5 * Math.log10(km / 1000) - 2.5 * Math.log10(Math.max(f * Math.PI, 1e-4) * lit);
}

/** Where the Sun is, from the Earth's centre (J2000, AU). */
let lastSun = null; // (asked for again and again at the same moment, each frame)
export function sunFromEarth(ms) {
  if (lastSun?.ms !== ms) {
    const v = A.GeoVector(Body.Sun, A.MakeTime(new Date(ms)), true);
    lastSun = { ms, sun: { x: v.x, y: v.y, z: v.z } };
  }
  return lastSun.sun;
}

/**
 * A spacecraft seen from `from` (J2000, AU, from the Earth's centre): where it
 * is, the way to it and how far, how much it's in sunlight, and how bright.
 */
export function craftSeen(def, orbit, ms, from, sun = sunFromEarth(ms)) {
  const at = craftAt(orbit, ms);
  if (!at) return null;
  const vec = { x: at.pos.x - from.x, y: at.pos.y - from.y, z: at.pos.z - from.z };
  const km = Math.hypot(vec.x, vec.y, vec.z) * AU_KM;
  const lit = sunlitFraction(at.pos, sun);
  // The angle at the spacecraft, between the way to the Sun and the way back to you.
  const s = { x: sun.x - at.pos.x, y: sun.y - at.pos.y, z: sun.z - at.pos.z };
  const cos = -(s.x * vec.x + s.y * vec.y + s.z * vec.z) / (Math.hypot(s.x, s.y, s.z) * (km / AU_KM));
  const phase = Math.acos(Math.max(-1, Math.min(1, cos)));
  const behind = behindEarth(from, at.pos);
  return { ...at, vec, km, lit, phase, mag: brightness(def.stdMag, km, phase, lit), behind };
}

// (The Earth's radius at the poles, a little under: from the ground you stand on its
// flattened shape, which is never inside this, so nothing above your horizon is behind it.)
const SOLID_RADIUS_KM = 6350;
/**
 * Is the Earth in the way, from `from` to `to` (J2000, AU, from its centre)? As from
 * the Moon, when a spacecraft goes round behind it; or from the ground, below the horizon.
 */
export function behindEarth(from, to) {
  const r = SOLID_RADIUS_KM / AU_KM;
  const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const dd = d.x * d.x + d.y * d.y + d.z * d.z;
  if (dd === 0) return false;
  // The point on the line from `from` to `to` nearest the Earth's centre, as a fraction of the way.
  const t = -(from.x * d.x + from.y * d.y + from.z * d.z) / dd;
  if (t <= 0 || t >= 1) return false;
  const p = { x: from.x + d.x * t, y: from.y + d.y * t, z: from.z + d.z * t };
  return Math.hypot(p.x, p.y, p.z) < r;
}

/** Its name in a sentence: "the International Space Station", but plain "Tiangong". */
export const theName = (def) => (def.name.includes(" ") ? `the ${def.name}` : def.name);

/** How high it is above the Earth's surface (km, over the mean radius). */
export const heightKm = (pos) => Math.hypot(pos.x, pos.y, pos.z) * AU_KM - EARTH_RADIUS_KM;

// ---- Passes over a place ----

/** The way up at a place on the Earth's true shape (J2000, a unit vector). */
function upAt(lat, lon, ms) {
  const cl = Math.cos(lat * D2R);
  return fromEarth(ms)({ x: cl * Math.cos(lon * D2R), y: cl * Math.sin(lon * D2R), z: Math.sin(lat * D2R) });
}

/** How high it is in the sky from a place (degrees, without refraction), and its compass bearing. */
export function lookFrom(place, pos, ms) {
  const me = groundPosition(place.lat, place.lon, place.heightKm ?? 0, ms);
  const v = { x: pos.x - me.x, y: pos.y - me.y, z: pos.z - me.z };
  const r = Math.hypot(v.x, v.y, v.z);
  const up = upAt(place.lat, place.lon, ms);
  const pole = earthAxes(ms).z;
  // East and north along the ground.
  let east = { x: pole.y * up.z - pole.z * up.y, y: pole.z * up.x - pole.x * up.z, z: pole.x * up.y - pole.y * up.x };
  const el = Math.hypot(east.x, east.y, east.z) || 1;
  east = { x: east.x / el, y: east.y / el, z: east.z / el };
  const north = {
    x: up.y * east.z - up.z * east.y,
    y: up.z * east.x - up.x * east.z,
    z: up.x * east.y - up.y * east.x,
  };
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const alt = Math.asin(Math.max(-1, Math.min(1, dot(v, up) / r))) * R2D;
  const az = (Math.atan2(dot(v, east), dot(v, north)) * R2D + 360) % 360;
  return { alt, az, me };
}

/** The Sun's height in the sky from a place (degrees). */
function sunAltitude(place, ms) {
  const time = A.MakeTime(new Date(ms));
  const obs = new A.Observer(place.lat, place.lon, (place.heightKm ?? 0) * 1000);
  const eq = A.Equator(Body.Sun, time, obs, true, true);
  return A.Horizon(time, obs, eq.ra, eq.dec, "normal").altitude;
}

// Seen at all, it has to be in sunlight with the sky dark enough round it: the
// Sun 6° or more below the horizon, as satellite watchers count it.
const DARK_ENOUGH = -6;

/**
 * The spacecraft's passes over a place in the next `days`: each one's rise,
 * highest point and set ({ ms, alt, az }), whether you can see it (sunlit while
 * the sky's dark), from when to when, how bright it gets, and when it slips into
 * the Earth's shadow, if it does. A pass going on now counts, from its rise.
 */
export function nextPasses(def, orbit, place, fromMs, { days = 3, max = 8, step = 20000 } = {}) {
  const altAt = (ms) => {
    const at = craftAt(orbit, ms);
    return at ? lookFrom(place, at.pos, ms).alt : -90;
  };
  // Refine a crossing of the horizon (or of anything) between a and b to a second.
  const crossing = (a, b, f) => {
    const up = f(b) > f(a);
    while (b - a > 1000) {
      const m = (a + b) / 2;
      if (f(m) > 0 === up) b = m;
      else a = m;
    }
    return (a + b) / 2;
  };
  let t = fromMs;
  // Already up: go back to its rise.
  if (altAt(t) > 0) {
    let back = t;
    while (altAt(back) > 0 && t - back < 30 * 60000) back -= step;
    t = back;
  }
  const end = fromMs + days * DAY_MS;
  const passes = [];
  let prev = altAt(t);
  while (t < end && passes.length < max) {
    const next = t + step;
    const alt = altAt(next);
    if (prev <= 0 && alt > 0) {
      const rise = crossing(t, next, altAt);
      // Follow it over: then where it sets, and what it looks like on the way.
      let s = next;
      while (altAt(s) > 0 && s - rise < 30 * 60000) s += step;
      const set = crossing(s - step, s, altAt);
      passes.push(describePass(def, orbit, place, rise, set, crossing));
      t = s;
      prev = altAt(s);
      continue;
    }
    t = next;
    prev = alt;
  }
  return passes;
}

function describePass(def, orbit, place, rise, set, crossing) {
  const SAMPLE = 5000;
  let top = null;
  let best = 99;
  let seenFrom = null;
  let seenTo = null;
  let seenTop = null; // the highest it gets while you can see it
  let shadow = null;
  let wasLit = null;
  for (let ms = rise; ms <= set; ms += SAMPLE) {
    const at = craftAt(orbit, ms);
    if (!at) continue;
    const { alt, az, me } = lookFrom(place, at.pos, ms);
    if (!top || alt > top.alt) top = { ms, alt, az };
    const sun = sunFromEarth(ms);
    const lit = sunlitFraction(at.pos, sun);
    if (wasLit !== null && wasLit >= 0.5 && lit < 0.5) {
      shadow = crossing(ms - SAMPLE, ms, (m) => {
        const p = craftAt(orbit, m);
        return p ? sunlitFraction(p.pos, sunFromEarth(m)) - 0.5 : 0;
      });
    }
    wasLit = lit;
    if (lit > 0 && sunAltitude(place, ms) < DARK_ENOUGH) {
      const seen = craftSeen(def, orbit, ms, me, sun);
      seenFrom ??= ms;
      seenTo = ms;
      if (!seenTop || alt > seenTop.alt) seenTop = { ms, alt, az };
      best = Math.min(best, seen.mag);
    }
  }
  const at = (ms) => {
    const p = craftAt(orbit, ms);
    const { alt, az } = lookFrom(place, p.pos, ms);
    return { ms, alt, az };
  };
  return {
    rise: at(rise),
    top,
    set: at(set),
    visible: seenFrom !== null,
    // (Its highest while you can see it: it may have peaked earlier, in daylight.)
    seen: seenFrom !== null ? { from: at(seenFrom), to: at(seenTo), top: seenTop } : null,
    mag: seenFrom !== null ? best : null,
    shadow,
  };
}

// ---- Fetching the orbits ----

// The sister project planetarium-orbits fetches them all from CelesTrak every few hours
// and publishes them together (GitHub Pages), so they come from one quick, reliable
// place, and CelesTrak's asked once, not by every visitor. CelesTrak itself is asked
// only for any that didn't come from there.
export const ORBITS_URL = "https://www.druewilding.com/planetarium-orbits/orbits.tle";
const CELESTRAK = "https://celestrak.org/NORAD/elements/gp.php";
const STORE_KEY = "planetarium-orbits";
// CelesTrak updates them a few times a day, and asks for no more than that.
const FRESH_MS = 4 * 3600000;
// How long to wait for an answer before giving up (and keeping what's saved).
const WAIT_MS = 10000;

/** When an orbit was measured, as a number to compare (the year × 1000 + the day of the year). */
const epochOf = (t) => {
  const yy = Number(t.line1.slice(18, 20));
  return (yy < 57 ? 2000 + yy : 1900 + yy) * 1000 + Number(t.line1.slice(20, 32));
};

/**
 * The spacecraft's latest orbits: { [id]: orbit }. Kept in the browser between
 * visits, so they still work offline (for about KNOWN_FOR_DAYS), and fetched
 * again once they're a few hours old.
 */
export async function loadOrbits({ fetchText = defaultFetch, storage = safeStorage(), now = Date.now() } = {}) {
  let saved = null;
  try {
    saved = JSON.parse(storage?.getItem(STORE_KEY) ?? "null");
  } catch {
    saved = null;
  }
  let text = saved?.text ?? "";
  // When each one's orbit last came (by catalogue number): one that didn't come is
  // asked for again next time, not left for hours. (Older saves have one time for all.)
  const fetched = { ...(saved?.fetchedBy ?? {}) };
  if (saved?.fetched && !saved.fetchedBy) for (const t of parseTle(text)) fetched[t.norad] = saved.fetched;
  const due = SPACECRAFT.filter((d) => d.norad && !(now - (fetched[d.norad] ?? 0) <= FRESH_MS));
  if (due.length) {
    // All of them from planetarium-orbits first; then any it didn't have, one by one, from CelesTrak.
    const wanted = new Set(due.map((d) => d.norad));
    const fromSite = parseTle(await fetchText(ORBITS_URL).catch(() => "")).filter((t) => wanted.has(t.norad));
    const missing = due.filter((d) => !fromSite.some((t) => t.norad === d.norad));
    const got = await Promise.all(
      missing.map((d) => fetchText(`${CELESTRAK}?CATNR=${d.norad}&FORMAT=TLE`).catch(() => ""))
    );
    // (Only what came back as orbits: CelesTrak answers in words when it won't send them.)
    const fresh = new Map([...fromSite, ...parseTle(got.join("\n"))].map((t) => [t.norad, t]));
    const old = new Map(parseTle(text).map((t) => [t.norad, t]));
    for (const [n, t] of fresh) {
      // (An older one than what's kept, from a copy that's not caught up: keep the newer.)
      if (!old.has(n) || epochOf(t) >= epochOf(old.get(n))) old.set(n, t);
      fetched[n] = now;
    }
    if (fresh.size) {
      text = [...old.values()].map((t) => `${t.name}\n${t.line1}\n${t.line2}`).join("\n");
      try {
        storage?.setItem(STORE_KEY, JSON.stringify({ fetchedBy: fetched, text }));
      } catch {
        // (Full, or not allowed: they'll be fetched again next time.)
      }
    }
  }
  return orbitsFrom(text);
}

/** The spacecraft's orbits in some two-line elements, by id. */
export function orbitsFrom(text) {
  const byNorad = new Map(parseTle(text).map((t) => [t.norad, t]));
  const out = {};
  for (const d of SPACECRAFT.filter((dd) => dd.norad)) {
    const tle = byNorad.get(d.norad);
    const orbit = tle && orbitFrom(tle);
    if (orbit) out[d.id] = orbit;
  }
  return out;
}

async function defaultFetch(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(WAIT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function safeStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

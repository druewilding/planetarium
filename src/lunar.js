// Standing on the Moon: the places on it worth knowing, the Earth hanging in
// its sky (how much is lit, and how brightly it lights the ground), and when
// things rise and set there, where a day lasts a month.

import { A, AU_KM, D2R, MOON_RADIUS_KM, SUN_ILLUMINANCE } from "./astro.js";
import { EARTH_RADIUS_KM } from "./constants.js";
import { latLonOf, positionOn, surfaceDirection, WORLDS } from "./worlds.js";

/**
 * Places on the Moon: where people and robots landed, the craters and seas you
 * can see from the Earth, and a few on the far side. Latitude and longitude are
 * the Moon's own (east towards the Sea of Crises); `km` is how big it is across.
 * `kind`: landing, crater, sea, basin or point.
 */
export const MOON_SITES = [
  // Landings, people first.
  {
    id: "apollo11",
    name: "Apollo 11",
    kind: "landing",
    lat: 0.6741,
    lon: 23.473,
    year: 1969,
    note: "Neil Armstrong and Buzz Aldrin, the first people on the Moon, on 20 July 1969: Tranquility Base.",
  },
  {
    id: "apollo12",
    name: "Apollo 12",
    kind: "landing",
    lat: -3.0124,
    lon: -23.4216,
    year: 1969,
    note: "Landed a short walk from Surveyor 3, a robot lander that had been waiting there two and a half years.",
  },
  {
    id: "apollo14",
    name: "Apollo 14",
    kind: "landing",
    lat: -3.6453,
    lon: -17.4714,
    year: 1971,
    note: "Alan Shepard hit two golf balls here.",
  },
  {
    id: "apollo15",
    name: "Apollo 15",
    kind: "landing",
    lat: 26.1322,
    lon: 3.6339,
    year: 1971,
    note: "The first lunar rover drove along Hadley Rille, a winding valley at the foot of the Apennine mountains.",
  },
  {
    id: "apollo16",
    name: "Apollo 16",
    kind: "landing",
    lat: -8.973,
    lon: 15.5002,
    year: 1972,
    note: "The only Apollo landing in the bright highlands.",
  },
  {
    id: "apollo17",
    name: "Apollo 17",
    kind: "landing",
    lat: 20.1908,
    lon: 30.7717,
    year: 1972,
    note: "The last people on the Moon, in December 1972. They took the Blue Marble photo of the Earth on the way.",
  },
  {
    id: "luna2",
    name: "Luna 2",
    kind: "landing",
    lat: 29.1,
    lon: 0,
    year: 1959,
    note: "The first thing from the Earth to reach the Moon, crashing into it on purpose in 1959.",
  },
  {
    id: "luna9",
    name: "Luna 9",
    kind: "landing",
    lat: 7.08,
    lon: -64.37,
    year: 1966,
    note: "The first soft landing, in 1966, and the first pictures from the Moon’s surface.",
  },
  {
    id: "lunokhod1",
    name: "Lunokhod 1",
    kind: "landing",
    lat: 38.24,
    lon: -35.0,
    year: 1970,
    note: "The first rover on another world, driven by remote control from the Earth for ten months.",
  },
  {
    id: "change3",
    name: "Chang’e 3",
    kind: "landing",
    lat: 44.12,
    lon: -19.51,
    year: 2013,
    note: "China’s first landing, with the Yutu rover.",
  },
  {
    id: "change4",
    name: "Chang’e 4",
    kind: "landing",
    lat: -45.44,
    lon: 177.6,
    year: 2019,
    note: "The first landing on the far side, in 2019: the Earth is never in the sky here, so it talked to home through a satellite.",
  },
  {
    id: "change5",
    name: "Chang’e 5",
    kind: "landing",
    lat: 43.06,
    lon: -51.92,
    year: 2020,
    note: "Brought rocks home in 2020, the first since 1976.",
  },
  {
    id: "change6",
    name: "Chang’e 6",
    kind: "landing",
    lat: -41.63,
    lon: -153.99,
    year: 2024,
    note: "Brought the first rocks home from the far side, in 2024.",
  },
  {
    id: "chandrayaan3",
    name: "Chandrayaan-3",
    kind: "landing",
    lat: -69.37,
    lon: 32.32,
    year: 2023,
    note: "India’s Vikram lander, the first near the south pole, in 2023.",
  },
  // Craters.
  {
    id: "tycho",
    name: "Tycho",
    kind: "crater",
    lat: -43.31,
    lon: -11.36,
    km: 85,
    note: "Young, as craters go (about 100 million years), with bright rays of splashed rock that reach across the near side: easy to see at full Moon.",
  },
  {
    id: "copernicus",
    name: "Copernicus",
    kind: "crater",
    lat: 9.62,
    lon: -20.08,
    km: 96,
    note: "Its terraced walls and mountains in the middle show well through binoculars.",
  },
  { id: "kepler", name: "Kepler", kind: "crater", lat: 8.12, lon: -38.01, km: 31 },
  {
    id: "aristarchus",
    name: "Aristarchus",
    kind: "crater",
    lat: 23.73,
    lon: -47.49,
    km: 40,
    note: "The brightest spot on the Moon: you can even see it by earthshine.",
  },
  {
    id: "plato",
    name: "Plato",
    kind: "crater",
    lat: 51.62,
    lon: -9.38,
    km: 101,
    note: "Its floor is flooded with dark lava, smooth as a lake.",
  },
  {
    id: "clavius",
    name: "Clavius",
    kind: "crater",
    lat: -58.4,
    lon: -14.4,
    km: 225,
    note: "One of the biggest on the near side, with a curve of smaller craters across its floor.",
  },
  {
    id: "grimaldi",
    name: "Grimaldi",
    kind: "crater",
    lat: -5.2,
    lon: -68.6,
    km: 173,
    note: "The darkest patch on the near side.",
  },
  { id: "ptolemaeus", name: "Ptolemaeus", kind: "crater", lat: -9.3, lon: -1.9, km: 154 },
  { id: "theophilus", name: "Theophilus", kind: "crater", lat: -11.4, lon: 26.4, km: 99 },
  { id: "langrenus", name: "Langrenus", kind: "crater", lat: -8.9, lon: 61.1, km: 132 },
  {
    id: "shackleton",
    name: "Shackleton",
    kind: "crater",
    lat: -89.67,
    lon: 129.78,
    km: 21,
    note: "At the south pole: its floor never sees the Sun, and holds ice.",
  },
  {
    id: "tsiolkovskiy",
    name: "Tsiolkovskiy",
    kind: "crater",
    lat: -20.4,
    lon: 129.1,
    km: 185,
    note: "On the far side, with a floor of dark lava: first seen in 1959, in the first photos of the far side.",
  },
  // Seas: the dark plains of old lava you see from the Earth.
  { id: "tranquillitatis", name: "Sea of Tranquillity", kind: "sea", lat: 8.5, lon: 31.4, km: 873 },
  { id: "serenitatis", name: "Sea of Serenity", kind: "sea", lat: 28.0, lon: 17.5, km: 674 },
  { id: "imbrium", name: "Sea of Showers", kind: "sea", lat: 32.8, lon: -15.6, km: 1146 },
  { id: "crisium", name: "Sea of Crises", kind: "sea", lat: 17.0, lon: 59.1, km: 556 },
  { id: "fecunditatis", name: "Sea of Fertility", kind: "sea", lat: -7.8, lon: 51.3, km: 909 },
  { id: "nectaris", name: "Sea of Nectar", kind: "sea", lat: -15.2, lon: 35.5, km: 333 },
  { id: "nubium", name: "Sea of Clouds", kind: "sea", lat: -21.3, lon: -16.6, km: 715 },
  { id: "humorum", name: "Sea of Moisture", kind: "sea", lat: -24.4, lon: -38.6, km: 389 },
  { id: "frigoris", name: "Sea of Cold", kind: "sea", lat: 56.0, lon: 1.4, km: 1446 },
  {
    id: "procellarum",
    name: "Ocean of Storms",
    kind: "sea",
    lat: 18.4,
    lon: -57.4,
    km: 2568,
    note: "The biggest of the dark seas, where most of the landings were.",
  },
  {
    id: "moscoviense",
    name: "Sea of Moscow",
    kind: "sea",
    lat: 27.3,
    lon: 147.9,
    km: 277,
    note: "One of the few dark seas on the far side.",
  },
  {
    id: "orientale",
    name: "Eastern Sea",
    kind: "basin",
    lat: -19.4,
    lon: -92.8,
    km: 930,
    note: "A bullseye of rings of mountains, right on the edge of the side we see.",
  },
  {
    id: "aitken",
    name: "South Pole–Aitken basin",
    kind: "basin",
    lat: -53,
    lon: -169,
    km: 2500,
    note: "The biggest crater on the Moon, and one of the biggest anywhere: 2,500 km across, on the far side.",
  },
  // Where the map starts, and the poles.
  {
    id: "middle",
    name: "0° N 0° E",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "Where the Moon’s longitudes start: the middle of the side that always faces the Earth, which hangs straight overhead here (give or take the Moon’s wobble).",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "The Sun only ever skims the horizon here: the Moon’s barely tilted, so it has no seasons to speak of.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Some crater floors near here haven’t seen the Sun for billions of years, and hold ice.",
  },
];

/** Great-circle distance between two places on the Moon, in km. */
export function moonDistanceKm(a, b) {
  const h =
    Math.sin(((b.lat - a.lat) * D2R) / 2) ** 2 +
    Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(((b.lon - a.lon) * D2R) / 2) ** 2;
  return 2 * MOON_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatMoonLatLon(lat, lon) {
  const f = (v, p, n) => `${Math.abs(v).toFixed(2)}°${v >= 0 ? p : n}`;
  return `${f(lat, "N", "S")} ${f(lon, "E", "W")}`;
}

/**
 * A name for a place on the Moon: a landing or crater it's at, or near, or the
 * sea it's in, or else its latitude and longitude.
 */
export function moonPlaceName(lat, lon) {
  const here = { lat, lon };
  let best = null;
  for (const s of MOON_SITES) {
    const d = moonDistanceKm(here, s);
    // At a landing or point (within a few km), on a crater, or near one.
    const reach = s.kind === "landing" || s.kind === "point" ? 5 : s.kind === "crater" ? s.km / 2 : 0;
    if (d <= reach) return s.name;
    const near = s.kind === "landing" || s.kind === "crater" ? Math.max(40, (s.km ?? 0) * 1.2) : 0;
    if (d <= near && (!best || d < best.d)) best = { d, name: `Near ${s.name}` };
  }
  if (best) return best.name;
  // In a sea (taken as round: they're roughly so), the smallest that holds it.
  const seas = MOON_SITES.filter((s) => (s.kind === "sea" || s.kind === "basin") && moonDistanceKm(here, s) < s.km / 2);
  seas.sort((a, b) => a.km - b.km);
  if (seas.length) return seas[0].kind === "basin" ? `In the ${seas[0].name}` : seas[0].name;
  return formatMoonLatLon(lat, lon);
}

/**
 * The Earth from a point in space (J2000, AU, from the Earth's centre): how much
 * of it is lit as seen from there (0…1), its phase angle (degrees: 0 is full),
 * and how far it is (km).
 */
export function earthFrom(pos, ms) {
  const t = A.MakeTime(new Date(ms));
  const sun = A.GeoVector(A.Body.Sun, t, true);
  const r = Math.hypot(pos.x, pos.y, pos.z);
  const s = Math.hypot(sun.x, sun.y, sun.z);
  const cos = (pos.x * sun.x + pos.y * sun.y + pos.z * sun.z) / (r * s);
  const angle = Math.acos(Math.max(-1, Math.min(1, cos)));
  return { lit: (1 + cos) / 2, phaseAngle: angle / D2R, km: r * AU_KM, sunAU: s };
}

// The Earth sends back about 37% of the sunlight that falls on it, when it's full
// (its geometric albedo; more with lots of cloud, less over the oceans).
const EARTH_ALBEDO = 0.37;

/**
 * Light from the Earth on the Moon (lux, on a surface facing it): a lit sphere
 * at its phase (Lambert's law), so a full Earth lights the lunar night about
 * fifty times as brightly as a full Moon lights ours.
 */
export function earthshineLux(earth) {
  const a = earth.phaseAngle * D2R;
  const phase = (Math.sin(a) + (Math.PI - a) * Math.cos(a)) / Math.PI;
  const sunlight = SUN_ILLUMINANCE / (earth.sunAU * earth.sunAU);
  return sunlight * EARTH_ALBEDO * (EARTH_RADIUS_KM / earth.km) ** 2 * phase;
}

/** The magnitude of something giving `lux` (on a surface facing it), like a star's. */
export const luxToMag = (lux) => -14.18 - 2.5 * Math.log10(Math.max(lux, 1e-30));

/** Where the Sun is overhead on the Moon at an instant, for day and night on its map. */
export function subSolarPoint(ms) {
  const t = A.MakeTime(new Date(ms));
  const sun = A.GeoVector(A.Body.Sun, t, true);
  const moon = WORLDS.moon.centre(ms);
  return latLonOf("moon", { x: sun.x - moon.x, y: sun.y - moon.y, z: sun.z - moon.z }, ms);
}

/** Where the Earth is overhead on the Moon (from its centre). */
export function subEarthPoint(ms) {
  const m = WORLDS.moon.centre(ms);
  return latLonOf("moon", { x: -m.x, y: -m.y, z: -m.z }, ms);
}

/** How high (degrees) something at a J2000 direction from your place is, for a place on the Moon. */
function altitudeOf(dir, lat, lon, ms) {
  const up = surfaceDirection("moon", lat, lon, ms);
  const r = Math.hypot(dir.x, dir.y, dir.z);
  return Math.asin(Math.max(-1, Math.min(1, (dir.x * up.x + dir.y * up.y + dir.z * up.z) / r))) / D2R;
}

/**
 * When something rises, is highest and sets, seen from a place on the Moon, in
 * the `days` from `start`: { rise, set, highest: { ms, alt }, always: "up" |
 * "down" | null }. `highest` is the next time it's highest (or, if it only climbs
 * or only sinks in the window, its highest in it). `towards(ms, pos)` is its J2000 direction from your position
 * `pos` (any length). With the Moon turning once a month, these are days apart.
 * Each is the next one after `start` (null if none in the window).
 */
export function riseSetOnMoon(place, towards, start, days = 30) {
  const { lat, lon } = place;
  const altAt = (ms) => altitudeOf(towards(ms, positionOn("moon", lat, lon, ms)), lat, lon, ms);
  const step = 3 * 3600000;
  const end = start + days * 86400000;
  let rise = null;
  let set = null;
  let highest = { ms: start, alt: -Infinity };
  let next = null; // the first time it's highest, after `start` (going up, then down)
  let rising = false;
  let up = 0;
  let down = 0;
  let prevMs = start;
  let prev = altAt(start);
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
      if (rising && alt < prev && !next) next = { ms: prevMs, alt: prev };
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

/** A J2000 direction to a body in the solar system from `pos`, for riseSetOnMoon. */
export const towardsBody = (body) => (ms, pos) => {
  const v = A.GeoVector(body, new Date(ms), true);
  return { x: v.x - pos.x, y: v.y - pos.y, z: v.z - pos.z };
};
/** The Earth's centre, from `pos`. */
export const towardsEarth = (ms, pos) => ({ x: -pos.x, y: -pos.y, z: -pos.z });
/** A fixed direction on the sky (a star, a galaxy), from RA and Dec in degrees. */
export const towardsSky = (ra, dec) => {
  const d = {
    x: Math.cos(dec * D2R) * Math.cos(ra * D2R),
    y: Math.cos(dec * D2R) * Math.sin(ra * D2R),
    z: Math.sin(dec * D2R),
  };
  return () => d;
};

/** How long a day lasts on the Moon, sunrise to sunrise: a synodic month, in Earth days. */
export const LUNAR_DAY_DAYS = 29.53;

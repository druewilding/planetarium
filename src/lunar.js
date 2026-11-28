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
    note: "Neil Armstrong and Buzz Aldrin, the first people on the Moon, landed here on 20 July 1969, with only seconds of fuel to spare: Tranquility Base. Their footprints are still there, and so is a mirror they left, which observatories bounce lasers off to measure how far away the Moon is, to within a centimetre.",
  },
  {
    id: "apollo12",
    name: "Apollo 12",
    kind: "landing",
    lat: -3.0124,
    lon: -23.4216,
    year: 1969,
    note: "A pinpoint landing, a short walk from Surveyor 3, a robot lander that had been waiting there for two and a half years. The astronauts brought its camera home, and the lightning that struck their rocket at take-off didn’t stop them.",
  },
  {
    id: "apollo14",
    name: "Apollo 14",
    kind: "landing",
    lat: -3.6453,
    lon: -17.4714,
    year: 1971,
    note: "Alan Shepard, the first American in space, hit two golf balls here with a club made from a tool for picking up rocks. It landed in the Fra Mauro hills, where Apollo 13 should have gone.",
  },
  {
    id: "apollo15",
    name: "Apollo 15",
    kind: "landing",
    lat: 26.1322,
    lon: 3.6339,
    year: 1971,
    note: "The first lunar rover drove along Hadley Rille, a winding valley at the foot of the Apennine mountains. David Scott dropped a hammer and a feather together, and with no air to slow the feather, they hit the ground at the same moment, as Galileo said they would.",
  },
  {
    id: "apollo16",
    name: "Apollo 16",
    kind: "landing",
    lat: -8.973,
    lon: 15.5002,
    year: 1972,
    note: "The only Apollo landing in the bright highlands. Charlie Duke left a photo of his family on the ground, signed on the back.",
  },
  {
    id: "apollo17",
    name: "Apollo 17",
    kind: "landing",
    lat: 20.1908,
    lon: 30.7717,
    year: 1972,
    note: "The last people on the Moon, in December 1972: Gene Cernan was the last to step off it. On the way there they took the Blue Marble photo of the whole Earth. Harrison Schmitt, a geologist, found orange soil here, made of tiny beads of glass from old volcanoes.",
  },
  {
    id: "luna2",
    name: "Luna 2",
    kind: "landing",
    lat: 29.1,
    lon: 0,
    year: 1959,
    note: "The first thing from the Earth to reach the Moon, crashing into it on purpose in September 1959, scattering little metal badges of the Soviet coat of arms.",
  },
  {
    id: "luna9",
    name: "Luna 9",
    kind: "landing",
    lat: 7.08,
    lon: -64.37,
    year: 1966,
    note: "The first soft landing on another world, in 1966, and the first pictures from the Moon’s surface. Some had feared the ground was deep dust that would swallow a spacecraft: it was firm.",
  },
  {
    id: "lunokhod1",
    name: "Lunokhod 1",
    kind: "landing",
    lat: 38.24,
    lon: -35.0,
    year: 1970,
    note: "The first rover on another world: a bathtub on eight wheels, driven by remote control from the Earth for ten months. Its mirror still bounces lasers back to the Earth.",
  },
  {
    id: "change3",
    name: "Chang’e 3",
    kind: "landing",
    lat: 44.12,
    lon: -19.51,
    year: 2013,
    note: "China’s first landing, in 2013, the first soft landing on the Moon since 1976, with the Yutu (Jade Rabbit) rover, named after the rabbit that lives on the Moon in Chinese stories.",
  },
  {
    id: "change4",
    name: "Chang’e 4",
    kind: "landing",
    lat: -45.44,
    lon: 177.6,
    year: 2019,
    note: "The first landing on the far side, in 2019. The Earth is never in the sky here, so it talked to home through a satellite beyond the Moon. It also sprouted a cotton seed: the first plant to grow on the Moon.",
  },
  {
    id: "change5",
    name: "Chang’e 5",
    kind: "landing",
    lat: 43.06,
    lon: -51.92,
    year: 2020,
    note: "Brought rocks home in 2020, the first since 1976. They’re younger than any Apollo brought back, about two billion years old, showing that volcanoes erupted on the Moon for longer than anyone thought.",
  },
  {
    id: "change6",
    name: "Chang’e 6",
    kind: "landing",
    lat: -41.63,
    lon: -153.99,
    year: 2024,
    note: "Brought the first rocks home from the far side, in 2024, from inside the biggest crater on the Moon.",
  },
  {
    id: "chandrayaan3",
    name: "Chandrayaan-3",
    kind: "landing",
    lat: -69.37,
    lon: 32.32,
    year: 2023,
    note: "India’s Vikram lander, in 2023, the first to land so near the south pole. India named the spot Shiv Shakti Point, and the day, 23 August, is National Space Day there.",
  },
  // Craters.
  {
    id: "tycho",
    name: "Tycho",
    kind: "crater",
    lat: -43.31,
    lon: -11.36,
    km: 85,
    note: "Young, as craters go (about 100 million years: the dinosaurs might have seen it made), with bright rays of splashed rock reaching across the near side, easy to see at full Moon. In 2001: A Space Odyssey, the monolith is dug up here: Tycho Magnetic Anomaly One.",
  },
  {
    id: "copernicus",
    name: "Copernicus",
    kind: "crater",
    lat: 9.62,
    lon: -20.08,
    km: 96,
    note: "The Monarch of the Moon: about 800 million years old, with terraced walls and a cluster of mountains in the middle that show well through binoculars. Named after Nicolaus Copernicus, who put the Sun in the middle of the planets.",
  },
  {
    id: "kepler",
    name: "Kepler",
    kind: "crater",
    lat: 8.12,
    lon: -38.01,
    km: 31,
    note: "Small and sharp, with bright rays of its own, out in the Ocean of Storms. Named after Johannes Kepler, who worked out that the planets go round the Sun in ovals, not circles, and who wrote one of the first stories about going to the Moon.",
  },
  {
    id: "aristarchus",
    name: "Aristarchus",
    kind: "crater",
    lat: 23.73,
    lon: -47.49,
    km: 40,
    note: "The brightest spot on the Moon: you can even see it by earthshine, on the dark part of a crescent Moon. Named after Aristarchus of Samos, who said, 1,800 years before Copernicus, that the Earth goes round the Sun.",
  },
  {
    id: "plato",
    name: "Plato",
    kind: "crater",
    lat: 51.62,
    lon: -9.38,
    km: 101,
    note: "Its floor is flooded with dark lava, smooth as a lake, so it’s easy to spot by the Sea of Showers, a dark oval in a bright frame.",
  },
  {
    id: "clavius",
    name: "Clavius",
    kind: "crater",
    lat: -58.4,
    lon: -14.4,
    km: 225,
    note: "One of the biggest on the near side, with a curve of smaller craters across its floor. In 2001: A Space Odyssey, it’s Clavius Base, the big base on the Moon. And in 2020 a telescope on a plane, SOFIA, found water in its sunlit ground, a little, trapped in the rock.",
  },
  {
    id: "grimaldi",
    name: "Grimaldi",
    kind: "crater",
    lat: -5.2,
    lon: -68.6,
    km: 173,
    note: "The darkest patch on the near side, right by its western edge. Named after Francesco Grimaldi, who drew the map of the Moon in 1651 where most of its names were first given, mostly after astronomers.",
  },
  {
    id: "ptolemaeus",
    name: "Ptolemaeus",
    kind: "crater",
    lat: -9.3,
    lon: -1.9,
    km: 154,
    note: "An old crater worn almost flat, close to the middle of the near side, its floor flooded smooth. Named after Ptolemy, whose map of the heavens, with the Earth in the middle, lasted 1,400 years.",
  },
  {
    id: "theophilus",
    name: "Theophilus",
    kind: "crater",
    lat: -11.4,
    lon: 26.4,
    km: 99,
    note: "Deep and young, with terraced walls and mountains in the middle, overlapping two older craters, Cyrillus and Catharina: a lovely chain of three to look at a few days after new Moon.",
  },
  {
    id: "langrenus",
    name: "Langrenus",
    kind: "crater",
    lat: -8.9,
    lon: 61.1,
    km: 132,
    note: "On the eastern edge, with a bright floor that shows well at full Moon. Named after Michael van Langren, who in 1645 drew one of the first maps of the Moon with names on it.",
  },
  {
    id: "shackleton",
    name: "Shackleton",
    kind: "crater",
    lat: -89.67,
    lon: 129.78,
    km: 21,
    note: "Right at the south pole. The Sun only ever skims the horizon here, so its floor never sees daylight, and holds ice; its rim is in sunshine most of the time. That makes it a favourite for future bases. Named after the polar explorer Ernest Shackleton.",
  },
  {
    id: "tsiolkovskiy",
    name: "Tsiolkovskiy",
    kind: "crater",
    lat: -20.4,
    lon: 129.1,
    km: 185,
    note: "On the far side, with a floor of dark lava, first seen in 1959 in Luna 3’s photos, the first ever of the far side. Named after Konstantin Tsiolkovsky, who worked out how rockets could reach space, years before anyone built one.",
  },
  // Seas: the dark plains of old lava you see from the Earth.
  {
    id: "tranquillitatis",
    name: "Sea of Tranquillity",
    kind: "sea",
    lat: 8.5,
    lon: 31.4,
    km: 873,
    note: "Where Apollo 11 landed. The seas are plains of dark lava that flooded giant craters over three billion years ago; early astronomers thought they were water, and the names stuck.",
  },
  {
    id: "serenitatis",
    name: "Sea of Serenity",
    kind: "sea",
    lat: 28.0,
    lon: 17.5,
    km: 674,
    note: "One of the Man in the Moon’s eyes, with the Sea of Showers. Apollo 17 landed in a valley on its eastern shore.",
  },
  {
    id: "imbrium",
    name: "Sea of Showers",
    kind: "sea",
    lat: 32.8,
    lon: -15.6,
    km: 1146,
    note: "The biggest round sea on the near side, left by something about 250 km across hitting the Moon 3.9 billion years ago. The Apennine, Caucasus and Alps mountains round its edge are the rim of that crater.",
  },
  {
    id: "crisium",
    name: "Sea of Crises",
    kind: "sea",
    lat: 17.0,
    lon: 59.1,
    km: 556,
    note: "A dark oval near the eastern edge, on its own, easy to pick out by eye. Luna 24 brought rock home from it in 1976, the last until Chang’e 5.",
  },
  {
    id: "fecunditatis",
    name: "Sea of Fertility",
    kind: "sea",
    lat: -7.8,
    lon: 51.3,
    km: 909,
    note: "Luna 16 landed here in 1970 and brought rock home: the first time a robot did that.",
  },
  {
    id: "nectaris",
    name: "Sea of Nectar",
    kind: "sea",
    lat: -15.2,
    lon: 35.5,
    km: 333,
    note: "A small round sea, in a crater so old that it names a whole age of the Moon’s history, the Nectarian.",
  },
  {
    id: "nubium",
    name: "Sea of Clouds",
    kind: "sea",
    lat: -21.3,
    lon: -16.6,
    km: 715,
    note: "Ranger 7 sent back the first close-up pictures of the Moon over its northern edge in 1964, right up until it crashed. The patch it hit was named the Known Sea.",
  },
  {
    id: "humorum",
    name: "Sea of Moisture",
    kind: "sea",
    lat: -24.4,
    lon: -38.6,
    km: 389,
    note: "A neat round sea in the south-west, with the crater Gassendi on its northern shore.",
  },
  {
    id: "frigoris",
    name: "Sea of Cold",
    kind: "sea",
    lat: 56.0,
    lon: 1.4,
    km: 1446,
    note: "A long thin band across the far north, more like a river of lava than a sea.",
  },
  {
    id: "procellarum",
    name: "Ocean of Storms",
    kind: "sea",
    lat: 18.4,
    lon: -57.4,
    km: 2568,
    note: "The biggest of the dark plains, the only one called an ocean, and bigger than the Mediterranean. Luna 9, Surveyor 1, Apollo 12 and Chang’e 5 all landed in it.",
  },
  {
    id: "moscoviense",
    name: "Sea of Moscow",
    kind: "sea",
    lat: 27.3,
    lon: 147.9,
    km: 277,
    note: "One of the few dark seas on the far side, which is nearly all bright highlands: its crust is thicker, so lava rarely broke through. Seen first in Luna 3’s photos, and named after the city.",
  },
  {
    id: "orientale",
    name: "Eastern Sea",
    kind: "basin",
    lat: -19.4,
    lon: -92.8,
    km: 930,
    note: "A bullseye of rings of mountains, one inside another, right on the edge of the side we see: the youngest and best kept of the giant basins. It’s on the Moon’s western edge as we see it, but was named when maps had east and west the other way round.",
  },
  {
    id: "aitken",
    name: "South Pole–Aitken basin",
    kind: "basin",
    lat: -53,
    lon: -169,
    km: 2500,
    note: "The biggest crater on the Moon, and one of the biggest anywhere: 2,500 km across and 8 km deep, on the far side. Chang’e 4 and Chang’e 6 both landed in it.",
  },
  // Where the map starts, and the poles.
  {
    id: "middle",
    name: "0° N 0° E",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "Where the Moon’s longitudes start: the middle of the side that always faces the Earth, so the Earth hangs straight overhead here, give or take the Moon’s wobble. A small crater nearby, Mösting A, was long the fixed point mapmakers measured everything else from.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "The Moon’s barely tilted (1.5°), so there are no seasons to speak of, and at the poles the Sun only ever skims round the horizon.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Some crater floors near here haven’t seen the Sun for billions of years, and hold ice: water, and maybe fuel, for the bases people hope to build here.",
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
 * The place on the Moon a spot is at, on, near or in: { site, near }. At a
 * landing or point (within a few km), on a crater, near either (`near` true), or
 * else in a sea or basin (taken as round: they roughly are), the smallest that
 * holds it. Null if none.
 */
export function moonSiteAt(lat, lon) {
  const here = { lat, lon };
  // (A landing or point you're right at comes first, even inside a crater: the south pole is in Shackleton's rim.)
  const pin = MOON_SITES.find((s) => (s.kind === "landing" || s.kind === "point") && moonDistanceKm(here, s) <= 5);
  if (pin) return { site: pin, near: false };
  let best = null;
  for (const s of MOON_SITES) {
    const d = moonDistanceKm(here, s);
    if (s.kind === "crater" && d <= s.km / 2) return { site: s, near: false };
    const near = s.kind === "landing" || s.kind === "crater" ? Math.max(40, (s.km ?? 0) * 1.2) : 0;
    if (d <= near && (!best || d < best.d)) best = { d, site: s };
  }
  if (best) return { site: best.site, near: true };
  const seas = MOON_SITES.filter((s) => (s.kind === "sea" || s.kind === "basin") && moonDistanceKm(here, s) < s.km / 2);
  seas.sort((a, b) => a.km - b.km);
  return seas.length ? { site: seas[0], near: false } : null;
}

/**
 * A name for a place on the Moon: a landing or crater it's at, or near, or the
 * sea it's in, or else its latitude and longitude.
 */
export function moonPlaceName(lat, lon) {
  const at = moonSiteAt(lat, lon);
  if (!at) return formatMoonLatLon(lat, lon);
  if (at.near) return `Near ${at.site.name}`;
  return at.site.kind === "basin" ? `In the ${at.site.name}` : at.site.name;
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

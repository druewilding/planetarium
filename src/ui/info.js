// Info panel: an overview of today (Sun, Moon, visible planets) or details for
// whatever is selected. Expensive searches are cached per local day.

import { A, AU_KM, Body, compassPoint, MOON_RADIUS_KM, planetPole, PLANETS, R2D, SUN_RADIUS_KM } from "../astro.js";
import { CALLISTO_FACTS } from "../callisto.js";
import { CHARON_FACTS } from "../charon.js";
import {
  EARTH_RADIUS_KM,
  JUPITER_EQUATOR_KM,
  JUPITER_POLAR_KM,
  MARS_RADIUS_KM,
  MERCURY_RADIUS_KM,
  NEPTUNE_EQUATOR_KM,
  NEPTUNE_POLAR_KM,
  PLUTO_RADIUS_KM,
  SATURN_EQUATOR_KM,
  SATURN_POLAR_KM,
  URANUS_EQUATOR_KM,
  URANUS_POLAR_KM,
  VENUS_RADIUS_KM,
} from "../constants.js";
import {
  constellationFacts,
  fromLatitude,
  highestAtMidnight,
  HOROSCOPE,
  sunInConstellation,
} from "../constellations.js";
import { deepTimeNote, howToSee } from "../deepsky.js";
import { DIONE_FACTS } from "../dione.js";
import { lunarEclipsesFrom, nextTotalSolarEclipse, solarEclipsesFrom } from "../eclipses.js";
import { ENCELADUS_FACTS } from "../enceladus.js";
import { EUROPA_FACTS } from "../europa.js";
import { GANYMEDE_FACTS } from "../ganymede.js";
import { IAPETUS_FACTS } from "../iapetus.js";
import { IO_FACTS } from "../io.js";
import {
  JUPITER_APHELION_MKM,
  JUPITER_DAY_DAYS,
  JUPITER_FACTS,
  JUPITER_PERIHELION_MKM,
  JUPITER_SPIN_DAYS,
  JUPITER_YEAR_DAYS,
  jupiterBand,
  jupiterDepthText,
} from "../jupiter.js";
import { describeSky } from "../lightpollution.js";
import {
  earthFrom,
  earthshineLux,
  formatMoonLatLon,
  LUNAR_DAY_DAYS,
  luxToMag,
  moonDistanceKm,
  subEarthPoint,
  towardsBody,
  towardsEarth,
  towardsSky,
} from "../lunar.js";
import {
  MARS_APHELION_MKM,
  MARS_DAY_DAYS,
  MARS_GROUND,
  MARS_PERIHELION_MKM,
  MARS_SPIN_DAYS,
  MARS_YEAR_DAYS,
} from "../mars.js";
import { MARS_MOON_FACTS } from "../marsmoons.js";
import {
  MERCURY_APHELION_MKM,
  MERCURY_DAY_DAYS,
  MERCURY_PERIHELION_MKM,
  MERCURY_SPIN_DAYS,
  MERCURY_YEAR_DAYS,
} from "../mercury.js";
import { MIMAS_FACTS } from "../mimas.js";
import {
  NEPTUNE_APHELION_MKM,
  NEPTUNE_DAY_DAYS,
  NEPTUNE_FACTS,
  NEPTUNE_PERIHELION_MKM,
  NEPTUNE_SPIN_DAYS,
  NEPTUNE_YEAR_DAYS,
  neptuneBand,
  neptuneDepthText,
} from "../neptune.js";
import { PLACES } from "../places.js";
import {
  PLUTO_APHELION_MKM,
  PLUTO_DAY_DAYS,
  PLUTO_FACTS,
  PLUTO_PERIHELION_MKM,
  PLUTO_SPIN_DAYS,
  PLUTO_YEAR_DAYS,
} from "../pluto.js";
import { headingWord, loadedRegions, loadRegions, regionAt, regionText } from "../regions.js";
import { RHEA_FACTS } from "../rhea.js";
import { RING_SYSTEMS } from "../rings.js";
import {
  ECLIPSE_SEEN,
  fromTheMoon,
  fromThePlanet,
  glare,
  moonEventsBetween,
  MOONS_OF,
  moonsOf,
  moonTowards,
  nextMoonEvents,
  orbitTilt,
  ringsIn,
  SATELLITES,
} from "../satellites.js";
import {
  SATURN_APHELION_MKM,
  SATURN_DAY_DAYS,
  SATURN_FACTS,
  SATURN_PERIHELION_MKM,
  SATURN_SPIN_DAYS,
  SATURN_YEAR_DAYS,
  saturnBand,
  saturnDepthText,
} from "../saturn.js";
import { seasonAt } from "../season.js";
import { distanceOn, formatLatLon, riseSetOn, towardsFrom } from "../sites.js";
import { bodyPosition, distanceAU, LIGHT_SPEED_KM_S, LIGHT_YEAR_AU, LIGHT_YEAR_KM, starPosition } from "../space.js";
import {
  groundTrack,
  heightKm,
  KNOWN_FOR_DAYS,
  nextPasses,
  SPACECRAFT,
  sunlitAllRound,
  theName,
} from "../spacecraft.js";
import { poleNearness, starFacts, starLuminosity, starTemperature } from "../stars.js";
import { overSun, SUN_FACTS, SUN_STOPS, sunHeightNote, sunHeightText } from "../sun.js";
import { skylineAt, spansAboveSkyline } from "../terrain.js";
import { TETHYS_FACTS } from "../tethys.js";
import {
  dateSpanParts,
  formatDateTime,
  formatDateTimeFrom,
  formatDuration,
  formatShortDate,
  formatTime,
  formatYearDate,
  startOfLocalDay,
} from "../timezone.js";
import { TITAN_FACTS } from "../titan.js";
import { planTonight } from "../tonight.js";
import { TRITON_FACTS } from "../triton.js";
import {
  URANUS_APHELION_MKM,
  URANUS_DAY_DAYS,
  URANUS_FACTS,
  URANUS_PERIHELION_MKM,
  URANUS_SPIN_DAYS,
  URANUS_YEAR_DAYS,
  uranusBand,
  uranusDepthText,
} from "../uranus.js";
import { URANUS_MOON_FACTS } from "../uranusmoons.js";
import { VENUS_DAY_DAYS, VENUS_GROUND, VENUS_SPIN_DAYS, VENUS_YEAR_DAYS } from "../venus.js";
import { isPlanetWorld, planetAbove, theWorld, WORLDS } from "../worlds.js";

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\u0022": "&quot;" };
const esc = (s) => String(s).replace(/[&<>\u0022]/g, (c) => ENTITIES[c]);

// Back to what you looked at before (or the overview): top left, as in most apps.
const backButton = (to) => {
  const label = esc(`Back to ${to ?? "overview"}`);
  return `<button class="icon-btn small info-back" data-action="clear" aria-label="${label}" title="${label}">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg></button>`;
};
// Straight back to the overview, from a long trail (when the back arrow wouldn't go there itself).
const OVERVIEW_BUTTON = `<button class="icon-btn small info-overview" data-action="overview" aria-label="Back to the overview" title="Back to the overview">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/></svg></button>`;
const goButton = (text, title = "", disabled = false) =>
  `<button class='chip small' data-action=go${disabled ? " disabled" : ""}${title ? ` title='${title.replace(/'/g, "’")}'` : ""}>${text}</button>`;

const firstUpper = (t) => t[0].toUpperCase() + t.slice(1);
/**
 * The sky seen from where you really are, for distances, sizes and brightness:
 * up above, `here` (the panel's `sky` is from your spot on the ground, for
 * what's up and when it rises).
 */
const fromYou = (s) => s.here ?? s.sky;

/**
 * Why you can't go to the spacecraft `def` at `ms` (its `orbit` may not have come
 * in), for Go there's greyed-out button: where it is then isn't known. Dates are
 * as at `loc`. Null if nothing's in the way.
 */
export function cantRideWhy(def, orbit, ms, loc) {
  const date = (t) => formatYearDate(t, loc);
  if (ms < def.launched) return `${firstUpper(theName(def))} wasn’t launched until ${date(def.launched)}.`;
  if (!orbit)
    return def.far
      ? "Its path hasn’t loaded yet."
      : "Its orbit hasn’t come in yet. It’s fetched from CelesTrak, so the first time it needs a connection.";
  if (orbit.path) {
    if (ms > orbit.to) return `Its planned path only runs to ${date(orbit.to)}.`;
    // (In its first hour, still climbing away from the rocket: Horizons' path starts after that.)
    if (ms < orbit.from)
      return `Where it was isn’t known until ${formatDateTime(orbit.from, loc)}, just after its launch.`;
    return null;
  }
  const days = KNOWN_FOR_DAYS * 86400000;
  if (ms > orbit.epochMs + days)
    return `Where ${theName(def)} is on ${date(ms)} isn’t known yet: its orbit was measured on ${date(orbit.epochMs)}.`;
  if (ms < orbit.epochMs - days)
    return `Where ${theName(def)} was on ${date(ms)} isn’t known here: its orbit was measured on ${date(orbit.epochMs)}, and is only trusted for ${KNOWN_FOR_DAYS} days either side.`;
  return null;
}
const FEATURE_KIND = {
  peak: "Mountain",
  city: "City",
  town: "Town",
  village: "Village",
  lighthouse: "Lighthouse",
  observatory: "Observatory",
  tower: "Tower",
  mast: "Mast",
};
const OUT_OF_SIGHT = "Out of sight from here: below the horizon, or behind the hills";
/** Why you can't look at it, when it's not the land in the way (see hiddenBy in main.js). */
const hiddenWhy = (s) =>
  s.hiddenBy === "clouds"
    ? "Hidden by the clouds, which hide the whole sky from here"
    : s.hiddenBy === "world"
      ? `Behind ${theWorld(s.standingOn)} from here`
      : null;
const WAYS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const NO_PLANETS = "<p class=note>None above the horizon right now.</p>";
const STARS_TIP =
  "<p class=note>Turn off the <strong>Atmosphere</strong> layer to see the stars and planets that are up there right now.</p>";

const YEAR_MS = 365.25 * 86400000;
// What a full Moon gives on the Earth (magnitude −12.7), in lux.
const FULL_MOON_LUX = 10 ** (-0.4 * (-12.7 + 14.18));
/** A number rounded to `digits` significant figures, with English separators like the rest of the panel. */
const sig = (v, digits) => Number(v.toPrecision(digits)).toLocaleString("en-GB", { maximumFractionDigits: 1 });
const year = (y) => (y > 0 ? String(y) : `${1 - y} BCE`);

/**
 * How far away a star is, from where you're standing, as rows for the info
 * panel and a short form for lists. Parallaxes get less certain with distance,
 * so the wording does too.
 */
export function starDistance(s, star) {
  const pos = starPosition(star);
  if (!pos) {
    const why = star.plx == null ? "Not measured" : "Too far to measure";
    return { rows: `<dt>Distance</dt><dd>${why}</dd>`, short: "" };
  }
  const ly = distanceAU(pos, bodyPosition(s.standingOn, s.ms)) / LIGHT_YEAR_AU;
  const trillionKm = (lightYears, digits) => sig((lightYears * LIGHT_YEAR_KM) / 1e12, digits);
  const now = 1970 + s.ms / YEAR_MS;

  // Laid out like the Sun's: the distance, then how long its light takes. A
  // light-year is how far light goes in a year, so the years are light-years.
  if (pos.relError > 0.25) {
    // Too uncertain for one number: give the range the parallax allows.
    const near = (ly * star.plx) / (star.plx + star.ePlx);
    const far = star.plx > star.ePlx ? (ly * star.plx) / (star.plx - star.ePlx) : Infinity;
    const range = (f) => (Number.isFinite(far) ? `between ${f(near)} and ${f(far)}` : `more than ${f(near)}`);
    return {
      rows: `<dt>Distance</dt><dd>${range((v) => trillionKm(v, 2))} trillion km (hard to measure)</dd>
        <dt>Light travel time</dt><dd>${range((v) => sig(v, 2))} years</dd>`,
      short: "",
    };
  }

  const about = pos.relError > 0.1 ? "about " : "";
  const digits = about ? 2 : ly < 10 ? 2 : 3;
  const left = Math.round(now - ly);
  return {
    rows: `<dt>Distance</dt><dd>${about}${trillionKm(ly, digits)} trillion km</dd>
      <dt>Light travel time</dt><dd>${about}${sig(ly, digits)} years</dd>
      <dt>Light you see left</dt><dd>${about ? "around" : "in"} ${year(left)}</dd>`,
    short: `${about ? "~" : ""}${sig(ly, digits)} ly`,
    left,
    about: !!about,
    ly,
  };
}

// Things that happened, to set a star's light against: [year, what happened].
const HISTORY = [
  [-9700, "the end of the last ice age"],
  [-2560, "the Great Pyramid was built"],
  [-776, "the first Olympic Games"],
  [79, "Vesuvius buried Pompeii"],
  [1066, "the Normans took England"],
  [1492, "Columbus sailed to America"],
  [1610, "Galileo first turned a telescope on the sky"],
  [1687, "Newton explained gravity"],
  [1781, "William Herschel found Uranus"],
  [1903, "the Wright brothers first flew"],
  [1969, "people first walked on the Moon"],
  [1990, "the Hubble Space Telescope was launched"],
  [2021, "the James Webb Space Telescope was launched"],
];

/** "It set off 14 years before Columbus sailed to America." For light that left in `left`. */
export function lightLeftNote(left, about) {
  const [y, what] = HISTORY.reduce((a, b) => (Math.abs(b[0] - left) < Math.abs(a[0] - left) ? b : a));
  // (A distance known only roughly gives a rough gap: to two figures.)
  const exact = Math.abs(left - y);
  const gap = about && exact >= 10 ? Number(exact.toPrecision(2)) : exact;
  const years = (n) => `${n.toLocaleString("en-GB")} year${n === 1 ? "" : "s"}`;
  const when =
    gap === 0 ? `the year ${what}` : `${about ? "about " : ""}${years(gap)} ${left < y ? "before" : "after"} ${what}`;
  return `The light you’re seeing set off ${when}.`;
}

export function phaseName(angle) {
  const names = [
    "New Moon",
    "Waxing crescent",
    "First quarter",
    "Waxing gibbous",
    "Full Moon",
    "Waning gibbous",
    "Last quarter",
    "Waning crescent",
  ];
  return names[Math.round((((angle % 360) + 360) % 360) / 45) % 8];
}

/**
 * Small SVG of the Moon's phase. With `litAngle` (see astro.js) it's turned the way
 * it looks in the sky right now; without, as usually drawn for this hemisphere.
 */
export function phaseIcon(angle, southern, litAngle) {
  const r = 20;
  const a = (angle * Math.PI) / 180;
  const rx = Math.abs(Math.cos(a)) * r;
  const waxing = angle < 180;
  const gibbous = Math.cos(a) < 0;
  const flip = waxing !== !southern; // lit side on the right when waxing (north)
  // The path is drawn lit on the right; SVG turns clockwise, the sky angle anticlockwise.
  const transform = litAngle == null ? `scale(${flip ? -1 : 1},1)` : `rotate(${-Math.round(litAngle)})`;
  const d = `M0,${-r}A${r},${r} 0 0 1 0,${r}A${rx.toFixed(2)},${r} 0 0 ${gibbous ? 1 : 0} 0,${-r}Z`;
  return `<svg class="phase-icon" viewBox="-22 -22 44 44" aria-hidden="true">
    <circle r="${r}" fill="#1b2133"/>
    <path d="${d}" fill="#f1ecdf" transform="${transform}"/>
  </svg>`;
}

/**
 * Turn mentions in a note's HTML into links: of the things in `targets` ([{ name,
 * type, id }], the first of any name winning; longer names tried first), each only
 * the first time it's mentioned. `self`
 * ({ type, id }) isn't linked to itself. Text already inside a button is left as it is.
 * A target with no `type` is a name to leave alone: a place on a world, say, so "Vega 2"
 * (the lander) isn't taken for the star Vega and a 2.
 */
export function linkMentions(html, targets, self = null) {
  // (The first of any name wins.)
  const byName = new Map();
  for (const t of targets) if (!byName.has(t.name)) byName.set(t.name, t);
  const names = [...byName.keys()]
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // (With any possessive after it, to keep on the same line.)
  const re = new RegExp(String.raw`(?<![\p{L}\d])(${names.join("|")})(?![\p{L}\d])([’']s?(?![\p{L}\d]))?`, "gu");
  const linked = new Set(); // (each thing only once)
  let inButton = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith("<")) {
        if (/^<button\b/.test(part)) inButton++;
        else if (/^<\/button>/.test(part)) inButton = Math.max(0, inButton - 1);
        return part;
      }
      if (inButton) return part;
      return part.replace(re, (m, name, possessive = "") => {
        const t = byName.get(name);
        if (!t.type) return m;
        const key = `${t.type}:${t.id}`;
        if (linked.has(key) || (self && t.type === self.type && String(t.id) === String(self.id))) return m;
        linked.add(key);
        const button = `<button class="jump" data-select="${t.type}" data-id="${esc(String(t.id))}" title="Look at ${esc(name)}">${name}</button>`;
        return possessive ? `<span class="nowrap">${button}${possessive}</span>` : button;
      });
    })
    .join("");
}

/**
 * A day's stretches of time ([[start, end], …] in ms, within dayStart to dayEnd) as
 * { from, to }, with null for one that runs on past either end of the day. One that's
 * there at both ends is one stretch carrying on past midnight, so it reads as one, last:
 * { from: its start this evening, to: its end this morning } ("22.43 – 14.17", not "until
 * 14.17, from 22.43").
 */
export function daySpans(spans, dayStart, dayEnd) {
  const out = spans.map(([a, b]) => ({ from: a <= dayStart ? null : a, to: b >= dayEnd ? null : b }));
  if (out.length >= 2 && out[0].from == null && out.at(-1).to == null) {
    const morning = out.shift();
    out.at(-1).to = morning.to;
  }
  return out;
}

/**
 * Whether Venus's clouds hide the sky: in or under them (`where`: "above", "in" or
 * "below", or null off Venus), unless Atmosphere's turned off (`atmosphere` false),
 * which clears them away.
 */
export const cloudsHide = (where, atmosphere = true) => atmosphere && (where === "in" || where === "below");

/** head, body and foot: the panel's top (which stays put), middle (which scrolls) and bottom. */
export function createInfo({
  head: headEl,
  body: bodyEl,
  foot: footEl,
  getState,
  onLook,
  onUnfollow,
  onClear,
  onOverview,
  onSelect,
  onGo,
  onEclipse,
  onWhen,
  placeName,
  catalog,
}) {
  const cache = new Map();
  const last = { head: "", body: "", foot: "" };
  let lastBuild = 0;

  function cached(key, fn) {
    if (!cache.has(key)) {
      if (cache.size > 64) cache.clear();
      cache.set(key, fn());
    }
    return cache.get(key);
  }

  /** A time to jump to, looking at something: the clock goes there, and the view turns to it. */
  const whenButton = (type, id, ms, loc, name, text = formatTime(ms, loc), title = `Go to ${text}`) =>
    `<button class="jump" data-select="${type}" data-id="${esc(id ?? "")}" data-when="${ms}" title="${title} and look at ${esc(name)}">${text}</button>`;
  /**
   * The same for an astronomy-engine time (or an event holding one), looking at `what`
   * ({ type, id, name }); "—" for none.
   */
  const at = (d, loc, what) =>
    d ? whenButton(what.type, what.id, (d.date ?? d.time.date).getTime(), loc, what.name) : "—";
  /**
   * From one date to another, each a button to go to it, looking at `what`: [from, to]
   * (see dateSpanParts).
   */
  const spanButtons = (what, from, to, loc, now) =>
    dateSpanParts(from, to, loc, now).map((text, i) => {
      const t = i ? to : from;
      return whenButton(what.type, what.id, t, loc, what.name, text, `Go to ${formatDateTimeFrom(t, loc, now)}`);
    });
  const SUN = { type: "sun", name: "the Sun" };
  const MOON = { type: "moon", name: "the Moon" };
  const EARTH = { type: "earth", name: "the Earth" };

  // ---------------------------------------------------------------- On the Moon (and Mercury)
  // Standing on the Moon, everything rises and sets about once a month, as it
  // turns, so the times come with their dates; on Mercury, a day lasts half a
  // year. They're in your home time zone, like the clock.

  const onMoon = (s) => s.standingOn === "moon";
  /** On any world but the Earth. */
  const offEarth = (s) => s.standingOn !== "earth";
  /** On a planet (Mercury, Venus, Mars, Jupiter), or one of Mars's moons: the Earth's one of the lights in its sky. */
  const onPlanet = (s) => isPlanetWorld(s.standingOn);
  /** The world you could stand on, for a planet's id ("Mercury"), if any. */
  const worldOf = (id) => Object.keys(WORLDS).find((w) => WORLDS[w].planet === id) ?? null;
  const an = (word) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;
  /** Which way a body is, from where you stand: out among the planets, its light takes minutes to come. */
  const towardsOf = (s, body) => (onPlanet(s) ? towardsFrom(body) : towardsBody(body));
  // How far ahead to look for rises and sets, and how often: a month on the Moon,
  // half a year on Mercury (where the Sun takes 176 days to go round), looking back a few
  // weeks there too, for the Sun standing still now.
  // (On Venus, the Sun takes 117 days; on Mars, about a day, as at home.)
  const SEARCH = {
    moon: { days: 30, stepHours: 3 },
    mercury: { days: 180, stepHours: 12, backDays: 20 },
    venus: { days: 120, stepHours: 12 },
    mars: { days: 3, stepHours: 1 },
    // (Phobos turns once in under eight hours, Deimos in 30.)
    phobos: { days: 0.5, stepHours: 0.04 },
    deimos: { days: 2, stepHours: 0.15 },
    // (Jupiter turns in under ten hours, Saturn in under eleven, Uranus in 17, Neptune in 16.)
    jupiter: { days: 1, stepHours: 0.1 },
    saturn: { days: 1, stepHours: 0.1 },
    uranus: { days: 1.5, stepHours: 0.1 },
    neptune: { days: 1.5, stepHours: 0.1 },
    // (Io turns once in 42 hours.)
    io: { days: 2, stepHours: 0.1 },
    // (Europa in three and a half days, Ganymede in a week, Callisto in 17 days.)
    europa: { days: 4, stepHours: 0.2 },
    ganymede: { days: 8, stepHours: 0.4 },
    callisto: { days: 18, stepHours: 1 },
    // (Saturn's: Mimas turns once in under a day, Titan in 16 days, Iapetus in 80.)
    mimas: { days: 1, stepHours: 0.05 },
    enceladus: { days: 1.5, stepHours: 0.08 },
    tethys: { days: 2, stepHours: 0.1 },
    dione: { days: 3, stepHours: 0.15 },
    rhea: { days: 5, stepHours: 0.25 },
    titan: { days: 17, stepHours: 1 },
    iapetus: { days: 82, stepHours: 4 },
    // (Uranus's: Miranda turns once in 34 hours, Oberon in 13 and a half days. For decades
    // at a time, though, the Sun doesn't rise or set over most of them: see `dayNote` in uranusMoon.)
    miranda: { days: 1.5, stepHours: 0.08 },
    ariel: { days: 3, stepHours: 0.15 },
    umbriel: { days: 4.5, stepHours: 0.25 },
    titania: { days: 9, stepHours: 0.5 },
    oberon: { days: 14, stepHours: 0.75 },
    // (Triton's: five days 21 hours. In 2026 the Sun doesn't rise or set over the far north or south.)
    triton: { days: 6.5, stepHours: 0.3 },
    // (Pluto's and Charon's: six days nine hours. Until 2109 the Sun doesn't rise or set over
    // the far north or south.)
    pluto: { days: 7, stepHours: 0.3 },
    charon: { days: 7, stepHours: 0.3 },
  };
  // Mars's moons, from Mars: Phobos is up for about four hours at a time, twice a day;
  // Deimos for two and a half days, then down for as long.
  // From Jupiter, its moons rise every 10 to 13 hours, as it turns under them (Amalthea, the
  // nearest, going round nearly as fast as it turns, every two and a half days); from
  // Saturn, every 11 to 16 hours; from Uranus, every 18 to 35 hours; from Neptune, Triton
  // every 14 and a half. (From Pluto, Charon never rises or sets: see STILL_MOONS.)
  const MOON_SEARCH = { Phobos: { days: 1, stepHours: 0.25 }, Deimos: { days: 6, stepHours: 1 } };
  const GIANT_MOON_SEARCH = { days: 3.5, stepHours: 0.1 };
  // And each from the other: one rises about every 10 hours. From Io, the others rise
  // every 16 hours (Amalthea, going round faster) to three and a half days (Europa);
  // from Europa, up to every seven days (Ganymede); from Ganymede and Callisto, up to
  // every twelve and a half days (each other). Keyed by the world you're on.
  const SIBLING_SEARCH = {
    phobos: { days: 1, stepHours: 0.05 },
    deimos: { days: 1, stepHours: 0.05 },
    io: { days: 4, stepHours: 0.1 },
    europa: { days: 8, stepHours: 0.2 },
    ganymede: { days: 14, stepHours: 0.3 },
    callisto: { days: 14, stepHours: 0.3 },
    // (Saturn's: from Mimas, Enceladus rises every three days; from Tethys and Dione, each
    // other or Rhea about every week; from Titan and Iapetus, each other every 20 days.)
    mimas: { days: 3.5, stepHours: 0.05 },
    enceladus: { days: 5.5, stepHours: 0.08 },
    tethys: { days: 6.5, stepHours: 0.1 },
    dione: { days: 7.5, stepHours: 0.15 },
    rhea: { days: 7.5, stepHours: 0.2 },
    titan: { days: 21, stepHours: 0.5 },
    iapetus: { days: 21, stepHours: 0.5 },
    // (Uranus's: from Miranda, Ariel rises every three days; from Ariel and Umbriel, each
    // other every six and a half days; from Titania and Oberon, each other every 25 days.)
    miranda: { days: 3.5, stepHours: 0.05 },
    ariel: { days: 7, stepHours: 0.1 },
    umbriel: { days: 8.5, stepHours: 0.15 },
    titania: { days: 26, stepHours: 0.5 },
    oberon: { days: 26, stepHours: 0.5 },
  };
  /** Where you are in Jupiter, Saturn, Uranus or Neptune: "60 km above the clouds", "150 km below the clouds", "At the core". */
  const depthText = (s, world = s.standingOn) => GIANT[world].depthText(s.heightKm ?? 0);
  /** The planet you're on, or whose moon you're on: "Mars", "Jupiter" (or null). */
  const planetOf = (s) => WORLDS[s.standingOn].planet ?? WORLDS[s.standingOn].orbits ?? null;
  /** The world you'd stand on, for one of the planets' moons ("Phobos" → "phobos"), if you can. */
  const worldOfMoon = (id) => Object.keys(WORLDS).find((w) => WORLDS[w].satellite === id) ?? null;
  /** The world you're on, by name: "Mercury", "Venus". */
  const worldName = (s) => WORLDS[s.standingOn].name;
  const clouded = (s) => cloudsHide(s.clouds, s.atmosphere);
  /** What wraps the world you're on: "clouds" (Venus, Jupiter, Saturn, Uranus, Neptune), or "haze" (Titan). */
  const cloudWord = (s) => WORLDS[s.standingOn].clouds?.word ?? "clouds";
  /** A note that it can't be seen from here, for anything in the sky, in or under Venus's clouds (or Titan's haze). */
  const behindClouds = (s, what = "it") =>
    clouded(s)
      ? `<p class="note">You can’t see ${what} from ${s.clouds === "in" ? "in" : "under"} the ${cloudWord(s)}, which ${cloudWord(s) === "haze" ? "hides" : "hide"} the whole sky: its place is marked all the same. ${s.clouds === "in" ? `Go up above ${cloudWord(s) === "haze" ? "it" : "them"}` : `Rise above the ${cloudWord(s)}`} to see it, or turn off Atmosphere in the layers.</p>`
      : "";
  const RADIUS_KM = { sun: SUN_RADIUS_KM, earth: EARTH_RADIUS_KM, moon: MOON_RADIUS_KM };

  /**
   * Rises, highest and sets, seen from your place on the world you're on. `key` names
   * the thing. A month's search is slow, so each answer is kept until the first of its
   * times has gone by (or a day has), however fast the clock runs.
   */
  const moonTimes = new Map();
  /** When something rises, is highest and sets from where you stand on the world you're on (see riseSetOn). */
  function timesOn(s, key, towards, search = SEARCH[s.standingOn]) {
    const { spot, ms } = s;
    const id = `${s.standingOn}|${key}|${spot.lat.toFixed(2)}|${spot.lon.toFixed(2)}`;
    let kept = moonTimes.get(id);
    if (!kept || ms < kept.from || ms >= kept.until) {
      // (Up when its top edge is: the Sun, the Earth and the Moon are discs.)
      const radiusKm = RADIUS_KM[key] ?? 0;
      const found = riseSetOn(s.standingOn, spot, towards, ms, { ...search, radiusKm });
      const until = Math.min(
        ms + DAY,
        ...[found.rise, found.set, found.highest.ms, found.still?.from, found.still?.to].filter(
          (v) => v != null && v > ms
        )
      );
      if (moonTimes.size > 64) moonTimes.clear();
      kept = { from: ms, until, rs: found };
      moonTimes.set(id, kept);
    }
    return kept.rs;
  }
  function moonRows(s, key, towards, what, search) {
    if (s.standingOn === "sun") return ""; // (no ground there to rise or set over)
    const { ms, loc } = s;
    const rs = timesOn(s, key, towards, search);
    const t = (v) =>
      v == null ? "—" : whenButton(what.type, what.id, v, loc, what.name, formatDateTimeFrom(v, loc, ms));
    let highest = `<dt>Highest</dt><dd>${t(rs.highest.ms)} · ${Math.round(rs.highest.alt)}°</dd>`;
    // (On Mercury, the Sun can stop for a couple of weeks: from when it gets to the patch of
    // sky it loops over to when it leaves it, each a button. In order with the highest.)
    const still = rs.still;
    if (still) {
      // (Going on now: until when.)
      const span =
        still.from <= ms
          ? `Now, until ${spanButtons(what, still.from, still.to, loc, ms)[1]}`
          : spanButtons(what, still.from, still.to, loc, ms).join(" – ");
      const where = still.alt > 89 ? "overhead" : `${Math.round(still.alt)}° up, ${compassPoint(still.az)}`;
      const row = `<dt>Stands still</dt><dd>${span} · ${where}</dd>`;
      highest = still.ms < rs.highest.ms ? row + highest : highest + row;
    }
    if (rs.always === "up") return `<dt>Rise / set</dt><dd>Never sets here</dd>${highest}`;
    if (rs.always === "down") return "<dt>Rise / set</dt><dd>Never rises here</dd>";
    return `<dt>Rises</dt><dd>${t(rs.rise)}</dd>${highest}<dt>Sets</dt><dd>${t(rs.set)}</dd>`;
  }

  /** Light from the Earth now, where you are (on a surface facing it). */
  const earthNow = (s) => cached(`earth|${s.ms}`, () => earthFrom(s.youAU, s.ms));

  /** "Full", "a thin crescent"…: the Earth's phase from how much of it is lit. */
  function earthPhaseName(lit) {
    if (lit > 0.97) return "Full Earth";
    if (lit > 0.6) return "Gibbous";
    if (lit > 0.4) return "Half lit";
    if (lit > 0.05) return "Crescent";
    return "New Earth: its night side faces you";
  }

  function sunOnMoon(s, full) {
    const sun = s.sky.sun;
    const covered = 1 - sun.visibleFraction;
    const eclipseRow =
      covered > 0 && sun.alt > -1
        ? `<dt>Eclipse</dt><dd>${covered >= 0.9999 ? "The Earth covers it all!" : `${(covered * 100).toFixed(0)}% covered by the Earth`}</dd>`
        : "";
    let html = `<dl>${position(sun, null)}${eclipseRow}${moonRows(s, "sun", towardsBody(Body.Sun), SUN)}</dl>`;
    if (!full) return html;
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((fromYou(s).sun.dist * AU_KM) / 1e6).toFixed(2)} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((fromYou(s).sun.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Size</dt><dd>${sig(SUN_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(fromYou(s).sun.angularRadius * 2 * R2D * 60).toFixed(1)}′</dd>
      <dt>A day here</dt><dd>${LUNAR_DAY_DAYS} Earth days, sunrise to sunrise</dd>
    </dl>
    <p class="note">A day on the Moon lasts a month: about two weeks of sunshine, then two weeks of night. With no air to scatter its light, the sky stays black all day, and the Sun is a hard white disc with no glow round it. The rocks reach over 100 °C at noon, and fall to −170 °C before dawn.</p></div>`;
    return html;
  }

  /** The Earth, from the Moon: where it hangs, its phase, and how far home is. */
  function earthOnMoon(s, full) {
    const earth = s.sky.earth;
    const e = earthNow(s);
    const lux = earthshineLux(e);
    const ratio = lux / FULL_MOON_LUX;
    let html = `<dl>${position(earth, null)}
      <dt>Phase</dt><dd>${earthPhaseName(e.lit)} · ${(e.lit * 100).toFixed(0)}% lit</dd>
      ${moonRows(s, "earth", towardsEarth, EARTH)}</dl>`;
    if (!full) return html;
    const km = Math.round(e.km).toLocaleString("en-GB");
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${km} km</dd>
      <dt>Light travel time</dt><dd>${(e.km / LIGHT_SPEED_KM_S).toFixed(2)} s</dd>
      <dt>Across the sky</dt><dd>${(earth.angularRadius * 2 * R2D).toFixed(1)}° · nearly four times the Moon’s width from home</dd>
      <dt>Brightness</dt><dd>mag ${luxToMag(lux).toFixed(1)}</dd>
      ${ratio > 0.5 ? `<dt>Lights the ground</dt><dd>${ratio > 1.5 ? `about ${sig(ratio, 2)} times` : "about"} as brightly as a full Moon lights the Earth</dd>` : ""}
      <dt>Home</dt><dd>${esc(s.loc.name)}</dd>
    </dl>
    <p class="note">From the side of the Moon that faces it, the Earth hangs in much the same place in the sky all month, only wobbling a little as the Moon rocks to and fro (libration), while the Sun and stars go slowly round. And it turns: watch for a day and you’ll see the whole of it go by.</p>
    <p class="note">Its phases go the opposite way to the Moon’s: when it’s a new Moon back home, the Earth is full here, and lights the lunar night far more brightly than a full Moon lights ours.</p></div>`;
    return html;
  }

  /**
   * Why the place you're at (or near, or in) is on the map: its story. With its name,
   * when you're only near it, or in a sea that isn't what you're called after.
   */
  function siteNote(s, spot = s.spot) {
    const at = PLACES[s.standingOn].siteAt(spot.lat, spot.lon);
    if (!at?.site.note) return "";
    const label = at.near || at.site.name !== spot.name ? `<strong>${esc(at.site.name)}:</strong> ` : "";
    return `<p class="note">${label}${at.site.note}</p>`;
  }

  /** The Moon itself, while you're standing on it. */
  function moonUnderfoot(s) {
    const { spot, sky } = s;
    const under = subEarthPoint(s.ms);
    const fromMiddle = moonDistanceKm(spot, { lat: 0, lon: 0 });
    const side =
      moonDistanceKm(spot, under) < (Math.PI / 2) * MOON_RADIUS_KM
        ? "on the near side, facing the Earth"
        : "on the far side";
    return `<dl>
        <dt>You’re at</dt><dd>${esc(spot.name)}</dd>
        <dt>Latitude, longitude</dt><dd>${formatMoonLatLon(spot.lat, spot.lon)}</dd>
        <dt>Here it’s</dt><dd>${sunUp(sky) ? "Day" : "Night"} · ${side}</dd>
        <dt>From the middle</dt><dd>${sig(fromMiddle, 3)} km from 0° N 0° E</dd>
      </dl>
      ${siteNote(s)}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${sig(MOON_RADIUS_KM * 2, 4)} km across, about a quarter of the Earth</dd>
        <dt>Gravity</dt><dd>A sixth of the Earth’s</dd>
        <dt>Air</dt><dd>None to speak of</dd>
        <dt>Turns once in</dt><dd>27.3 days, the same as it takes to go round the Earth</dd>
      </dl>
      <p class="note">With no air there’s no weather and no wind, no blue sky and no twilight: the stars don’t twinkle, and footprints last for millions of years.</p></div>`;
  }

  /** The overview, standing on the Moon. */
  function moonOverview(s) {
    const { sky, spot } = s;
    const visible = sky.planets
      .filter((p) => p.alt > 0 && p.mag < 6)
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    return {
      head: `<div class="info-heading"><h3>${esc(spot.name)}</h3><p class="kind">On the Moon · ${sunUp(sky) ? "day" : "night"}</p></div>`,
      body: `${siteNote(s)}
      <div class="section"><h4><button class="jump" data-select="earth" title="Look at the Earth">Earth</button></h4>${earthOnMoon(s, false)}</div>
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunOnMoon(s, false)}</div>
      <div class="section"><h4>Planets up now</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      ${moonEclipses(s)}
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to choose somewhere else on the Moon, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  /** Eclipses, from the Moon: the Earth covering the Sun (a lunar eclipse back home), and the Moon's shadow on the Earth. */
  function moonEclipses(s) {
    const { ms, loc } = s;
    const day = Math.floor(ms / DAY);
    const e = cached(`mooneclipses|${day}`, () => ({
      lunar: A.SearchLunarEclipse(new Date(ms)),
      solar: A.SearchGlobalSolarEclipse(new Date(ms)),
    }));
    const lunar = e.lunar.peak.date.getTime();
    const solar = e.solar.peak.date.getTime();
    const title = (t) => `Go to ${formatDateTime(t, loc)}, when it’s at its greatest`;
    return `<div class="section"><h4>Next eclipses</h4><dl>
      <dt>${eclipseButton("moon", "The Earth in front of the Sun", lunar, title(lunar))}</dt><dd>${formatYearDate(lunar, loc)} · ${an(e.lunar.kind)} lunar eclipse at home</dd>
      <dt>${eclipseButton("sun", "The Moon’s shadow on the Earth", solar, title(solar))}</dt><dd>${formatYearDate(solar, loc)} · ${an(e.solar.kind)} solar eclipse at home</dd>
    </dl></div>`;
  }

  function riseSet(body, obs, start) {
    const d0 = new Date(start);
    return {
      rise: A.SearchRiseSet(body, obs, +1, d0, 1),
      set: A.SearchRiseSet(body, obs, -1, d0, 1),
      transit: A.SearchHourAngle(body, obs, 0, d0, +1),
    };
  }

  /** Is any of the Sun up (its top edge, as sunrise and sunset go)? */
  const sunUp = (sky) => partlyUp(sky.sun);
  const partlyUp = (obj) => obj.alt + (obj.angularRadius ?? 0) * R2D > 0;

  let overTheSun = false; // (set in build: over the Sun, there's no horizon)
  function position(obj, skyline) {
    if (overTheSun) return "";
    // (A disc with its middle below the horizon and its top above it: rising or setting.)
    let where = obj.alt >= 0 ? "up" : partlyUp(obj) ? "partly up" : "below horizon";
    if (obj.alt >= 0 && skyline && obj.alt < skylineAt(skyline, obj.az)) where = "up, behind the mountains";
    return `<dt>Now</dt><dd>${obj.alt.toFixed(1)}° ${where}, ${compassPoint(obj.az)} (${obj.az.toFixed(0)}°)</dd>`;
  }

  /** When the body is actually in sight over the hills today (only if they hide it a while). */
  function skylineRow(body, s, start, radiusDeg, what) {
    const { sky, loc, skyline } = s;
    if (!skyline) return "";
    const r = cached(`skyline|${body}|${start}|${skyline.key}`, () =>
      spansAboveSkyline(body, sky.obs, start, skyline, radiusDeg)
    );
    if (r.hiddenMinutes < 4) return "";
    const tm = (ms) => whenButton(what.type, what.id, ms, loc, what.name);
    const span = ({ from, to }) =>
      from == null && to == null
        ? "All day"
        : from == null
          ? `until ${tm(to)}`
          : to == null
            ? `from ${tm(from)}`
            : `${tm(from)} – ${tm(to)}`;
    const parts = daySpans(r.spans, start, r.endMs).map(span);
    const text = parts.length ? parts.slice(0, 3).join(", ") + (parts.length > 3 ? ", …" : "") : "Hidden all day";
    return `<dt>Over the mountains</dt><dd>${text}</dd>`;
  }

  /** Rises, highest and sets; each time a button that goes there, looking at `what` ({ type, id, name }). */
  function riseSetRows(rs, loc, obj, what, label = "") {
    if (!rs.rise && !rs.set) {
      const up = rs.transit && rs.transit.hor.altitude > 0;
      return `<dt>${label}Rise / set</dt><dd>${up ? "Up all day" : "Below the horizon all day"}</dd>`;
    }
    return `
      <dt>${label}Rises</dt><dd>${at(rs.rise, loc, what)}${rs.rise ? ` · ${compassPoint(A.Horizon(rs.rise, obj.obs, obj.raOf(rs.rise), obj.decOf(rs.rise), "normal").azimuth)}` : ""}</dd>
      <dt>${label}Highest</dt><dd>${at(rs.transit, loc, what)} · ${(Math.round(rs.transit.hor.altitude) || 0).toString()}°</dd>
      <dt>${label}Sets</dt><dd>${at(rs.set, loc, what)}${rs.set ? ` · ${compassPoint(A.Horizon(rs.set, obj.obs, obj.raOf(rs.set), obj.decOf(rs.set), "normal").azimuth)}` : ""}</dd>`;
  }

  const bodyRef = (body, obs) => ({
    obs,
    raOf: (d) => A.Equator(body, d, obs, true, true).ra,
    decOf: (d) => A.Equator(body, d, obs, true, true).dec,
  });

  // ---------------------------------------------------------------- Eclipses
  // Searching takes a few milliseconds, so the answers are kept for the day.
  // The searches look years ahead (tens of milliseconds), but the answer only
  // changes once an eclipse is over, so it's kept until then: until the day after
  // the first one listed ends (it stays listed on its own day), or until you move
  // or go back before the day it was found from.
  let eclipseMemo = null;
  function eclipses(s) {
    const { loc, ms } = s;
    const place = `${loc.lat.toFixed(2)}|${loc.lon.toFixed(2)}|${loc.tz}`;
    const m = eclipseMemo;
    if (m && m.place === place && ms >= m.from && ms < m.until) return m.value;
    const from = startOfLocalDay(ms, loc);
    const solar = solarEclipsesFrom(from, loc, 3);
    const lunar = lunarEclipsesFrom(from, loc, 3);
    const total = nextTotalSolarEclipse(from);
    const firstEnd = Math.min(solar[0]?.end ?? Infinity, lunar[0]?.end ?? Infinity, total.peak);
    const until = Number.isFinite(firstEnd) ? startOfLocalDay(firstEnd, loc) + 86400000 : Infinity;
    const value = { solar, lunar, total: { ...total, where: placeName(total.lat, total.lon) } };
    eclipseMemo = { place, from, until, value };
    return value;
  }

  /** A button that jumps to an eclipse's peak: here, or at `place` ({ lat, lon }). */
  function eclipseButton(body, text, peak, title, place) {
    const at = place ? ` data-lat="${place.lat}" data-lon="${place.lon}"` : "";
    return `<button class="jump" data-eclipse="${body}" data-time="${peak}"${at} title="${esc(title)}">${text}</button>`;
  }

  function solarRow(e, loc) {
    const covered = e.kind === "Total" ? "" : ` · ${Math.round(e.covered * 100)}% covered`;
    const title = `Go to ${formatDateTime(e.peak, loc)}, when it’s at its greatest`;
    return `<dt>${eclipseButton("sun", `${e.kind} solar`, e.peak, title)}</dt><dd>${formatYearDate(e.peak, loc)}${covered}</dd>`;
  }

  function lunarRow(e, loc) {
    const low = e.moonAltitude < 0 ? " · Moon rising or setting" : "";
    const title = `Go to ${formatDateTime(e.peak, loc)}, when it’s at its greatest`;
    return `<dt>${eclipseButton("moon", `${e.kind} lunar`, e.peak, title)}</dt><dd>${formatYearDate(e.peak, loc)}${low}</dd>`;
  }

  function totalAnywhereRow(total, loc, solar) {
    // Already the next one here.
    if (solar.some((e) => e.kind === "Total" && Math.abs(e.peak - total.peak) < 86400000)) return "";
    const title = `Go to ${total.where}, at the peak of the eclipse`;
    return `<dt>${eclipseButton("sun", "Total, anywhere", total.peak, title, total)}</dt><dd>${formatYearDate(total.peak, loc)}</dd>`;
  }

  function moonEclipseRow(moon) {
    const { umbra, light } = moon.shadow;
    if (umbra >= 1) return "<dt>Eclipse</dt><dd>Total: in the Earth’s shadow</dd>";
    if (umbra > 0) return `<dt>Eclipse</dt><dd>Partial: ${Math.round(umbra * 100)}% in the Earth’s shadow</dd>`;
    if (light < 0.95) return "<dt>Eclipse</dt><dd>Penumbral: a little dimmed</dd>";
    return "";
  }

  function daylightBar(start, obs, ms) {
    // 24h strip coloured by the Sun's altitude.
    const stops = [];
    for (let h = 0; h <= 24; h += 0.5) {
      const d = new Date(start + h * 3600000);
      const eq = A.Equator(Body.Sun, d, obs, true, true);
      const alt = A.Horizon(d, obs, eq.ra, eq.dec, "normal").altitude;
      let c = "#0a0f1c";
      if (alt > 6) c = "#7fb4ff";
      else if (alt > 0) c = "#f2b46b";
      else if (alt > -6) c = "#5a5f9a";
      else if (alt > -12) c = "#2b3266";
      else if (alt > -18) c = "#161c3c";
      stops.push(`${c} ${((h / 24) * 100).toFixed(1)}%`);
    }
    const now = ((ms - start) / 86400000) * 100;
    return `<div class="daylight-bar" style="background:linear-gradient(90deg,${stops.join(",")})">
      <span class="now" style="left:${Math.max(0, Math.min(99.5, now)).toFixed(2)}%"></span></div>`;
  }

  // ---------------------------------------------------------------- Sections
  function sunDetails(s, full) {
    if (s.standingOn === "sun") return sunBelow(s);
    if (onMoon(s)) return sunOnMoon(s, full);
    if (onPlanet(s)) return sunOnPlanet(s, full);
    const { sky, loc, ms } = s;
    const obs = sky.obs;
    const start = startOfLocalDay(ms, loc);
    const key = `sun|${start}|${loc.lat.toFixed(3)}|${loc.lon.toFixed(3)}`;
    const ev = cached(key, () => {
      const d0 = new Date(start);
      const rs = riseSet(Body.Sun, obs, start);
      const tw = (alt) => [
        A.SearchAltitude(Body.Sun, obs, +1, d0, 1, alt),
        A.SearchAltitude(Body.Sun, obs, -1, d0, 1, alt),
      ];
      return { rs, civil: tw(-6), nautical: tw(-12), astro: tw(-18) };
    });
    const sun = sky.sun;
    let dayLen = "";
    if (ev.rs.rise && ev.rs.set && ev.rs.set.date > ev.rs.rise.date) {
      dayLen = `<dt>Day length</dt><dd>${formatDuration((ev.rs.set.date - ev.rs.rise.date) / 60000)}</dd>`;
    }
    const covered = 1 - sun.visibleFraction;
    const eclipseRow =
      covered > 0 && sun.alt > -1
        ? `<dt>Eclipse</dt><dd>${covered >= 0.9999 ? "Total!" : `${(covered * 100).toFixed(covered > 0.99 ? 1 : 0)}% covered`}</dd>`
        : "";
    let html = `<dl>${position(sun, s.skyline)}${eclipseRow}${riseSetRows(ev.rs, loc, bodyRef(Body.Sun, obs), SUN)}${skylineRow(Body.Sun, s, start, 0.27, SUN)}${dayLen}</dl>`;
    html += daylightBar(start, obs, ms);
    if (!full) return html;
    const twRow = (name, pair) => `<dt>${name}</dt><dd>${at(pair[0], loc, SUN)} – ${at(pair[1], loc, SUN)}</dd>`;
    html += `<div class="section"><h4>Twilight (dawn – dusk)</h4><dl>
      ${twRow("Civil (−6°)", ev.civil)}${twRow("Nautical (−12°)", ev.nautical)}${twRow("Astronomical (−18°)", ev.astro)}
    </dl></div>`;
    const seasons = cached(`seasons|${new Date(ms).getUTCFullYear()}`, () => {
      const y = new Date(ms).getUTCFullYear();
      const list = [];
      for (const yy of [y, y + 1]) {
        const ss = A.Seasons(yy);
        list.push(
          ["March equinox", ss.mar_equinox],
          ["June solstice", ss.jun_solstice],
          ["September equinox", ss.sep_equinox],
          ["December solstice", ss.dec_solstice]
        );
      }
      return list;
    });
    const next = seasons.find(([, tt]) => tt.date.getTime() > ms);
    const ecl = eclipses(s);
    const { where } = ecl.total;
    html += `<div class="section"><h4>Solar eclipses here</h4><dl>
      ${ecl.solar.map((e) => solarRow(e, loc)).join("")}
    </dl>
    <p class="note">The next total eclipse anywhere: ${formatYearDate(ecl.total.peak, loc)}, ${esc(where)}.
      ${eclipseButton("sun", "Go there", ecl.total.peak, `Go to ${where}, at the peak of the eclipse`, ecl.total)}</p></div>`;
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((fromYou(s).sun.dist * AU_KM) / 1e6).toFixed(2)} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((fromYou(s).sun.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Size</dt><dd>${sig(SUN_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(fromYou(s).sun.angularRadius * 2 * R2D * 60).toFixed(1)}′</dd>
      ${next ? `<dt>${next[0]}</dt><dd>${formatShortDate(next[1].date.getTime(), loc)}</dd>` : ""}
      ${apsisRow(s)}
    </dl>
    <p class="note">The Earth’s orbit is a little oval: it’s nearest the Sun in early January, 147 million km away, and furthest in early July, 152 million km. So it’s not the distance that makes summer: it’s the Earth’s tilt, turning each half towards the Sun in turn.</p></div>`;
    return html;
  }

  // ---------------------------------------------------------------- On Mercury

  /** How much further the Earth is from the Sun right now than you are: the Sun's that much wider here. */
  const sunCloser = (s) =>
    cached(`earthsun|${s.ms}`, () => A.HelioVector(Body.Earth, new Date(s.ms)).Length()) / fromYou(s).sun.dist;

  /**
   * On Mercury: when the Sun next stays at its highest for days, stopping and going
   * back a little near noon (only near 0° and 180° longitude). Or "".
   */
  function sunStill(s) {
    const rs = timesOn(s, "sun", towardsOf(s, Body.Sun));
    const still = rs.still;
    if (!still) return "";
    const days = Math.round((still.to - still.from) / DAY);
    const [from, to] = spanButtons(SUN, still.from, still.to, s.loc, s.ms);
    const why =
      "That’s when Mercury’s nearest the Sun, going round it so fast that for a while it outruns its own turning";
    // At noon (near 0° and 180° longitude), at the top of the sky; anywhere else, partway up.
    if (still.part === "noon") {
      const where = still.alt > 89 ? "straight overhead" : "at its highest";
      return `<p class="note">Around noon here, the Sun stays ${where} for ${days} days: from ${from} to ${to} it stops, goes back a little and crosses again, and then moves on. ${why}.</p>`;
    }
    const later = still.part === "afternoon";
    return `<p class="note">For ${days} days, from ${from} to ${to}, the Sun hardly moves, ${Math.round(still.alt)}° up in the ${WAYS[Math.round(still.az / 45) % 8]}: it stops, goes back a little and then carries on. ${why}, and it’s why the ${later ? "afternoon" : "morning"} here lasts longer than the ${later ? "morning" : "afternoon"}.</p>`;
  }

  function sunOnPlanet(s, full) {
    if (s.standingOn === "venus") return sunOnVenus(s, full);
    if (s.standingOn === "mars") return sunOnMars(s, full);
    if (s.standingOn === "pluto") return sunOnPluto(s, full);
    if (GIANT[s.standingOn]) return sunOnGiant(s, full);
    if (planetAbove(s.standingOn)) return sunOnMoonWorld(s, full);
    let html = `<dl>${position(s.sky.sun, null)}${moonRows(s, "sun", towardsOf(s, Body.Sun), SUN)}</dl>`;
    if (!full) return html;
    const sun = fromYou(s).sun;
    const k = sunCloser(s);
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((sun.dist * AU_KM) / 1e6).toFixed(1)} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((sun.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Size</dt><dd>${sig(SUN_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(sun.angularRadius * 2 * R2D).toFixed(2)}° · ${k.toFixed(1)} times as wide as from the Earth</dd>
      <dt>Sunshine</dt><dd>${(k * k).toFixed(1)} times as bright as on the Earth</dd>
      <dt>A day here</dt><dd>${Math.round(MERCURY_DAY_DAYS)} Earth days, sunrise to sunrise</dd>
    </dl>
    ${sunStill(s)}
    <p class="note">How a day works here: Mercury turns round once every 59 Earth days, but it’s also going round the Sun, once every 88 days, and that carries the Sun slowly back the other way across its sky. Put together, the Sun takes 176 Earth days to come round from one sunrise to the next: about three months of daylight, then three months of night. So a day here lasts two of Mercury’s years.</p>
    <p class="note">Mercury’s path round the Sun is stretched: at its nearest it’s 46 million km away, at its furthest 70 million, and the Sun looks half as wide again at its nearest. Near the Sun, Mercury speeds up so much that for about a week it goes round faster than it turns. Then the Sun stops in the sky, goes back a little way, and carries on. Where that happens around noon (near 0° and 180° longitude), the Sun hangs at its highest for a couple of weeks; around sunrise or sunset (near 90° E and W), it rises, sets and rises again, or sets, rises and sets again.</p>
    <p class="note">With no air, the sky stays black all day, and the Sun is a hard white disc with no glow round it. The ground reaches 430 °C at noon, and falls to −180 °C in the long night.</p></div>`;
    return html;
  }

  /** The Sun from Venus: above its clouds, twice as strong as at home; below them, never seen. */
  function sunOnVenus(s, full) {
    let html = `<dl>${position(s.sky.sun, null)}${moonRows(s, "sun", towardsOf(s, Body.Sun), SUN)}</dl>`;
    if (!full) return html;
    const sun = fromYou(s).sun;
    const k = sunCloser(s);
    html += `${behindClouds(s, "the Sun")}<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((sun.dist * AU_KM) / 1e6).toFixed(1)} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((sun.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Size</dt><dd>${sig(SUN_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(sun.angularRadius * 2 * R2D).toFixed(2)}° · ${k.toFixed(1)} times as wide as from the Earth</dd>
      <dt>Sunshine</dt><dd>${(k * k).toFixed(1)} times as bright as on the Earth, above the clouds</dd>
      <dt>A day here</dt><dd>${Math.round(VENUS_DAY_DAYS)} Earth days, sunrise to sunrise</dd>
    </dl>
    <p class="note">How a day works here: Venus turns very slowly, and backwards, once every ${Math.round(VENUS_SPIN_DAYS)} Earth days, longer than its year of ${Math.round(VENUS_YEAR_DAYS)}. Going round the Sun the other way brings the Sun round sooner, so from one sunrise to the next takes ${Math.round(VENUS_DAY_DAYS)} Earth days: about two months of daylight, then two months of night. And the Sun rises in the west, and sets in the east.</p>
    <p class="note">Above the clouds, the sunshine is nearly twice as strong as at home. Down at the ground you’d never see the Sun: its light comes through the clouds as a dull orange glow, like a dark, overcast day at home, fading over several days of dusk. Day or night, the air there is ${VENUS_GROUND.celsius} °C: hot enough to melt lead.</p></div>`;
    return html;
  }

  /** The Sun from Mars: two thirds as wide as from home, in a butterscotch sky, and now and then Phobos crosses it. */
  function sunOnMars(s, full) {
    const sun = s.sky.sun;
    const covered = 1 - sun.visibleFraction;
    const eclipseRow =
      covered > 0 && sun.alt > -1
        ? `<dt>Eclipse</dt><dd>${(covered * 100).toFixed(0)}% covered by ${moonOverSun(s)}</dd>`
        : "";
    let html = `<dl>${position(sun, null)}${eclipseRow}${moonRows(s, "sun", towardsOf(s, Body.Sun), SUN)}</dl>`;
    if (!full) return html;
    const f = fromYou(s).sun;
    const k = sunCloser(s);
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((f.dist * AU_KM) / 1e6).toFixed(1)} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((f.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Size</dt><dd>${sig(SUN_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(f.angularRadius * 2 * R2D * 60).toFixed(1)}′ · ${Math.round(k * 100)}% as wide as from the Earth</dd>
      <dt>Sunshine</dt><dd>${Math.round(k * k * 100)}% as bright as on the Earth</dd>
      <dt>A day here</dt><dd>${solText()}, sunrise to sunrise</dd>
    </dl>
    <p class="note">How a day works here: Mars turns once in ${spinText()}, and going round the Sun adds a little more, so from one noon to the next takes ${solText()}. That’s a sol, as the people who drive the rovers call it. Mars is tilted ${MARS_GROUND.tilt}°, a little more than the Earth, so it has seasons too, each about twice as long as ours.</p>
    <p class="note">By day, the sky here is the colour of butterscotch: fine dust, always in the air, soaks up blue light. But the dust sends blue light on forwards, so round the Sun the sky is blue, and at sunset a blue glow spreads round it as it goes down.</p>
    <p class="note">Now and then Phobos crosses the Sun, a dark, lumpy shape taking a bite out of it for about half a minute: the rovers have filmed it.</p></div>`;
    return html;
  }
  /**
   * The Sun from Jupiter, Saturn, Uranus or Neptune: a fifth, a tenth, a nineteenth or a thirtieth as wide as from home, now and then
   * hidden by one of its moons, and from Saturn, under its rings' shadow, dimmed by them.
   */
  function sunOnGiant(s, full) {
    const sun = s.sky.sun;
    const g = GIANT[s.standingOn];
    const ring = sun.behindRings;
    const covered = 1 - sun.visibleFraction / (ring?.through ?? 1); // (by moons)
    const eclipseRow =
      covered > ECLIPSE_SEEN && sun.alt > -1
        ? `<dt>Eclipse</dt><dd>${covered > 0.995 ? "Total" : `${pct(covered)} covered`}, by ${moonOverSun(s)}</dd>`
        : "";
    const ringRow =
      ring && sun.alt > -1
        ? `<dt>Behind the rings</dt><dd>${ring.through < 0.005 ? `Hidden by ${ring.part}` : `${ring.part[0].toUpperCase()}${ring.part.slice(1)}: ${pct(ring.through)} of its light gets through`}</dd>`
        : "";
    let html = `<dl>${position(sun, null)}${eclipseRow}${ringRow}${moonRows(s, "sun", towardsOf(s, Body.Sun), SUN)}</dl>`;
    if (!full) return html;
    const f = fromYou(s).sun;
    const k = sunCloser(s);
    html += `${behindClouds(s, "the Sun")}<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((f.dist * AU_KM) / 1e6).toFixed(0)} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((f.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Size</dt><dd>${sig(SUN_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(f.angularRadius * 2 * R2D * 60).toFixed(1)}′ · ${Math.round(k * 100)}% as wide as from the Earth</dd>
      <dt>Sunshine</dt><dd>${(k * k * 100).toFixed(1)}% as bright as on the Earth, above the clouds</dd>
      <dt>A day here</dt><dd>${hoursText(g.dayDays)}, sunrise to sunrise</dd>
    </dl>
    ${g
      .sunNotes()
      .map((n) => `<p class="note">${n}</p>`)
      .join("\n    ")}</div>`;
    return html;
  }

  /** The Sun from a planet's moon (Phobos, Io, Titan…): as from its planet, but in a black sky (on Titan, an orange one), with the planet to hide it. */
  function sunOnMoonWorld(s, full) {
    const sun = s.sky.sun;
    // (Saturn's rings, in front of it near Saturn's equinoxes, dim it rather than take a bite out of it.)
    const ring = sun.behindRings;
    const covered = 1 - sun.visibleFraction / (ring?.through ?? 1);
    // (The planet, or now and then another moon, a speck on the Sun.)
    const planet = planetAboveOf(s);
    const by =
      sun.trueDir.angleTo(planet.trueDir) < sun.angularRadius + planet.angularRadius ? planet.name : moonOverSun(s);
    const eclipseRow =
      covered > 1e-6 && sun.alt > -1
        ? `<dt>Eclipse</dt><dd>${covered >= 0.9999 ? `Total: ${by} is in front of it` : `${(covered * 100).toFixed(covered < 0.01 ? 1 : 0)}% covered by ${by}`}</dd>`
        : "";
    const ringRow =
      ring && sun.alt > -1
        ? `<dt>Behind the rings</dt><dd>${ring.through < 0.005 ? `Hidden by ${ring.part}` : `${ring.part[0].toUpperCase()}${ring.part.slice(1)}: ${pct(ring.through)} of its light gets through`}</dd>`
        : "";
    const id = WORLDS[s.standingOn].satellite;
    const events = moonEvents(id, s.ms, "itself");
    // (Behind the rings: only from the moons whose orbits are tipped enough for their shadow to reach them.)
    const ringEvent = WORLDS[planet.id.toLowerCase()].rings && ON_MOON_WORLD[s.standingOn].ringShadow;
    let html = `<dl>${position(sun, null)}${eclipseRow}${ringRow}${moonRows(s, "sun", towardsOf(s, Body.Sun), SUN)}
      ${moonEventRow("eclipse", `Behind ${planet.name}`, events.eclipse, s)}
      ${ringEvent ? moonEventRow("rings", "Behind the rings", events.rings, s) : ""}</dl>`;
    if (!full) return html;
    const f = fromYou(s).sun;
    const k = sunCloser(s);
    const pc = (x) => (x < 0.1 ? (x * 100).toFixed(1) : Math.round(x * 100));
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((f.dist * AU_KM) / 1e6).toLocaleString("en-GB", { minimumFractionDigits: planet.id === "Mars" ? 1 : 0, maximumFractionDigits: planet.id === "Mars" ? 1 : 0 })} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((f.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Apparent size</dt><dd>${(f.angularRadius * 2 * R2D * 60).toFixed(1)}′ · ${Math.round(k * 100)}% as wide as from the Earth</dd>
      <dt>Sunshine</dt><dd>${pc(k * k)}% as bright as on the Earth${WORLDS[s.standingOn].clouds ? `, above the ${cloudWord(s)}` : ""}</dd>
      <dt>A day here</dt><dd>${dayText(WORLDS[s.standingOn].day.days)}, sunrise to sunrise${ON_MOON_WORLD[s.standingOn].dayNote ? " near the equator" : ""}</dd>
    </dl>
    <p class="note">${ON_MOON_WORLD[s.standingOn].dayNote ?? `How a day works here: ${id} keeps one face to ${planet.name}, as the Moon does to the Earth, so it turns once each time it goes round ${planet.name}, and the Sun rises and sets once every ${dayText(WORLDS[s.standingOn].day.days)}. ${ON_MOON_WORLD[s.standingOn].daySky ?? "With no air, the sky stays black all day, full of stars."}`}</p>
    <p class="note">${ON_MOON_WORLD[s.standingOn].eclipses}</p>
    ${ringEvent ? `<p class="note">${ringEvent}</p>` : ""}</div>`;
    return html;
  }

  /** The Sun from Pluto: a dazzling point, about a minute of arc across at most, giving the light of dusk at home. */
  function sunOnPluto(s, full) {
    const sun = s.sky.sun;
    const covered = 1 - sun.visibleFraction;
    const eclipseRow =
      covered > ECLIPSE_SEEN && sun.alt > -1
        ? `<dt>Eclipse</dt><dd>${covered > 0.995 ? "Total" : `${pct(covered)} covered`}, by ${moonOverSun(s)}</dd>`
        : "";
    let html = `<dl>${position(sun, null)}${eclipseRow}${moonRows(s, "sun", towardsOf(s, Body.Sun), SUN)}</dl>`;
    if (!full) return html;
    const f = fromYou(s).sun;
    const k = sunCloser(s);
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Distance</dt><dd>${((f.dist * AU_KM) / 1e6).toLocaleString("en-GB", { maximumFractionDigits: 0 })} million km</dd>
      <dt>Light travel time</dt><dd>${formatDuration((f.dist * AU_KM) / LIGHT_SPEED_KM_S / 60)}</dd>
      <dt>Size</dt><dd>${sig(SUN_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(f.angularRadius * 2 * R2D * 3600).toFixed(0)}″ · a ${ordinal(Math.round(1 / k))} as wide as from the Earth</dd>
      <dt>Sunshine</dt><dd>${Math.round(1 / (k * k)).toLocaleString("en-GB")} times fainter than on the Earth</dd>
      <dt>A day here</dt><dd>${periodText(PLUTO_DAY_DAYS)}, sunrise to sunrise near the equator</dd>
    </dl>
    <p class="note">${PLUTO_DAY_NOTE}</p>
    <p class="note">From here the Sun is a dazzling point of light, about a minute of arc across at most, too small to see as a disc. Its light is about 900 times fainter than at home when Pluto’s nearest it, and 2,400 times when it’s furthest, but that’s still hundreds of times brighter than the full Moon: noon on Pluto is about as bright as at home just after sunset. With hardly any air, the sky stays black all day, full of stars.</p>
    <p class="note">Charon covers the Sun, seen from Pluto, only in the years when the Sun crosses Charon’s orbit: the last were from 1986 to 1989, and the next run from 2104 to 2113. Then its shadow crosses the side of Pluto facing it once each time round.</p></div>`;
    return html;
  }

  /** "1st", "2nd", "36th". */
  const ordinal = (n) =>
    `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th")}`;

  // How a day works on Pluto and on Charon, which turn together.
  const PLUTO_SEASONS =
    "But Pluto is tipped right over, by 120°, so its seasons are extreme, and slow: its year lasts 248 of ours. Since 1988 the Sun has been north of the equator, and in 2026 it stands 60° north at noon, about as far as it ever gets. So north of about 30° N it never sets, and south of about 30° S it never rises. In 2109 it crosses the equator, and the south has its turn.";
  const PLUTO_DAY_NOTE = `How a day works here: Pluto turns once in ${periodText(PLUTO_SPIN_DAYS)}, and Charon goes round it in just that time, so each keeps one face to the other. ${PLUTO_SEASONS}`;

  /** Which of the moons is in front of the Sun: "Phobos", "Deimos", or both (or Jupiter's). */
  function moonOverSun(s) {
    const sun = s.sky.sun;
    const over = moonsOf(s.sky, planetOf(s)).filter(
      (m) => !m.behind && m.trueDir.angleTo(sun.trueDir) < sun.angularRadius + m.angularRadius
    );
    return over.map((m) => m.name).join(" and ") || "a moon";
  }
  /** "24 hours 37 minutes", for a day a little over a day long (or "7 hours 39 minutes"). */
  const hoursText = (days) => {
    const min = Math.round(days * 1440);
    return min % 60 ? `${Math.floor(min / 60)} hours ${min % 60} minutes` : `${min / 60} hours`;
  };

  // The giant planets you can go into, for their cards (see giantUnderfoot, sunOnGiant).
  const GIANT = {
    jupiter: {
      name: "Jupiter",
      body: Body.Jupiter,
      band: jupiterBand,
      depthText: jupiterDepthText,
      clouds: WORLDS.jupiter.clouds,
      equatorKm: JUPITER_EQUATOR_KM,
      polarKm: JUPITER_POLAR_KM,
      earths: 11,
      weighs: "318 times as much as the Earth: more than all the other planets put together, twice over",
      gravity: `About ${JUPITER_FACTS.gravity} times the Earth’s, at the clouds`,
      air: "Hydrogen, with a seventh helium, all the way down",
      cloudsText: "Ammonia ice on top, then ammonium hydrosulphide, then water",
      perihelion: JUPITER_PERIHELION_MKM,
      aphelion: JUPITER_APHELION_MKM,
      yearDays: JUPITER_YEAR_DAYS,
      spinDays: JUPITER_SPIN_DAYS,
      dayDays: JUPITER_DAY_DAYS,
      about: [
        "The biggest planet by far, a ball of hydrogen and helium, like a small star that never got going. There’s nowhere to stand: below its clouds the air just gets hotter and thicker, until thousands of kilometres down it’s a hot liquid, and deeper still a liquid metal. Use − to go down through it, a stop at a time, to the core, 60,000 km below the clouds.",
        "It turns so fast that it bulges at the equator, and its clouds are drawn out into bands round it: pale zones, where the air rises, and darker belts, where it sinks. Storms come and go along them, some lasting for centuries. Its magnetic field is the strongest of any planet, and traps radiation round it deadly to anyone out here.",
      ],
      sunNotes: () => [
        `How a day works here: Jupiter turns faster than any other planet, once in ${hoursText(JUPITER_SPIN_DAYS)}, so the Sun crosses the sky in under five hours. It’s hardly tilted (${JUPITER_FACTS.tilt}°), so there are no seasons to speak of. A year here is nearly 12 of ours.`,
        "From here the Sun is a small, dazzling disc, a fifth as wide as from home, and its light is 27 times fainter: still far brighter than the full Moon, and too bright to look at. Its four big moons often cross in front of it, and each of them looks wider than the Sun from here, so where their shadows fall on the clouds (black dots, easy to see from the Earth in a small telescope), the Sun is in total eclipse.",
        "Below the clouds, the sunlight soon gives out: by 150 km down it’s dark, and deeper still, the only light is the glow of the hot air itself.",
      ],
      earthNote:
        "From Jupiter, the Earth is a faint star that never strays more than 12° from the Sun, lost in its glare most of the time: you could only see it low in the sky just after sunset or before sunrise, or from above the clouds. Through a telescope it goes through phases, like a tiny Moon.",
      moonGap: "two minutes of arc (a thirtieth of a degree)",
    },
    saturn: {
      name: "Saturn",
      body: Body.Saturn,
      band: saturnBand,
      depthText: saturnDepthText,
      clouds: WORLDS.saturn.clouds,
      equatorKm: SATURN_EQUATOR_KM,
      polarKm: SATURN_POLAR_KM,
      earths: 9.4,
      weighs: "95 times as much as the Earth, but it’s so light for its size that it would float in water",
      gravity: "About the same as the Earth’s, at the clouds",
      air: "Hydrogen, with a little helium, all the way down",
      cloudsText: "Ammonia ice on top, then ammonium hydrosulphide, then water, all under a haze",
      rings: "270,000 km across, but mostly only about ten metres thick",
      perihelion: SATURN_PERIHELION_MKM,
      aphelion: SATURN_APHELION_MKM,
      yearDays: SATURN_YEAR_DAYS,
      spinDays: SATURN_SPIN_DAYS,
      dayDays: SATURN_DAY_DAYS,
      about: [
        "The second biggest planet, and the lightest for its size: on average, less dense than water. As in Jupiter, there’s nowhere to stand: below its clouds the air just gets hotter and thicker, until thousands of kilometres down it’s a hot liquid, and deeper still a liquid metal. Use − to go down through it, a stop at a time, to the core, 46,000 km below the clouds.",
        "Its rings are countless lumps of nearly pure water ice, each going round it on its own, in its equator. They may be young, a few hundred million years old, though that’s still argued, and they’re slowly raining down onto Saturn. It turns so fast that it bulges at the equator more than any other planet, a tenth wider than from pole to pole. Its clouds go round at different speeds, and its magnetic field hides how fast its insides turn: Cassini found out from the ripples they make in the rings: once in 10 hours 34 minutes. (Its map here turns with its magnetic field, every 10 hours 39.)",
      ],
      sunNotes: () => [
        `How a day works here: Saturn turns once in ${hoursText(SATURN_SPIN_DAYS)}, nearly as fast as Jupiter, so the Sun crosses the sky in about five hours. It’s tipped ${SATURN_FACTS.tilt}°, more than the Earth, so it has seasons, each over seven years long: a year here is 29 and a half of ours.`,
        "From here the Sun is a small, dazzling disc, a tenth as wide as from home, and its light is 90 times fainter: still thousands of times brighter than the full Moon from home. For years at a time the rings’ shadow lies across the winter half of Saturn: there, by day, the Sun is dimmed as it passes behind the thinner rings, and hidden for hours behind the B ring. Only for a few years either side of Saturn’s equinoxes, every 15 years, do its moons’ shadows fall on the clouds.",
        "Below the clouds, the sunlight soon gives out: by 400 km down it’s dark, and deeper still, the only light is the glow of the hot air itself.",
      ],
      earthNote:
        "From Saturn, the Earth is a faint star that never strays more than 6° from the Sun, lost in its glare nearly all the time: only from above the clouds, just after sunset or before sunrise, could you hope to see it. In 2013 Cassini photographed it from behind Saturn, a pale blue dot beneath the rings, on a day when people at home were asked to wave.",
      moonGap: "a minute of arc (a sixtieth of a degree)",
    },
    uranus: {
      name: "Uranus",
      body: Body.Uranus,
      band: uranusBand,
      depthText: uranusDepthText,
      clouds: WORLDS.uranus.clouds,
      equatorKm: URANUS_EQUATOR_KM,
      polarKm: URANUS_POLAR_KM,
      earths: 4,
      weighs: "14 and a half times as much as the Earth",
      gravity: "A little less than the Earth’s, at the clouds",
      air: "Hydrogen, with a sixth helium, and a little methane, which makes it blue-green",
      cloudsText: "Methane ice on top, then hydrogen sulphide; deeper, from models, ammonium hydrosulphide and water",
      rings:
        "Thirteen, narrow, of rubble as dark as charcoal: the brightest, the epsilon ring, 51,000 km from its middle",
      perihelion: URANUS_PERIHELION_MKM,
      aphelion: URANUS_APHELION_MKM,
      yearDays: URANUS_YEAR_DAYS,
      spinDays: URANUS_SPIN_DAYS,
      dayDays: URANUS_DAY_DAYS,
      about: [
        "The third biggest planet, four times as wide as the Earth, and an ice giant: most of it isn’t hydrogen, as Jupiter and Saturn are, but a hot, dense fluid of water, ammonia and methane, under a few thousand kilometres of hydrogen and helium. As in them, there’s nowhere to stand: use − to go down through it, a stop at a time, to the core, 20,000 km below the clouds.",
        `It lies on its side, tipped over by ${Math.round(URANUS_FACTS.tilt)}°, perhaps knocked over by something as big as the Earth long ago, and its rings and moons go round its tipped equator. William Herschel found it in 1781, the first planet found with a telescope. Only one spacecraft has been here: Voyager 2, which flew past in January 1986.`,
      ],
      sunNotes: () => [
        `How a day works here: Uranus turns once in ${hoursText(URANUS_SPIN_DAYS)}, backwards, as Venus does, so the Sun rises in the west. But it lies on its side, so for most of its 84-year year the Sun doesn’t rise and set as at home: near the pole that faces it, it circles the sky for years without setting, and near the other, it stays down for years. Only around its equinoxes (the last in 2007, the next around 2050) does it rise and set all over Uranus, every 17 hours.`,
        "From here the Sun is a tiny, dazzling disc, a nineteenth as wide as from home, and its light is nearly 400 times fainter: still about as bright as a well-lit room, and far too bright to look at. Its big moons’ shadows only fall on the clouds for a few years around its equinoxes: the rest of the time they pass above or below it.",
        "Below the clouds, the sunlight soon gives out: by 200 km down it’s dark, and deeper still, the only light is the glow of the hot air itself.",
      ],
      earthNote:
        "From Uranus, the Earth is a faint star that never strays more than 3° from the Sun, lost in its glare all the time: you couldn’t hope to see it by eye. In 1990 Voyager 1 looked back at it from twice as far out, and it was a pale blue dot.",
      moonGap: "half a minute of arc (a hundred-and-twentieth of a degree)",
    },
    neptune: {
      name: "Neptune",
      body: Body.Neptune,
      band: neptuneBand,
      depthText: neptuneDepthText,
      clouds: WORLDS.neptune.clouds,
      equatorKm: NEPTUNE_EQUATOR_KM,
      polarKm: NEPTUNE_POLAR_KM,
      earths: "nearly 4",
      weighs: "17 times as much as the Earth",
      gravity: "A little more than the Earth’s, at the clouds",
      air: "Hydrogen, with a fifth helium, and a little methane, which makes it blue",
      cloudsText: "Methane ice on top, then hydrogen sulphide; deeper, from models, ammonium hydrosulphide and water",
      rings:
        "Five, faint, of dust and dark rubble: the outermost, the Adams ring, 63,000 km from its middle, with bright clumps along it (not drawn here)",
      perihelion: NEPTUNE_PERIHELION_MKM,
      aphelion: NEPTUNE_APHELION_MKM,
      yearDays: NEPTUNE_YEAR_DAYS,
      spinDays: NEPTUNE_SPIN_DAYS,
      dayDays: NEPTUNE_DAY_DAYS,
      about: [
        "The furthest planet from the Sun, nearly four times as wide as the Earth, and an ice giant, as Uranus is: most of it is a hot, dense fluid of water, ammonia and methane, under a few thousand kilometres of hydrogen and helium. There’s nowhere to stand: use − to go down through it, a stop at a time, to the core, nearly 20,000 km below the clouds.",
        `It’s tipped over by ${Math.round(NEPTUNE_FACTS.tilt)}°, a little more than the Earth, so it has seasons, each about 41 years long. Its winds are the fastest of any planet, up to 2,000 km an hour, and its storms come and go within a few years. It was found in 1846, where sums from Uranus’s wanderings said it must be. Only one spacecraft has been here: Voyager 2, which flew past in August 1989.`,
      ],
      sunNotes: () => [
        `How a day works here: Neptune turns once in ${hoursText(NEPTUNE_SPIN_DAYS)}, the same way as the Earth, so the Sun rises in the east. It’s tipped over a little more than the Earth, so its seasons work as ours do, but each lasts about 41 years: in 2005 it was midsummer in the south, and the Sun now never sets near the south pole, or rises near the north. The next equinox, when it rises and sets all over Neptune, is around 2046.`,
        "From here the Sun is a tiny, dazzling point, a thirtieth as wide as from home, and its light is 900 times fainter: still a few hundred times brighter than the full Moon at home, and far too bright to look at. Triton’s tipped orbit only lines up with the Sun every few decades, so its shadow passes above or below Neptune: the next time it falls on the clouds is from about 2043 to 2049.",
        "Below the clouds, the sunlight soon gives out: by 150 km down it’s dark, and deeper still, the only light is the glow of the hot air itself.",
      ],
      earthNote:
        "From Neptune, the Earth is a faint star that never strays more than 2° from the Sun, lost in its glare all the time: you couldn’t hope to see it by eye. In 1990 Voyager 1 looked back at it from further out still, and it was a pale blue dot.",
      moonGap: "under 20 seconds of arc (a two-hundredth of a degree)",
    },
  };
  /** A share as a percentage: "40%", "3%", "0.5%". */
  const pct = (x) => `${x < 0.1 ? (x * 100).toFixed(1) : Math.round(x * 100)}%`;
  /** A day on a moon: in hours, up to two of the Earth's ("42 hours 29 minutes"), then in days ("7 days 4 hours"). */
  const dayText = (days) => (days < 2 ? hoursText(days) : periodText(days));
  /** How long Mars takes to turn once. */
  const spinText = () => hoursText(MARS_SPIN_DAYS);
  /** A sol. */
  const solText = () => hoursText(MARS_DAY_DAYS);

  /** The Earth, from Mercury, Venus, Mars or Jupiter: one of the brightest lights in its sky, with the Moon beside it. */
  function earthFromPlanet(s, full) {
    const earth = s.sky.earth;
    let html = `<dl>${position(earth, null)}
      <dt>Phase</dt><dd>${(earth.phaseFraction * 100).toFixed(0)}% lit</dd>
      ${moonRows(s, "earth", towardsEarth, EARTH)}</dl>`;
    if (!full) return html;
    html += behindClouds(s, "the Earth");
    const e = fromYou(s).earth;
    const km = e.dist * AU_KM;
    const lightMin = km / LIGHT_SPEED_KM_S / 60;
    const moonAway = e.dir.angleTo(fromYou(s).moon.dir) * R2D * 60;
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Brightness</dt><dd>mag ${e.mag.toFixed(1)}</dd>
      <dt>Distance</dt><dd>${e.dist.toFixed(3)} AU · ${(km / 1e6).toFixed(0)} M km</dd>
      <dt>Light travel time</dt><dd>${lightMin.toFixed(1)} min</dd>
      <dt>Apparent size</dt><dd>${(e.angularRadius * 2 * R2D * 3600).toFixed(1)}″</dd>
      <dt>The Moon</dt><dd>${moonAway.toFixed(1)}′ from it</dd>
      <dt>Home</dt><dd>${esc(s.loc.name)}</dd>
    </dl>
    <p class="note">${
      s.standingOn === "sun"
        ? "From over the Sun, the Earth is a faint blue star, going round it once a year, 150 million km out."
        : GIANT[s.standingOn]
          ? GIANT[s.standingOn].earthNote
          : planetOf(s) === "Pluto"
            ? `From ${worldName(s)}, the Earth is a faint star that never strays more than 2° from the Sun, lost in its glare all the time: you couldn’t hope to see it by eye.`
            : planetOf(s) === "Jupiter"
              ? `From ${worldName(s)}, the Earth is a faint star that never strays more than 12° from the Sun, lost in its glare most of the time: you could only see it in the black sky just after sunset or before sunrise. Through a telescope it goes through phases, like a tiny Moon.`
              : planetOf(s) === "Mars"
                ? `From ${worldName(s)}, the Earth is a planet nearer the Sun, as Venus is from the Earth: a bright evening or morning star, never more than about 47° from the Sun, going through phases like a little Moon. Through a telescope, you could see its blue seas and white clouds. Now and then it crosses in front of the Sun, a tiny black dot: the next time is on 10 November 2084.`
                : `From ${worldName(s)}, the Earth is a planet further out from the Sun, as Mars is from the Earth: it can never pass in front of the Sun, and it’s brightest when it’s opposite it, full and up all night, outshining any planet as we see them from home.`
    } Beside it is the Moon, a fainter star never more than about ${s.standingOn === "mercury" ? "a quarter of a degree" : s.standingOn === "sun" ? "a sixth of a degree" : planetOf(s) === "Pluto" ? "15 seconds of arc (a two-hundred-and-fortieth of a degree)" : (GIANT[planetOf(s)?.toLowerCase()]?.moonGap ?? "half of a degree")} away, going round it once a month.</p>
    <p class="note">Everything you see of home is ${lightMin.toFixed(0)} minutes old: that’s how long its light takes to get here.</p></div>`;
    return html;
  }

  /** The Moon from Mercury, Venus, Mars or Jupiter: a faint star beside the Earth. */
  function moonFromPlanet(s, full) {
    const moon = s.sky.moon;
    let html = `<dl>${position(moon, null)}
      <dt>Phase</dt><dd>${(moon.phaseFraction * 100).toFixed(0)}% lit</dd>
      ${moonRows(s, "moon", towardsOf(s, Body.Moon), MOON)}</dl>`;
    if (!full) return html;
    html += behindClouds(s, "the Moon");
    const m = fromYou(s).moon;
    const km = m.dist * AU_KM;
    html += `<div class="section"><h4>Facts</h4><dl>
      <dt>Brightness</dt><dd>mag ${m.mag.toFixed(1)}</dd>
      <dt>Distance</dt><dd>${(km / 1e6).toFixed(0)} million km</dd>
      <dt>Light travel time</dt><dd>${(km / LIGHT_SPEED_KM_S / 60).toFixed(1)} min</dd>
      <dt>Apparent size</dt><dd>${(m.angularRadius * 2 * R2D * 3600).toFixed(1)}″</dd>
      <dt>From the Earth</dt><dd>${(m.dir.angleTo(fromYou(s).earth.dir) * R2D * 60).toFixed(1)}′</dd>
    </dl>
    <p class="note">From here the Moon is a star beside the Earth, swinging from one side of it to the other and back once a month. Zoom right in to see its phase, and the Earth’s.</p></div>`;
    return html;
  }

  /** Mercury itself, while you're standing on it. */
  function mercuryUnderfoot(s) {
    const { spot, sky, ms } = s;
    const fromSun = A.HelioVector(Body.Mercury, new Date(ms)).Length() * AU_KM;
    return `<dl>
        <dt>You’re at</dt><dd>${esc(spot.name)}</dd>
        <dt>Latitude, longitude</dt><dd>${formatLatLon(spot.lat, spot.lon)}</dd>
        <dt>Here it’s</dt><dd>${sunUp(sky) ? "Day" : "Night"}</dd>
        <dt>From the middle</dt><dd>${sig(distanceOn(MERCURY_RADIUS_KM, spot, { lat: 0, lon: 0 }), 3)} km from 0° N 0° E</dd>
      </dl>
      ${siteNote(s)}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${sig(MERCURY_RADIUS_KM * 2, 4)} km across, about two fifths of the Earth</dd>
        <dt>Gravity</dt><dd>About two fifths of the Earth’s</dd>
        <dt>Air</dt><dd>None to speak of</dd>
        <dt>From the Sun</dt><dd>${(fromSun / 1e6).toFixed(1)} million km now (${MERCURY_PERIHELION_MKM.toFixed(0)}–${MERCURY_APHELION_MKM.toFixed(0)} over its year)</dd>
        <dt>A year</dt><dd>${MERCURY_YEAR_DAYS.toFixed(0)} Earth days round the Sun</dd>
        <dt>Turns once in</dt><dd>${MERCURY_SPIN_DAYS.toFixed(1)} Earth days</dd>
        <dt>A day</dt><dd>${Math.round(MERCURY_DAY_DAYS)} Earth days, sunrise to sunrise</dd>
      </dl>
      <p class="note">The smallest planet, and the nearest the Sun. It turns three times for every two times round the Sun, so a day lasts two of its years. It’s hardly tilted, so there are no seasons, only the Sun growing and shrinking as Mercury swings in and out on its stretched orbit.</p>
      <p class="note">It has a magnetic field like the Earth’s, about a hundredth as strong: a compass here would point roughly north. Its iron core is huge, reaching most of the way out to the surface, and as it cooled, Mercury shrank, wrinkling its crust into cliffs hundreds of kilometres long.</p></div>`;
  }

  /** The overview, standing on Mercury. */
  function mercuryOverview(s) {
    const { sky, spot } = s;
    const visible = sky.planets
      .filter((p) => p.alt > 0 && p.mag < 6)
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    return {
      head: `<div class="info-heading"><h3>${esc(spot.name)}</h3><p class="kind">On Mercury · ${sunUp(sky) ? "day" : "night"}</p></div>`,
      body: `${siteNote(s)}
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunOnPlanet(s, false)}
        <p class="note">${sunCloser(s).toFixed(1)} times as wide as it looks from the Earth right now, and ${(sunCloser(s) ** 2).toFixed(1)} times as bright.</p>${sunStill(s)}</div>
      <div class="section"><h4><button class="jump" data-select="earth" title="Look at the Earth">Earth</button></h4>${earthFromPlanet(s, false)}</div>
      <div class="section"><h4>Planets up now</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to choose somewhere else on Mercury, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  /** Mars itself, while you're standing on it. */
  function marsUnderfoot(s) {
    const { spot, sky, ms } = s;
    const fromSun = A.HelioVector(Body.Mars, new Date(ms)).Length() * AU_KM;
    return `<dl>
        <dt>You’re at</dt><dd>${esc(spot.name)}</dd>
        <dt>Latitude, longitude</dt><dd>${formatLatLon(spot.lat, spot.lon)}</dd>
        <dt>Here it’s</dt><dd>${sunUp(sky) ? "Day" : "Night"}</dd>
        <dt>From the middle</dt><dd>${sig(distanceOn(MARS_RADIUS_KM, spot, { lat: 0, lon: 0 }), 3)} km from 0° N 0° E</dd>
      </dl>
      ${siteNote(s)}
      ${marsMoonsSection(s)}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${sig(MARS_RADIUS_KM * 2, 4)} km across, about half the Earth</dd>
        <dt>Gravity</dt><dd>About two fifths of the Earth’s</dd>
        <dt>Air</dt><dd>Carbon dioxide, less than a hundredth as thick as at home</dd>
        <dt>At the ground</dt><dd>About −60 °C on average, from −125 °C at the poles in winter to 20 °C at noon in summer</dd>
        <dt>From the Sun</dt><dd>${(fromSun / 1e6).toFixed(1)} million km now (${MARS_PERIHELION_MKM.toFixed(0)}–${MARS_APHELION_MKM.toFixed(0)} over its year)</dd>
        <dt>A year</dt><dd>${Math.round(MARS_YEAR_DAYS)} Earth days round the Sun</dd>
        <dt>Turns once in</dt><dd>${spinText()}</dd>
        <dt>A day</dt><dd>${solText()}, sunrise to sunrise</dd>
      </dl>
      <p class="note">Half the size of the Earth, red with rusty dust. Long ago it was warmer and wetter, with rivers, lakes and perhaps a sea: their dry beds and deltas are still there. Now its air is too thin for water to stay liquid, and most of its water is ice, in its polar caps and under the ground.</p>
      <p class="note">There’s no magnetic field to speak of, so a compass would be no use here, and nothing shields the ground from the Sun’s radiation. Now and then, dust storms grow until they wrap the whole planet for weeks.</p></div>`;
  }

  /** Pluto itself, while you're standing on it. */
  function plutoUnderfoot(s) {
    const { spot, sky, ms } = s;
    const fromSun = A.HelioVector(Body.Pluto, new Date(ms)).Length() * AU_KM;
    return `<dl>
        <dt>You’re at</dt><dd>${esc(spot.name)}</dd>
        <dt>Latitude, longitude</dt><dd>${formatLatLon(spot.lat, spot.lon)}</dd>
        <dt>Here it’s</dt><dd>${sunUp(sky) ? "Day" : "Night"} · ${partlyUp(moonsOf(sky, "Pluto")[0]) ? "facing Charon" : "on the far side, away from Charon"}</dd>
        <dt>From the middle</dt><dd>${sig(distanceOn(PLUTO_RADIUS_KM, spot, { lat: 0, lon: 0 }), 3)} km from 0° N 0° E, under Charon</dd>
      </dl>
      ${siteNote(s)}
      ${marsMoonsSection(s, "Pluto")}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${PLUTO_FACTS.size[0].toLocaleString("en-GB")} km across, about two thirds as wide as the Moon</dd>
        <dt>Gravity</dt><dd>About a 16th of the Earth’s</dd>
        <dt>Escape speed</dt><dd>${(PLUTO_FACTS.escapeMs / 1000).toFixed(2)} km/s, or ${(Math.round(PLUTO_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h</dd>
        <dt>Air</dt><dd>Nitrogen, with a little methane, a hundred-thousandth as thick as at home</dd>
        <dt>At the ground</dt><dd>About −230 °C</dd>
        <dt>From the Sun</dt><dd>${(fromSun / 1e6).toLocaleString("en-GB", { maximumFractionDigits: 0 })} million km now (${PLUTO_PERIHELION_MKM.toLocaleString("en-GB")}–${PLUTO_APHELION_MKM.toLocaleString("en-GB")} over its year)</dd>
        <dt>A year</dt><dd>${Math.round(PLUTO_YEAR_DAYS / 365.25)} Earth years round the Sun</dd>
        <dt>Turns once in</dt><dd>${periodText(PLUTO_SPIN_DAYS)}</dd>
        <dt>A day</dt><dd>${periodText(PLUTO_DAY_DAYS)}, sunrise to sunrise near the equator</dd>
      </dl>
      <p class="note">The biggest of the dwarf planets, two thirds as wide as the Moon: rock under a thick shell of water ice, as hard as rock out here, frosted over with nitrogen, methane and carbon monoxide ices, which come and go with its seasons as some of its air freezes onto the ground and turns back to gas. Over much of it, sunlight has turned the methane into a dark, reddish tar. Its thin air, of nitrogen, has layers of blue haze high up in it.</p>
      <p class="note">It was counted the ninth planet from when Clyde Tombaugh found it in 1930 until 2006, when bodies nearly as big were found beyond it, in the Kuiper belt. New Horizons flew past in July 2015 and found it far from dead: glaciers of nitrogen ice flow, a great plain of it slowly churns, and there may be an ocean deep under its ice.</p></div>`;
  }

  /** The Sun's facts, and what it does, for its cards over it. */
  function sunFacts() {
    return `<div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>1,391,000 km across, 109 times as wide as the Earth</dd>
        <dt>Mass</dt><dd>333,000 times the Earth’s: all but a seventh of a percent of everything going round it</dd>
        <dt>Pull at its surface</dt><dd>${SUN_FACTS.gravity} times the Earth’s</dd>
        <dt>At its surface</dt><dd>About 5,500 °C</dd>
        <dt>In its core</dt><dd>About 15 million °C</dd>
        <dt>Turns once in</dt><dd>About 25 days at its equator, 35 near its poles</dd>
        <dt>Its equator</dt><dd>Tipped ${SUN_FACTS.tilt}° to the planets’ paths</dd>
        <dt>Age</dt><dd>4.6 billion years, about halfway through its life</dd>
      </dl>
      <p class="note">A ball of hot gas, mostly hydrogen and helium, with no solid surface: what looks like one is just where its gas turns clear enough for light to get out. In its core, every second, it turns 600 million tonnes of hydrogen into helium, and 4 million tonnes of it into light. That light takes over 100,000 years to work its way out, and then 8 minutes 20 seconds to reach the Earth.</p>
      <p class="note">Its face is speckled with granules, each about the size of a country, where hot gas wells up and sinks again in minutes. Sunspots, darker and cooler patches where its magnetism holds the heat in, come and go in days or weeks, more and fewer over an 11-year cycle: it was at its busiest late in 2024.</p></div>`;
  }

  /** How many times as bright, in words: "485 times as bright", "about as bright", "half as bright", "a 900th as bright". */
  const brighterText = (k) => {
    if (k >= 1.5) return `${Math.round(k).toLocaleString("en-GB")} times as bright`;
    if (k > 0.67) return "about as bright";
    const n = Math.round(1 / k);
    const small = { 2: "half", 3: "a third", 4: "a quarter" }[n];
    if (small) return `${small} as bright`;
    const an = /^(8|1[18]$|1[18]\d{3}$)/.test(String(n)) ? "an" : "a";
    return `${an} ${ordinal(n).replace(/^(\d+)(\d{3})/, "$1,$2")} as bright`;
  };

  /** How long light takes, in words: "23 seconds", "8 minutes", "4.2 hours". */
  const lightTimeText = (sec) =>
    sec < 90
      ? `${Math.round(sec)} seconds`
      : sec < 5400
        ? `${Math.round(sec / 60)} minutes`
        : `${(sec / 3600).toFixed(1)} hours`;

  /** What's at the height-button stop nearest `km`, if you're near one (within half as far again). */
  const sunStopNote = (km) => {
    const stop = SUN_STOPS.find((h) => Math.abs(Math.log(h / km)) < Math.log(1.5));
    return stop ? `<p class="note">${sunHeightNote(stop)}</p>` : "";
  };

  /** How far each planet is from you, over the Sun, each a link: the nearest first. */
  function planetsFromSun(s) {
    const here = s.here ?? s.sky;
    const au = (d) => (d < 0.1 ? `${((d * AU_KM) / 1e6).toFixed(0)} million km` : `${d.toFixed(d < 10 ? 2 : 1)} AU`);
    return [...here.planets, here.earth]
      .sort((a, b) => a.dist - b.dist)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="${p.id === "Earth" ? "earth" : "planet"}" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${au(p.dist)}${p.mag < 6 ? ` · mag ${p.mag.toFixed(1)}` : ""}</dd>`
      )
      .join("");
  }

  /** The Sun, below you, over it. */
  function sunBelow(s) {
    const { spot, heightKm } = s;
    const r = SUN_RADIUS_KM + heightKm;
    const across = 2 * Math.asin(SUN_RADIUS_KM / r) * R2D;
    return `<dl>
        <dt>Below you</dt><dd>${esc(spot.name)}</dd>
        <dt>Height</dt><dd>${sunHeightText(heightKm)}</dd>
        <dt>Across the sky</dt><dd>${across < 0.1 ? `${(across * 3600).toFixed(0)}″` : `${across.toFixed(across < 10 ? 1 : 0)}°`}</dd>
        <dt>Sunshine</dt><dd>${brighterText((AU_KM / r) ** 2)} as at the Earth</dd>
        <dt>Its light</dt><dd>${lightTimeText(r / LIGHT_SPEED_KM_S)} to get here</dd>
      </dl>
      ${sunStopNote(heightKm)}
      ${sunFacts()}`;
  }

  /** The overview, over the Sun. */
  function sunOverview(s) {
    const { spot, heightKm } = s;
    return {
      head: `<div class="info-heading"><h3>Over the Sun</h3><p class="kind">${sunHeightText(heightKm)}, over ${esc(overSun(spot.name))}</p></div>`,
      body: `${sunStopNote(heightKm)}
      <div class="section"><h4>The planets from here</h4><dl>${planetsFromSun(s)}</dl>
        <p class="note">Turn on the planets’ orbits in Layers to see their paths round the Sun. Up above its north pole, they all go round anticlockwise.</p></div>
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunBelow(s)}</div>
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to go over somewhere else on the Sun, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  /** The overview, standing on Pluto. */
  function plutoOverview(s) {
    const { sky, spot } = s;
    const visible = sky.planets
      .filter((p) => p.alt > 0 && p.mag < 6)
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    return {
      head: `<div class="info-heading"><h3>${esc(spot.name)}</h3><p class="kind">On Pluto · ${sunUp(sky) ? "day" : "night"}</p></div>`,
      body: `${siteNote(s)}
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunOnPluto(s, false)}
        <p class="note">A ${ordinal(Math.round(1 / sunCloser(s)))} as wide as it looks from the Earth right now, and ${Math.round(1 / sunCloser(s) ** 2).toLocaleString("en-GB")} times fainter.</p></div>
      ${marsMoonsSection(s, "Pluto")}
      <div class="section"><h4><button class="jump" data-select="earth" title="Look at the Earth">Earth</button></h4>${earthFromPlanet(s, false)}</div>
      <div class="section"><h4>Planets up now</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to choose somewhere else on Pluto, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  /** A planet's moons from where you are on it (Phobos and Deimos, from Mars), each a link. */
  function marsMoonsSection(s, parent = "Mars") {
    const rows = moonsOf(s.sky, parent)
      .map(
        (m) =>
          `<dt><button class="jump" data-select="satellite" data-id="${m.id}" title="Look at ${m.name}">${m.name}</button></dt><dd>${m.behind ? "Below the horizon" : `${compassPoint(m.az)}, ${m.alt.toFixed(0)}° up${shadowText(m, parent)}`}</dd>`
      )
      .join("");
    return `<div class="section"><h4>Moons</h4><dl>${rows}</dl></div>`;
  }

  /** Jupiter, Saturn, Uranus or Neptune itself, while you're in it: over its clouds, in them, or deep below them. */
  function giantUnderfoot(s) {
    const { spot, sky, ms } = s;
    const g = GIANT[s.standingOn];
    const km = s.heightKm ?? 0;
    const fromSun = A.HelioVector(g.body, new Date(ms)).Length() * AU_KM;
    const down = g.clouds.belowTops(km);
    const c = g.clouds.temperatureAt(km) - 273.15;
    const celsius = c > 1000 ? Math.round(c / 100) * 100 : Math.round(c / 10) * 10; // (only roughly known, deep down)
    const bar = g.clouds.pressureAt(km);
    const barText =
      bar < 0.1
        ? "Almost none: you’re above the air"
        : bar < 10
          ? `${bar.toFixed(1)} times the air pressure at home`
          : `${sig(bar, 2).toLocaleString("en-GB")} times the air pressure at home`;
    return `<dl>
        <dt>You’re over</dt><dd>${esc(spot.name)}</dd>
        <dt>Latitude, longitude</dt><dd>${formatLatLon(spot.lat, spot.lon)}</dd>
        <dt>In the band</dt><dd>${g.band(spot.lat).name}</dd>
        <dt>Here it’s</dt><dd>${sunUp(sky) ? "Day" : "Night"}</dd>
        <dt>You’re</dt><dd>${depthText(s)}</dd>
        ${down > -5 ? `<dt>Around you</dt><dd>${celsius.toLocaleString("en-GB")} °C, ${barText.charAt(0).toLowerCase()}${barText.slice(1)}</dd>` : ""}
      </dl>
      ${siteNote(s)}
      ${marsMoonsSection(s, g.name)}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${sig(g.equatorKm * 2, 4)} km across the equator (${sig(g.polarKm * 2, 4)} pole to pole), ${g.earths} times the Earth</dd>
        <dt>Weighs</dt><dd>${g.weighs}</dd>
        <dt>Gravity</dt><dd>${g.gravity}</dd>
        <dt>Air</dt><dd>${g.air}</dd>
        <dt>Clouds</dt><dd>${g.cloudsText}</dd>
        ${g.rings ? `<dt>Rings</dt><dd>${g.rings}</dd>` : ""}
        <dt>From the Sun</dt><dd>${(fromSun / 1e6).toFixed(0)} million km now (${g.perihelion.toFixed(0)}–${g.aphelion.toFixed(0)} over its year)</dd>
        <dt>A year</dt><dd>${(g.yearDays / 365.25).toFixed(1)} Earth years round the Sun</dd>
        <dt>Turns once in</dt><dd>${hoursText(g.spinDays)}</dd>
        <dt>A day</dt><dd>${hoursText(g.dayDays)}, sunrise to sunrise</dd>
      </dl>
      ${g.about.map((n) => `<p class="note">${n}</p>`).join("\n      ")}</div>`;
  }

  /** The overview, over (or in) Jupiter, Saturn, Uranus or Neptune. */
  function giantOverview(s) {
    const { sky, spot } = s;
    const g = GIANT[s.standingOn];
    const visible = sky.planets
      .filter((p) => p.alt > 0 && p.mag < 6)
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    const where = depthText(s).toLowerCase();
    return {
      head: `<div class="info-heading"><h3>${esc(spot.name)}</h3><p class="kind">On ${g.name} · ${sunUp(sky) ? "day" : "night"} · ${where}</p></div>`,
      body: `${siteNote(s)}
      ${behindClouds(s, "the Sun, the stars or anything else in the sky")}
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunOnGiant(s, false)}
        <p class="note">${Math.round(sunCloser(s) * 100)}% as wide as it looks from the Earth right now, and ${(sunCloser(s) ** 2 * 100).toFixed(1)}% as bright.</p></div>
      ${marsMoonsSection(s, g.name)}
      <div class="section"><h4><button class="jump" data-select="earth" title="Look at the Earth">Earth</button></h4>${earthFromPlanet(s, false)}</div>
      <div class="section"><h4>${clouded(s) ? "Planets up now, behind the clouds" : "Planets up now"}</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to go over somewhere else on ${g.name}, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  /** The overview, standing on Mars. */
  function marsOverview(s) {
    const { sky, spot } = s;
    const visible = sky.planets
      .filter((p) => p.alt > 0 && p.mag < 6)
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    return {
      head: `<div class="info-heading"><h3>${esc(spot.name)}</h3><p class="kind">On Mars · ${sunUp(sky) ? "day" : "night"}</p></div>`,
      body: `${siteNote(s)}
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunOnMars(s, false)}
        <p class="note">${Math.round(sunCloser(s) * 100)}% as wide as it looks from the Earth right now, and ${Math.round(sunCloser(s) ** 2 * 100)}% as bright.</p></div>
      ${marsMoonsSection(s)}
      <div class="section"><h4><button class="jump" data-select="earth" title="Look at the Earth">Earth</button></h4>${earthFromPlanet(s, false)}</div>
      <div class="section"><h4>Planets up now</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to choose somewhere else on Mars, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  // ---------------------------------------------------------------- On Phobos, Deimos, and Jupiter's and Saturn's big moons
  // Moons you can stand on: their planet hangs huge and still in the sky over the side
  // facing it, and everything else wheels past behind it, once every 7 hours 39 minutes
  // on Phobos, every 42 hours on Io.

  /** The planet the moon you're standing on goes round, whose middle is at 0° N 0° E: is any of it up here? */
  const planetAboveOf = (s) => s.sky.planets.find((p) => p.id === WORLDS[s.standingOn].orbits);

  // What's said about each, standing on it: its size and pull, about it, the planet in
  // its sky, and when the planet hides the Sun.
  /**
   * Uranus's moons lie on their sides, as Uranus does, so the Sun circles over one pole for
   * decades at a time, and Uranus covers it only in the years around its equinoxes (the last
   * in 2007, the next around 2050): from 2026, Uranus is always about half lit, its bright
   * side towards the north. `eclipses`: the first and last years of the next season of
   * them, and how long they last.
   */
  function uranusMoon(world, { gravity, about, hangs, shineNow, shineFull, inside, eclipses: [from, to, hours] }) {
    const f = URANUS_MOON_FACTS[world];
    const name = WORLDS[world].name;
    const day = dayText(WORLDS[world].day.days);
    return {
      size: f.size,
      orbitKm: f.orbitKm,
      gravity,
      escape: `${f.escapeMs} m/s, or ${(Math.round(f.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      lumpy: f.size.length > 1,
      about,
      hangs,
      planetText: `${name} keeps one face to Uranus, so from this side Uranus never moves in the sky: it hangs ${hangs}, while the stars wheel past behind it. But both lie on their sides, and until the 2040s the Sun shines on them from far off to the north, so Uranus is always about half lit, its bright half to the north, lighting the ground ${shineNow}. Only in the years around 2050, when the Sun crosses Uranus’s equator, will it go from full to new and back every ${day}: full at midnight, when it will light the ground ${shineFull}, and dark at noon, when the Sun is close behind it.`,
      turning: `Uranus turns faster than ${name} goes round it, once in 17 hours 14 minutes, but it has few marks to see it by: faint bands, and a pale cap of haze over its north pole. Its narrow rings, as dark as charcoal, are a faint line across it, all but edge on: its big moons go round in their plane. ${inside}`,
      dayNote: `How a day works here: ${name} keeps one face to Uranus, as the Moon does to the Earth, so it turns once each time it goes round, every ${day}. But it lies on its side, as Uranus does, so for decades at a time the Sun circles over one pole. Since around 2007 that’s been the north: over most of it the Sun never sets, and over most of the south, where Voyager saw every named place, it never rises. Only near the equator (in 2026, within about 15° of it) does it rise and set each time ${name} turns. Around 2050 the Sun crosses the equator, and the south has its turn, for 42 years. With no air, the sky stays black all day, full of stars.`,
      eclipses: `Uranus covers the Sun only in the few years around its equinoxes, when the Sun crosses its equator, and ${name}’s orbit with it: the last were around 2007, and the next run from ${from} to ${to}. Then ${name} passes through Uranus’s shadow every time round, and Uranus covers the Sun for up to ${hours}, in the middle of the day on the side facing it. The rest of the time, Uranus’s shadow falls far to one side of ${name}, and the Sun never goes behind it.`,
    };
  }
  const ON_MOON_WORLD = {
    phobos: {
      size: MARS_MOON_FACTS.phobos.size,
      orbitKm: MARS_MOON_FACTS.phobos.orbitKm,
      gravity: "About a 1,700th of the Earth’s",
      escape: `${MARS_MOON_FACTS.phobos.escapeMs} m/s, or ${Math.round(MARS_MOON_FACTS.phobos.escapeMs * 3.6)} km/h`,
      lumpy: true,
      about: [
        "A lumpy, dark rock, darker than the Moon’s, covered in dust and crossed by long grooves. Nobody knows for sure where it came from: perhaps an asteroid Mars caught, perhaps rubble thrown up when something huge hit Mars. Its pull is so weak that a hard throw would send a ball off it for good, into orbit round Mars.",
        "Phobos goes round Mars faster than Mars turns, so Mars’s tides pull it slowly inwards, by about 2 metres a century. Mars’s pull is already stretching it: in 30 to 50 million years it will break up into a ring round Mars, or crash into it.",
      ],
      hangs: "a quarter of the sky wide",
      shine: "as brightly as a dull day at home",
      turning:
        "Phobos goes round faster than Mars turns, so Mars seems to turn backwards beneath it, its volcanoes and canyons drifting slowly across its face, the whole way round every 11 hours.",
      eclipses:
        "On most of its days, Phobos passes through Mars’s shadow: then Mars covers the Sun for up to an hour. On the side facing Mars, that’s in the middle of the day, so noon there is the darkest time. Only around midsummer and midwinter on Mars does it miss the shadow.",
    },
    deimos: {
      size: MARS_MOON_FACTS.deimos.size,
      orbitKm: MARS_MOON_FACTS.deimos.orbitKm,
      gravity: "About a 3,000th of the Earth’s",
      escape: `${MARS_MOON_FACTS.deimos.escapeMs} m/s, or ${Math.round(MARS_MOON_FACTS.deimos.escapeMs * 3.6)} km/h`,
      lumpy: true,
      about: [
        "Smaller and smoother than Phobos: loose dust has filled in most of its craters. It’s so small that a well-thrown ball would never come back, and a grown-up would weigh about as much as a slice of bread does at home.",
        "Deimos goes round Mars a little slower than Mars turns, so it’s slowly drifting outwards, as the Moon is from the Earth.",
      ],
      hangs: "17° wide, thirty times the full Moon",
      shine: "as brightly as a dull day at home",
      turning:
        "Deimos goes round only a little slower than Mars turns, so Mars seems to turn very slowly beneath it, its volcanoes and canyons drifting across its face, the whole way round every five and a half days.",
      eclipses:
        "Around the start of spring and of autumn on Mars, Deimos passes through Mars’s shadow once each time round: then Mars covers the Sun for up to an hour and a half. On the side facing Mars, that’s in the middle of the day.",
    },
    io: {
      size: IO_FACTS.size,
      orbitKm: IO_FACTS.orbitKm,
      gravity: "Just under a fifth of the Earth’s, a little more than the Moon’s",
      escape: `${IO_FACTS.escapeKms} km/s, or ${(Math.round(IO_FACTS.escapeKms * 36) * 100).toLocaleString("en-GB")} km/h`,
      about: [
        "A little bigger than the Moon, and the most volcanic place known. The pulls of Europa and Ganymede keep its path round Jupiter a little oval, so Jupiter’s tides stretch and squeeze it, its ground rising and falling by up to 100 metres every 42 hours. The heat keeps hundreds of volcanoes erupting at once, and lava covers the ground so fast that not a single crater has been found on it. Its yellows, oranges and reds are sulphur, its whites frost, and its black spots fresh lava.",
        "Io goes round inside Jupiter’s magnetic field, which sweeps past it faster than it moves, stripping about a tonne of its sulphur and oxygen away every second into a glowing ring round Jupiter. The radiation here would kill you within a day.",
      ],
      hangs: "nearly 20° wide, nearly forty times the full Moon",
      shine: "about as brightly as a room lit by one lamp",
      turning:
        "Jupiter turns much faster than Io goes round it, so its bands and storms are carried across its face, the whole way round every 13 hours. Now and then the shadows of Europa, Ganymede and Callisto cross its clouds: small black dots.",
      eclipses:
        "Every time round, Io passes through Jupiter’s shadow: then Jupiter covers the Sun for over two hours. On the side facing Jupiter, that’s in the middle of the day, so noon there is the darkest time.",
    },
    europa: {
      size: EUROPA_FACTS.size,
      orbitKm: EUROPA_FACTS.orbitKm,
      gravity: "About an eighth of the Earth’s, a little less than the Moon’s",
      escape: `${EUROPA_FACTS.escapeKms} km/s, or ${(Math.round(EUROPA_FACTS.escapeKms * 36) * 100).toLocaleString("en-GB")} km/h`,
      about: [
        "A little smaller than the Moon, and the smoothest world known: a shell of ice, perhaps 15 to 25 km thick, over an ocean of salty water about 100 km deep, with twice as much water as all the Earth’s seas. Its ice is criss-crossed by long reddish-brown cracks and ridges, and has few craters: its surface is young, under 100 million years old, renewed from below. With water, salt and Jupiter’s tides to keep it warm, its ocean is one of the best places to look for life beyond the Earth.",
        "Europa goes round inside Jupiter’s magnetic field, and its ice is bathed in radiation that would kill you within days. NASA’s Europa Clipper, launched in October 2024, reaches Jupiter in 2030, to fly past Europa about 50 times.",
      ],
      hangs: "12° wide, twenty-four times the full Moon",
      shine: "about as brightly as twilight at home, just after sunset",
      turning:
        "Jupiter turns much faster than Europa goes round it, so its bands and storms are carried across its face, the whole way round every 11 hours. Every three and a half days, Io crosses in front of it, with its shadow, a black dot, on the clouds.",
      eclipses:
        "Every time round, Europa passes through Jupiter’s shadow: then Jupiter covers the Sun for nearly three hours. On the side facing Jupiter, that’s in the middle of the day, so noon there is the darkest time.",
    },
    ganymede: {
      size: GANYMEDE_FACTS.size,
      orbitKm: GANYMEDE_FACTS.orbitKm,
      gravity: "About a seventh of the Earth’s, a little less than the Moon’s",
      escape: `${GANYMEDE_FACTS.escapeKms} km/s, or ${(Math.round(GANYMEDE_FACTS.escapeKms * 36) * 100).toLocaleString("en-GB")} km/h`,
      about: [
        "The biggest moon in the Solar System, bigger than the planet Mercury, though only half as heavy: it’s half rock, half ice. A third of it is dark, old ground, crowded with craters; the rest is paler and younger, crossed by bands of long ridges and grooves, where the ice was pulled apart. Deep under the ice, perhaps 150 km down, there’s probably an ocean of salty water, with more water in it than all the Earth’s seas.",
        "It’s the only moon with a magnetic field of its own, found by Galileo in 1996, and has its own faint auroras round its poles. ESA’s JUICE, launched in April 2023, is due to go into orbit round it in December 2034: the first spacecraft ever to go round a moon other than ours.",
      ],
      hangs: "more than 7½° wide, fifteen times the full Moon",
      shine: "about as brightly as late twilight at home, when the streetlights come on",
      turning:
        "Jupiter turns much faster than Ganymede goes round it, so its bands and storms are carried across its face, the whole way round every 10 and a half hours. Every few days Io or Europa crosses in front of it, with its shadow, a black dot, on the clouds.",
      eclipses:
        "Every time round, Ganymede passes through Jupiter’s shadow: then Jupiter covers the Sun for between an hour and a half and three and a half hours, longest around the start of spring and of autumn on Jupiter. On the side facing Jupiter, that’s in the middle of the day, so noon there is the darkest time.",
    },
    callisto: {
      size: CALLISTO_FACTS.size,
      orbitKm: CALLISTO_FACTS.orbitKm,
      gravity: "About an eighth of the Earth’s, three quarters of the Moon’s",
      escape: `${CALLISTO_FACTS.escapeKms} km/s, or ${(Math.round(CALLISTO_FACTS.escapeKms * 36) * 100).toLocaleString("en-GB")} km/h`,
      about: [
        "Nearly as big as Mercury, and the most cratered world known: its dark, dusty ground is about four billion years old, crowded with craters, and nothing has wiped them away: no volcanoes, no flowing ice, none of the stretching that made Ganymede’s grooves. The bright spots are ice on craters’ rims; dark dust slides off them, slowly wearing them down. Deep under the ice there may be an ocean too: Galileo found Jupiter’s magnetic field bent round Callisto as if by salty water.",
        "It goes round outside Jupiter’s fiercest radiation, the only one of the four big moons where people could stay for long. In 2003, a NASA study chose it as the place to land people one day, to explore Jupiter’s moons from.",
      ],
      hangs: "more than 4° wide, eight times the full Moon",
      shine: "about as brightly as twilight at home, as the first stars come out",
      turning:
        "Jupiter turns much faster than Callisto goes round it, so its bands and storms are carried across its face, the whole way round every 10 hours. Io, Europa and Ganymede each cross in front of it in turn, with their shadows, black dots, on the clouds.",
      eclipses:
        "For three years at a time, around the start of spring and of autumn on Jupiter, Callisto passes through Jupiter’s shadow every time round: then Jupiter covers the Sun for up to nearly five hours, in the middle of the day on the side facing Jupiter. For the three years in between, Jupiter’s tilt carries its shadow above or below Callisto, and the Sun never goes behind it.",
    },
    mimas: {
      size: MIMAS_FACTS.size,
      orbitKm: MIMAS_FACTS.orbitKm,
      gravity: "About a 150th of the Earth’s",
      escape: `${MIMAS_FACTS.escapeMs} m/s, or ${(Math.round(MIMAS_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      about: [
        "The smallest of Saturn’s round moons, a ball of ice 400 km across, battered all over by craters, and one of them, Herschel, a third as wide as Mimas itself. Under its ice there may be a young ocean: Cassini found Mimas rocks back and forth a little as it goes round, as it would if its ice floated on water.",
        "It goes round just outside the rings, and its pull shapes them: anything at the outer edge of the B ring goes round exactly twice for each time Mimas does, and Mimas’s regular tugs keep the Cassini Division clear. Its pull on Tethys, and Tethys’s on it, swing it back and forth along its orbit, every 71 years.",
      ],
      hangs: "38° wide, seventy times the full Moon",
      shine: "about as brightly as a dim room at home",
      turning:
        "Saturn turns much faster than Mimas goes round it, so its bands and storms are carried across its face, the whole way round every 10 and a half hours. Its rings are all but edge on from here, a thin line through it, and their shadow lies across its clouds.",
      eclipses:
        "For about six years around the start of spring and of autumn on Saturn, Mimas passes through Saturn’s shadow every time round: then Saturn covers the Sun for up to two and a quarter hours. On the side facing Saturn, that’s in the middle of the day, so noon there is the darkest time. Around midsummer and midwinter, Saturn’s tilt carries its shadow above or below Mimas, and the Sun never goes behind it.",
      ringShadow:
        "Mimas’s orbit is tipped a little to the rings, so in the two years around each of Saturn’s equinoxes (2008–10, 2024–25 and 2038–39), the rings’ shadow falls on it too, beside Saturn’s, hundreds of times: for up to two hours, the Sun is dimmed, or hidden, behind the rings.",
    },
    enceladus: {
      size: ENCELADUS_FACTS.size,
      orbitKm: ENCELADUS_FACTS.orbitKm,
      gravity: "About a 90th of the Earth’s",
      escape: `${ENCELADUS_FACTS.escapeMs} m/s, or ${(Math.round(ENCELADUS_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      about: [
        "A ball of ice 500 km across, the whitest thing in the Solar System: it sends back nearly all the sunlight that falls on it, as fresh snow does. Under its ice there’s an ocean of salty water, all the way round, kept from freezing by Saturn’s pull squeezing it. From cracks round its south pole, the tiger stripes, jets of water vapour and ice spray out into space, and some of it falls back as snow, so its ground is always fresh.",
        "Cassini flew through the jets, and found salt, grains of rock, hydrogen and other chemicals of life in them: signs that the ocean’s floor is warm, with hot springs like those on the Earth’s sea floor, where life thrives. It’s one of the best places in the Solar System to look for life.",
      ],
      hangs: "29° wide, nearly sixty times the full Moon",
      shine: "about as brightly as a dim room at home",
      turning:
        "Saturn turns much faster than Enceladus goes round it, so its bands and storms are carried across its face, the whole way round every 10 and a half hours. Its rings are edge on from here, a thin line through it, and their shadow lies across its clouds. Mimas, closer in, crosses in front of it, swinging from one side to the other every three days.",
      eclipses:
        "For about five years around the start of spring and of autumn on Saturn, Enceladus passes through Saturn’s shadow every time round: then Saturn covers the Sun for up to two and a half hours. On the side facing Saturn, that’s in the middle of the day, so noon there is the darkest time. Around midsummer and midwinter, Saturn’s tilt carries its shadow above or below Enceladus, and the Sun never goes behind it.",
    },
    tethys: {
      size: TETHYS_FACTS.size,
      orbitKm: TETHYS_FACTS.orbitKm,
      gravity: "About a 70th of the Earth’s",
      escape: `${TETHYS_FACTS.escapeMs} m/s, or ${(Math.round(TETHYS_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      about: [
        "A ball of nearly pure water ice, 1,060 km across, so light for its size that there can be hardly any rock in it. On the side it leads with is Odysseus, a crater two fifths as wide as Tethys; and a canyon, Ithaca Chasma, runs three quarters of the way round it.",
        "Two little moons share its orbit, Telesto, 60° ahead of it, and Calypso, 60° behind, held there by Saturn’s pull and Tethys’s together.",
      ],
      hangs: "23° wide, 45 times the full Moon",
      shine: "about as brightly as twilight at home, a little after sunset",
      turning:
        "Saturn turns much faster than Tethys goes round it, so its bands and storms are carried across its face, the whole way round every 10 and a half hours. Tethys’s orbit is tipped a degree to the rings, so they open a little, as a thin ellipse round it, and close again, each time round. Mimas and Enceladus, closer in, cross in front of it.",
      eclipses:
        "For about four years around the start of spring and of autumn on Saturn, Tethys passes through Saturn’s shadow every time round: then Saturn covers the Sun for up to three hours. On the side facing Saturn, that’s in the middle of the day, so noon there is the darkest time. The rest of the time, Saturn’s tilt carries its shadow above or below Tethys, and the Sun never goes behind it.",
      ringShadow:
        "Tethys’s orbit is tipped a little to the rings, so for a few months around each of Saturn’s equinoxes (2009, 2025 and 2038), the rings’ shadow falls on it too, beside Saturn’s, dozens of times: for up to two hours, the Sun is dimmed, or hidden, behind the rings.",
    },
    dione: {
      size: DIONE_FACTS.size,
      orbitKm: DIONE_FACTS.orbitKm,
      gravity: "About a 40th of the Earth’s, a seventh of the Moon’s",
      escape: `${DIONE_FACTS.escapeMs} m/s, or ${(Math.round(DIONE_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      about: [
        "A ball of ice and rock 1,120 km across, cratered on the side it leads with, and streaked on the side it trails with by bright cliffs of ice, where its ground cracked and pulled apart. Deep under the ice there may be an ocean, perhaps a hundred kilometres down.",
        "Two little moons share its orbit, Helene, 60° ahead of it, and Polydeuces, 60° behind. Cassini found a whiff of oxygen round it, far too thin to see, or breathe.",
      ],
      hangs: "18° wide, 35 times the full Moon",
      shine: "about as brightly as twilight at home, soon after sunset",
      turning:
        "Saturn turns much faster than Dione goes round it, so its bands and storms are carried across its face, the whole way round every 10 and a half hours. Its rings are a thin, bright line across it, all but edge on. Mimas, Enceladus and Tethys, closer in, each cross in front of it.",
      eclipses:
        "For about three years around the start of spring and of autumn on Saturn, Dione passes through Saturn’s shadow every time round: then Saturn covers the Sun for up to three and a quarter hours. On the side facing Saturn, that’s in the middle of the day, so noon there is the darkest time. The rest of the time, Saturn’s tilt carries its shadow above or below Dione, and the Sun never goes behind it.",
    },
    rhea: {
      size: RHEA_FACTS.size,
      orbitKm: RHEA_FACTS.orbitKm,
      gravity: "About a 37th of the Earth’s, a sixth of the Moon’s",
      escape: `${RHEA_FACTS.escapeMs} m/s, or ${(Math.round(RHEA_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      about: [
        "Saturn’s second biggest moon, 1,530 km across, three quarters ice and a quarter rock, old and crowded with craters, with bright cliffs on the side it trails with, as on Dione. Cassini found a whiff of oxygen and carbon dioxide round it, far too thin to see.",
        "Giovanni Cassini found it in 1672, the third of Saturn’s moons ever seen, after Titan and Iapetus.",
      ],
      hangs: "13° wide, 25 times the full Moon",
      shine: "about as brightly as late twilight at home, when the streetlights come on",
      turning:
        "Saturn turns much faster than Rhea goes round it, so its bands and storms are carried across its face, the whole way round every 10 and a half hours. Its rings are a thin, bright line across it, opening a little and closing again as Rhea goes round. The four moons closer in each cross in front of it.",
      eclipses:
        "For about two years around the start of spring and of autumn on Saturn, Rhea passes through Saturn’s shadow every time round: then Saturn covers the Sun for up to nearly four hours. On the side facing Saturn, that’s in the middle of the day, so noon there is the darkest time. The rest of the time, Saturn’s tilt carries its shadow above or below Rhea, and the Sun never goes behind it.",
      ringShadow:
        "Only a handful of times around each of Saturn’s equinoxes (2009, 2025 and 2038–39) does the rings’ shadow reach Rhea, beside Saturn’s: for up to two and a half hours, the Sun is dimmed, or hidden, behind the rings.",
    },
    titan: {
      size: TITAN_FACTS.size,
      orbitKm: TITAN_FACTS.orbitKm,
      gravity: "About a seventh of the Earth’s, a little less than the Moon’s",
      escape: `${TITAN_FACTS.escapeKms} km/s, or ${(Math.round(TITAN_FACTS.escapeKms * 36) * 100).toLocaleString("en-GB")} km/h`,
      about: [
        "Saturn’s biggest moon, bigger than the planet Mercury, and the only moon with thick air: nitrogen, as at home, half as thick again at the ground. It’s so cold, −179 °C, that methane plays the part water does on the Earth: it makes clouds, falls as rain, carves river valleys, and fills lakes and seas round the north pole. The ground is ice as hard as rock, strewn with dark sand that fell from the haze, blown into dunes round the equator.",
        "An orange haze, made as sunlight breaks up the methane high up, hides the ground from outside: only radar and infrared cameras saw through it. ESA’s Huygens probe landed here in January 2005, the furthest landing ever made from the Earth, and NASA’s Dragonfly, a flying drone, is due here in the mid 2030s. Under the ice, deep down, there’s an ocean of salty water.",
      ],
      hangs: "nearly 6° wide, eleven times the full Moon",
      shine: "about as brightly as late twilight at home (above the haze: under it, hardly at all)",
      // (In or under the haze: above it, the usual note, with `hangs` and `shine`.)
      planetNote:
        "Titan keeps one face to Saturn, so from this side Saturn never moves in the sky: above the haze, it would hang nearly 6° wide, eleven times the full Moon from home. In or under the haze, though, it’s hidden completely, day and night: rise above the haze to see it.",
      turning:
        "Saturn turns much faster than Titan goes round it, so its bands and storms are carried across its face, the whole way round every 10 and a half hours. Its rings are a thin, bright line across it, opening a little and closing again as Titan goes round.",
      daySky:
        "Under the haze, the sky is a dim orange all day, and the Sun a small, dull orange disc in it; at night it’s dark, with no stars.",
      eclipses:
        "For about eleven months around the start of spring and of autumn on Saturn, Titan passes through Saturn’s shadow every time round: then Saturn covers the Sun for up to nearly six hours, in the middle of the day on the side facing Saturn. For the rest of its 15-year seasons, Saturn’s tilt carries its shadow above or below Titan, and the Sun never goes behind it.",
      ringShadow:
        "The rings’ shadow hardly ever reaches Titan: it did twice in April 2025, for up to three hours, and won’t again until after 2040.",
    },
    iapetus: {
      size: IAPETUS_FACTS.size,
      orbitKm: IAPETUS_FACTS.orbitKm,
      gravity: "About a 44th of the Earth’s",
      escape: `${IAPETUS_FACTS.escapeMs} m/s, or ${(Math.round(IAPETUS_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      lumpy: true,
      about: [
        "Far out from Saturn, 1,470 km across and a little squashed, with two faces: the side it leads with as dark as coal, the rest as bright as snow. Dust from Saturn’s little outer moons sweeps onto the leading side; darkened, its ice warms in the sunshine and boils off, to freeze again on the colder, brighter side. Round its equator runs a ridge up to 20 km high, which gives it the look of a walnut.",
        "Giovanni Cassini found it in 1671, and saw it only ever west of Saturn: he rightly guessed that one side was dark. Arthur C. Clarke’s novel 2001: A Space Odyssey sends its astronauts here.",
      ],
      hangs: "a little under 2° wide, nearly four times the full Moon",
      shine: "about as brightly as the full Moon at home",
      turning:
        "Iapetus’s orbit is tipped 15° to the rings, so from here you see them open, a narrow ellipse round Saturn, from above for half of each time round, then from below. Saturn turns once in 10 and a half hours, its bands and storms carried across its face. Titan, the next moon in, swings from one side of Saturn to the other every 20 days.",
      eclipses:
        "Iapetus’s orbit is tipped so far that Saturn’s shadow nearly always misses it. Only a few times round, every 14 or 15 years, does it pass through it (in 2022, 2036 and 2052): then Saturn covers the Sun for up to ten hours, in the middle of the day on the side facing Saturn.",
      ringShadow:
        "On its passes near Saturn’s shadow, in 2007, 2022 and 2036, the rings’ shadow falls on Iapetus too: for up to four and a half hours at a time, the Sun is dimmed, or hidden, behind the rings.",
    },
    miranda: uranusMoon("miranda", {
      gravity: "About a 120th of the Earth’s",
      about: [
        "The smallest of Uranus’s round moons, 470 km across, and one of the strangest-looking worlds known: old, cratered ground patched with three huge “coronae” of ridges and grooves, as if it had been broken up and put back together. More likely, warmer ice welled up from inside it, long ago, when Uranus’s pull stretched it more than it does now. One of its cliffs, Verona Rupes, may be the tallest in the Solar System.",
        "Gerard Kuiper found it in 1948. Voyager 2 passed within 30,000 km of it in January 1986, closer than to any of the others, but saw only its southern half, then in sunlight. Its orbit is tipped more than 4° to Uranus’s equator, more than any of the other four’s.",
      ],
      hangs: "nearly 23° wide, 44 times the full Moon",
      shineNow: "about as brightly as late twilight at home",
      shineFull: "about as brightly as twilight at home, as the first stars come out",
      inside: "Uranus’s little inner moons, closer in, are too small to show here.",
      eclipses: ["2047", "2053", "two hours"],
    }),
    ariel: uranusMoon("ariel", {
      gravity: "About a 36th of the Earth’s, a sixth of the Moon’s",
      about: [
        "The brightest of Uranus’s moons, 1,160 km across, ice and rock in about equal parts, with the youngest ground of the five: fewer craters, and long rift valleys where its ice split apart, their floors since smoothed over, perhaps by icy slush from inside.",
        "William Lassell found it in 1851, with Umbriel. Its name, as Umbriel’s, is from Alexander Pope’s poem The Rape of the Lock; Ariel is also the spirit Prospero frees in Shakespeare’s The Tempest.",
      ],
      hangs: "15° wide, 30 times the full Moon",
      shineNow: "about four times as brightly as the full Moon at home",
      shineFull: "about as brightly as twilight at home, as the streetlights come on",
      inside: "Miranda, closer in, crosses in front of it.",
      eclipses: ["2048", "2051", "two and a half hours"],
    }),
    umbriel: uranusMoon("umbriel", {
      gravity: "About a 42nd of the Earth’s",
      about: [
        "The darkest of Uranus’s big moons, 1,170 km across, its ground old and crowded with craters. The one bright thing on it is a ring of frost on its equator, in the crater Wunda.",
        "William Lassell found it in 1851, with Ariel. Its name is from Alexander Pope’s poem The Rape of the Lock, where Umbriel is a dusky, melancholy sprite.",
      ],
      hangs: "11° wide, 21 times the full Moon",
      shineNow: "about twice as brightly as the full Moon at home",
      shineFull: "about seven times as brightly as the full Moon at home",
      inside: "Miranda and Ariel, closer in, each cross in front of it.",
      eclipses: ["2048", "2051", "three hours"],
    }),
    titania: uranusMoon("titania", {
      gravity: "About a 26th of the Earth’s, under a quarter of the Moon’s",
      about: [
        "The biggest of Uranus’s moons, 1,580 km across, the eighth biggest moon in the Solar System: ice and rock, cracked by rift valleys and cliffs where its ground pulled apart, long ago, as its insides froze and swelled.",
        "William Herschel found it in 1787, with Oberon, six years after he found Uranus. In 2001 it passed in front of a star, seen from the Earth, and the star went out sharply: it has no air to speak of. Titania is the queen of the fairies in Shakespeare’s A Midsummer Night’s Dream.",
      ],
      hangs: "nearly 7° wide, 13 times the full Moon",
      shineNow: "about as brightly as the full Moon at home",
      shineFull: "about two and a half times as brightly as the full Moon at home",
      inside: "Miranda, Ariel and Umbriel, closer in, each cross in front of it.",
      eclipses: ["2049", "2050", "nearly four hours"],
    }),
    oberon: uranusMoon("oberon", {
      gravity: "About a 28th of the Earth’s",
      about: [
        "The outermost of Uranus’s big moons, 1,520 km across, nearly as big as Titania: ice and rock, old and cratered all over, some of its craters floored with something dark. Voyager 2 saw a mountain on its edge perhaps 11 km high.",
        "William Herschel found it in 1787, the same night as Titania. For part of each time round it’s outside Uranus’s magnetic field, out in the wind from the Sun. Oberon is the king of the fairies in Shakespeare’s A Midsummer Night’s Dream.",
      ],
      hangs: "5° wide, nearly ten times the full Moon",
      shineNow: "about half as brightly as the full Moon at home",
      shineFull: "a little more brightly than the full Moon at home",
      inside: "The four big moons closer in each cross in front of it.",
      eclipses: ["2049", "2050", "four and a half hours"],
    }),
    // Triton goes round backwards, on an orbit tipped 23° to Neptune's equator, and its
    // seasons are strong: in 2000 the Sun stood 50° south of its equator at noon, and in
    // 2026, 29°. It crosses Triton's orbit only every 80 years or so (the 1950s, the 2040s),
    // so only then does Neptune go new and full, and cover the Sun.
    triton: {
      size: TRITON_FACTS.size,
      orbitKm: TRITON_FACTS.orbitKm,
      gravity: "About a 13th of the Earth’s",
      escape: `${TRITON_FACTS.escapeMs.toLocaleString("en-GB")} m/s, or ${(Math.round(TRITON_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      lumpy: false,
      about: [
        "Neptune’s one big moon, 2,700 km across, a little smaller than the Moon, and the only big moon in the Solar System that goes round backwards, against the way its planet turns. So it can’t have formed round Neptune: it was probably caught from the Kuiper belt beyond, where Pluto is, which it’s much like. Its ground is young, with hardly any craters, and as cold as any measured, −235 °C: frozen nitrogen and methane over ice as hard as rock, with a whiff of nitrogen air, a hundred-thousandth as thick as at home. Voyager 2 saw geysers erupting from it, and smooth plains that look like frozen lakes of icy slush.",
        "William Lassell found it in 1846, just 17 days after Neptune itself was found. Voyager 2 flew past in August 1989, the only spacecraft ever to visit, and saw only the south, then in sunlight. Going round backwards, Triton is slowly pulled in by Neptune’s tides: in a few billion years it will come close enough to be torn apart, into a ring.",
      ],
      hangs: "8° wide, 15 times the full Moon",
      planetText:
        "Triton keeps one face to Neptune, so from this side Neptune never moves in the sky: it hangs 8° wide, 15 times the full Moon, while the stars wheel past behind it. But the Sun shines on Triton from well south of its orbit (29° in 2026), so Neptune never goes quite new or quite full: each time round, every five days 21 hours, it swells to nearly full at midnight, lighting the ground about as brightly as the full Moon at home, and thins to a crescent at noon. Only in the years around 2046, when the Sun crosses Triton’s orbit, does it go fully new and full, and cover the Sun.",
      turning:
        "Neptune turns the opposite way to Triton’s way round it, so its bands and white streaks of cloud are carried across its face quickly, the whole way round every 14 hours. Triton’s orbit is tipped 23° to Neptune’s equator, so each time round you see Neptune from up to 23° above its equator, then below it. Its five faint rings, of dark dust, aren’t drawn here.",
      dayNote:
        "How a day works here: Triton keeps one face to Neptune, as the Moon does to the Earth, so it turns once each time it goes round, every five days 21 hours, backwards, so the Sun rises in the west. But Neptune is tipped, and Triton’s orbit more so, so its seasons are strong, each about 40 years long, and in the south now it’s late summer. In 2000 the Sun stood 50° south of the equator at noon; in 2026, 29°. So over the far south, beyond about 61° S, the Sun never sets, and over the far north it never rises. Around 2046 it crosses the equator, and the north has its turn. With hardly any air, the sky stays black all day, full of stars.",
      eclipses:
        "Neptune covers the Sun only in the years when the Sun crosses Triton’s orbit, every 80 years or so: the last were in the early 1950s, and the next run from 2044 to 2049. Then Triton passes through Neptune’s shadow every time round, and Neptune covers the Sun for up to three hours, in the middle of the day on the side facing it. The rest of the time, its shadow falls far to one side of Triton, and the Sun never goes behind it.",
    },
    // Charon and Pluto keep one face to each other, tipped right over with Pluto: in 2026 the
    // Sun stands 60° north of Charon's orbit, so Pluto is never more than three quarters lit
    // or less than a quarter, and it covers the Sun only in the years round Pluto's equinoxes.
    charon: {
      size: CHARON_FACTS.size,
      orbitKm: CHARON_FACTS.orbitKm,
      gravity: "About a 34th of the Earth’s",
      escape: `${CHARON_FACTS.escapeMs} m/s, or ${(Math.round(CHARON_FACTS.escapeMs * 0.36) * 10).toLocaleString("en-GB")} km/h`,
      lumpy: false,
      about: [
        "Pluto’s big moon, 1,212 km across, half as wide as Pluto: so big beside it that the two go round a point in the space between them, and are sometimes called a double planet. It’s grey water ice, with no air, and a dark red cap over its north pole, of frost from Pluto’s air, reddened by sunlight. A belt of canyons runs right round it, deeper than any on the Earth, where its crust split as an ocean under it froze and swelled.",
        "James Christy found it in 1978, as a bump on the side of Pluto in photographs. It probably came out of a great collision, as the Moon may have from the Earth. New Horizons flew past in July 2015, the only spacecraft ever to visit.",
      ],
      hangs: "7° wide, 14 times the full Moon",
      planetText:
        "Charon keeps one face to Pluto, and Pluto keeps one face to Charon, so from this side Pluto never moves in the sky: it hangs 7° wide, 14 times the full Moon, while the stars wheel past behind it. But the Sun shines on them from far north of Charon’s orbit (60° in 2026), so Pluto never goes new or full: each time round, every six days nine hours, it swells to three quarters lit at midnight, lighting the ground about half as brightly as the full Moon at home, and thins to a quarter lit at noon.",
      turning:
        "Pluto turns exactly as fast as Charon goes round it, so it always shows Charon the same face, and its markings never move: its bright heart, Tombaugh Regio, is on its far side, never seen from here. Facing you is the side New Horizons saw only from far off.",
      dayNote: `How a day works here: Charon keeps one face to Pluto, so it turns once each time it goes round, every ${periodText(PLUTO_DAY_DAYS)}. ${PLUTO_SEASONS} With no air, the sky stays black all day, full of stars.`,
      eclipses:
        "Pluto covers the Sun only in the years when the Sun crosses Charon’s orbit, twice in each of Pluto’s years of 248 of ours: the last were from 1986 to 1989, and the next run from 2104 to 2113. Then Charon passes through Pluto’s shadow every time round, and Pluto covers the Sun for up to three hours, in the middle of the day on the side facing it. The rest of the time, the Sun never goes behind it.",
    },
  };

  /** A planet's size, and how long it takes to turn, for its moons' cards. */
  const planetSizeText = (id) =>
    GIANT[id.toLowerCase()]
      ? `${sig(GIANT[id.toLowerCase()].equatorKm * 2, 4)} km across the equator`
      : `${sig(ROCKY_PLANET_KM[id] * 2, 4)} km across`;
  const planetSpinText = (id) =>
    GIANT[id.toLowerCase()]
      ? hoursText(GIANT[id.toLowerCase()].spinDays)
      : id === "Pluto"
        ? periodText(PLUTO_SPIN_DAYS)
        : spinText();
  /** The size of a planet with ground whose moon you can stand on (Mars, Pluto). */
  const ROCKY_PLANET_KM = { Mars: MARS_RADIUS_KM, Pluto: PLUTO_RADIUS_KM };

  /** The moon you're standing on itself (Phobos, Deimos, or one of Jupiter's big four). */
  function moonWorldUnderfoot(s) {
    const { spot, sky } = s;
    const w = WORLDS[s.standingOn];
    const def = SATELLITES.find((m) => m.id === w.satellite);
    const facts = ON_MOON_WORLD[s.standingOn];
    // (Its three axes, or one, if it's as good as round.)
    const size = facts.size.map((x) => x.toLocaleString("en-GB")).join(" × ");
    const planet = w.orbits;
    const side = partlyUp(planetAboveOf(s)) ? `facing ${planet}` : `on the far side, away from ${planet}`;
    const planetKm = GIANT[planet.toLowerCase()]?.equatorKm ?? ROCKY_PLANET_KM[planet];
    return `<dl>
        <dt>You’re at</dt><dd>${esc(spot.name)}</dd>
        <dt>Latitude, longitude</dt><dd>${formatLatLon(spot.lat, spot.lon)}</dd>
        <dt>Here it’s</dt><dd>${sunUp(sky) ? "Day" : "Night"} · ${side}</dd>
        <dt>From the middle</dt><dd>${sig(distanceOn(w.radiusKm, spot, { lat: 0, lon: 0 }), 2)} km from 0° N 0° E, under ${planet}</dd>
      </dl>
      ${siteNote(s)}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${size} km${facts.size.length === 1 ? " across" : ""}${facts.lumpy ? " (drawn here as if it were round)" : ""}</dd>
        <dt>Gravity</dt><dd>${facts.gravity}</dd>
        <dt>Escape speed</dt><dd>${facts.escape}</dd>
        <dt>From ${planet}’s middle</dt><dd>${facts.orbitKm.toLocaleString("en-GB")} km, ${sig(facts.orbitKm - planetKm, 2)} km above its ${GIANT[planet.toLowerCase()] ? "clouds" : "ground"}</dd>
        <dt>Goes round ${planet} in</dt><dd>${periodText(def.periodDays)}</dd>
        <dt>A day</dt><dd>${dayText(w.day.days)}, sunrise to sunrise${facts.dayNote ? " near the equator" : ""}</dd>
      </dl>
      ${facts.about.map((t) => `<p class="note">${t}</p>`).join("\n      ")}</div>`;
  }

  /** The planet, from its moon you're standing on: Mars from Phobos, a quarter of the sky, always in the same place. */
  function planetFromItsMoon(s, p, full) {
    const f = fromYou(s).planets.find((x) => x.id === p.id) ?? p;
    // (Across a giant's equator, as the notes have it: Saturn's is a tenth wider than its average.)
    const equator = GIANT[p.id.toLowerCase()]?.equatorKm;
    const across = (equator ? 2 * Math.asin(equator / (f.dist * AU_KM)) : 2 * f.angularRadius) * R2D;
    const name = worldName(s);
    const seen = partlyUp(p);
    let html = `<dl>${position(p, null)}
      <dt>In the sky</dt><dd>${seen ? "Never moves: always here" : `Never seen from here, on the side of ${name} away from it`}</dd>
      <dt>Lit</dt><dd>${(f.phaseFraction * 100).toFixed(0)}%</dd></dl>`;
    if (!full) return html;
    const facts = ON_MOON_WORLD[s.standingOn];
    const days = WORLDS[s.standingOn].day.days;
    html += `<div class="section"><h4>Facts</h4><dl>
        <dt>Across the sky</dt><dd>${across < 10 ? across.toFixed(1) : across.toFixed(0)}°, ${Math.round(across / 0.52)} times as wide as the full Moon from home</dd>
        <dt>Distance</dt><dd>${sig(f.dist * AU_KM, 3)} km to its middle</dd>
        <dt>Size</dt><dd>${planetSizeText(p.id)}</dd>
        <dt>Turns once in</dt><dd>${planetSpinText(p.id)}</dd>
      </dl>
      <p class="note">${(clouded(s) && facts.planetNote) || facts.planetText || `${name} keeps one face to ${p.name}, so from this side ${p.name} never moves in the sky: it hangs ${facts.hangs}, while the stars, the Sun and the Earth wheel past behind it. Its light goes from full to new and back every ${dayText(days)}: full at midnight, when it lights the ground ${facts.shine}, and dark at noon, when the Sun is close behind it, and now and then goes behind it.`}</p>
      <p class="note">${facts.turning}</p></div>`;
    return html;
  }

  // Each moon from the one you're standing on: Mars's from each other, and Jupiter's from each of its big four.
  // (Saturn's from each other are worked out from their orbits: see siblingNote.)
  const FROM_SIBLING = {
    phobos: {
      Deimos:
        "From Phobos, Deimos is a brilliant star: nearest and full, brighter than Venus from home, and just big enough to make out as a tiny disc. Phobos turns once in under eight hours, and Deimos goes slowly round the other way, so it rises and sets about every 10 hours, and spends a while behind Mars.",
    },
    deimos: {
      Phobos:
        "From Deimos, Phobos is a brilliant star that never strays more than 24° from Mars: nearest and full, brighter than Venus from home, and just big enough to see its lumpy shape. It goes round Mars four times for each time Deimos does, so it swings from one side of Mars to the other and back about every 10 hours, crossing in front of Mars one way and going behind it the other. From the side of Deimos facing Mars, it never sets.",
    },
    io: {
      Europa:
        "From Io, Europa is a white disc: at its nearest, over the far side of Io from Jupiter, it’s a little wider than the full Moon from home, and at its furthest, beyond Jupiter, a third as wide. Io goes round twice for each time Europa does, so Europa drifts slowly back across the sky, rising and setting every three and a half days.",
      Ganymede:
        "From Io, Ganymede, the biggest moon in the Solar System, is a disc patched dark and light: at its nearest, over the far side of Io from Jupiter, about as wide as the full Moon from home. Io goes round four times for each time Ganymede does, so Ganymede rises and sets about every two and a third days.",
      Callisto:
        "From Io, Callisto is a dark disc, a third as wide as the full Moon from home at its nearest: the furthest out of the big four, going round in 17 days. Io laps it every two days, so it rises and sets every two days.",
      Amalthea:
        "From Io, Amalthea is a small dark red sliver that never strays more than 26° from Jupiter: it goes round closer in, and faster, crossing in front of Jupiter one way and going behind it the other about every 16 hours.",
      Thebe:
        "From Io, Thebe is a faint star that never strays more than 32° from Jupiter, swinging from one side of it to the other and back about every 26 hours.",
    },
    europa: {
      Io: "From Europa, Io never strays more than 39° from Jupiter: it goes round closer in, twice for each time Europa does, swinging from one side of Jupiter to the other and back every three and a half days. At its nearest, crossing in front of Jupiter, it’s one and a half times as wide as the full Moon from home, yellow and orange, its volcanoes’ dark spots just big enough to make out; then it goes behind Jupiter.",
      Ganymede:
        "From Europa, Ganymede, the biggest moon in the Solar System, is a disc patched dark and light: at its nearest, over the far side of Europa from Jupiter, it’s one and a half times as wide as the full Moon from home. Europa goes round twice for each time Ganymede does, so Ganymede drifts slowly back across the sky, rising and setting every seven days.",
      Callisto:
        "From Europa, Callisto is a dark disc, nearly half as wide as the full Moon from home at its nearest: the furthest out of the big four, going round in 17 days. Europa laps it every four and a half days.",
      Amalthea:
        "From Europa, Amalthea is a star that never strays more than 16° from Jupiter, crossing in front of it one way and going behind it the other about every 14 hours.",
      Thebe:
        "From Europa, Thebe is a faint star that never strays more than 20° from Jupiter, swinging from one side of it to the other and back about every 20 hours.",
    },
    ganymede: {
      Io: "From Ganymede, Io never strays more than 23° from Jupiter: it goes round four times for each time Ganymede does, swinging from one side of Jupiter to the other and back about every two and a third days, crossing in front of it one way and going behind it the other. At its nearest, in front of Jupiter, it’s a yellow disc nearly two thirds as wide as the full Moon from home.",
      Europa:
        "From Ganymede, Europa never strays more than 39° from Jupiter: it goes round twice for each time Ganymede does, swinging from one side of Jupiter to the other and back every seven days. At its nearest, crossing in front of Jupiter, it’s a white disc nearly as wide as the full Moon from home.",
      Callisto:
        "From Ganymede, Callisto is a dark disc: at its nearest, over the far side of Ganymede from Jupiter, two thirds as wide as the full Moon from home. Ganymede laps it every twelve and a half days, so it rises and sets every twelve and a half days.",
      Amalthea:
        "From Ganymede, Amalthea is a star that never strays more than 10° from Jupiter, crossing in front of it one way and going behind it the other about every 13 hours.",
      Thebe:
        "From Ganymede, Thebe is a faint star that never strays more than 12° from Jupiter, swinging from one side of it to the other and back about every 18 hours.",
    },
    callisto: {
      Io: "From Callisto, Io never strays more than 13° from Jupiter, swinging from one side of it to the other and back about every two days, crossing in front of it one way and going behind it the other. At its nearest it’s a tiny yellow disc, a quarter as wide as the full Moon from home.",
      Europa:
        "From Callisto, Europa never strays more than 21° from Jupiter, swinging from one side of it to the other and back every four and a half days. At its nearest, crossing in front of Jupiter, it’s a tiny white disc, a quarter as wide as the full Moon from home.",
      Ganymede:
        "From Callisto, Ganymede, the biggest moon in the Solar System, never strays more than 35° from Jupiter, swinging from one side of it to the other and back every twelve and a half days. At its nearest, crossing in front of Jupiter, it’s a disc patched dark and light, nearly three quarters as wide as the full Moon from home.",
      Amalthea:
        "From Callisto, Amalthea is a star that never strays more than 6° from Jupiter, crossing in front of it one way and going behind it the other about every 12 hours.",
      Thebe:
        "From Callisto, Thebe is a faint star that never strays more than 7° from Jupiter, swinging from one side of it to the other and back about every 17 hours.",
    },
  };

  // How Saturn's and Uranus's moons look from each other, at their nearest (see siblingNote).
  const MOON_LOOKS = {
    Mimas: "a grey-white disc",
    Enceladus: "a brilliant white disc",
    Tethys: "a white disc",
    Dione: "a pale grey disc",
    Rhea: "a pale grey disc",
    Titan: "a dull orange ball",
    Iapetus: "a disc, half bright and half dark",
    Miranda: "a grey disc",
    Ariel: "a pale grey disc",
    Umbriel: "a dark grey disc",
    Titania: "a grey disc",
    Oberon: "a dark grey disc",
  };
  /** How wide something `deg` across looks, beside the full Moon from home: "twice as wide as", "a third as wide as". */
  function asWideAsTheMoon(deg) {
    const r = deg / 0.52;
    if (r >= 1.25) {
      const halves = Math.round(r * 2) / 2;
      const times = { 1.5: "one and a half times", 2: "twice" }[halves] ?? `${halves} times`;
      return `${times} as wide as the full Moon from home`;
    }
    if (r >= 0.85) return "about as wide as the full Moon from home";
    const FRACTIONS = [
      [3 / 4, "three quarters"],
      [2 / 3, "two thirds"],
      [1 / 2, "half"],
      [2 / 5, "two fifths"],
      [1 / 3, "a third"],
      [1 / 4, "a quarter"],
      [1 / 5, "a fifth"],
      [1 / 6, "a sixth"],
      [1 / 8, "an eighth"],
      [1 / 10, "a tenth"],
      [1 / 15, "a fifteenth"],
      [1 / 20, "a twentieth"],
    ];
    const [, words] = FRACTIONS.reduce((a, b) => (Math.abs(Math.log(b[0] / r)) < Math.abs(Math.log(a[0] / r)) ? b : a));
    return `${words} as wide as the full Moon from home`;
  }
  /**
   * One of Saturn's moons, from another, or one of Uranus's: worked out from their orbits
   * (there are 42 pairs, and 20). One closer in swings from side to side of the planet, crossing in front of it
   * one way and going behind it the other; one further out rises and sets as yours laps
   * it. Either way, how wide it is at its nearest, beside the full Moon from home.
   */
  function siblingNote(world, m, ms) {
    const you = SATELLITES.find((x) => x.id === WORLDS[world].satellite);
    const a = you.orbit.a;
    const b = m.def.orbit.a;
    const lapDays = 1 / Math.abs(1 / m.def.periodDays - 1 / you.periodDays);
    // (Roughly: "36 hours", "6 days 2 hours".)
    const lap = lapDays < 2 ? `${Math.round(lapDays * 24)} hours` : periodText(lapDays);
    const nearestKm = Math.abs(a - b);
    const across = ((2 * (m.def.seenKm ?? m.def.radiusKm)) / nearestKm) * R2D;
    // (Under a minute of arc, the eye can't make it out as a disc.)
    const looks =
      across * 60 < 1 ? "a star, too small to see as a disc by eye" : `${MOON_LOOKS[m.id]}, ${asWideAsTheMoon(across)}`;
    const from = `From ${WORLDS[world].name}`;
    const haze = world === "titan" ? " From Titan’s ground, though, the haze hides it." : "";
    const planet = m.parent;
    if (b < a) {
      const strays = Math.round(Math.asin(b / a) * R2D);
      // (From Iapetus, whose path is tipped about 15° to the others', the further out ones pass
      // above or below its planet more often than across it: past √2 of its radius, more than half
      // the times round, as the share that cross is (2/π)·asin(radius / how far off they pass).)
      const tilt = orbitTilt(you, m.def, ms);
      if (b * Math.sin(tilt / R2D) > GIANT[planet.toLowerCase()].equatorKm * Math.SQRT2) {
        return `${from}, ${m.name} never strays more than ${strays}° from ${planet}: it goes round closer in, swinging from one side of ${planet} to the other and back every ${lap}. Its path is tipped ${Math.round(tilt)}° to ${WORLDS[world].name}’s, so it mostly passes above or below ${planet}, crossing in front of it or going behind it only when it’s near where the two paths cross. At its nearest, it’s ${looks}.${haze}`;
      }
      return `${from}, ${m.name} never strays more than ${strays}° from ${planet}: it goes round closer in, swinging from one side of ${planet} to the other and back every ${lap}, crossing in front of it one way and going behind it the other. At its nearest, in front of ${planet}, it’s ${looks}.${haze}`;
    }
    return `${from}, ${m.name} is ${looks} at its nearest, over the far side of ${WORLDS[world].name} from ${planet}. ${WORLDS[world].name} laps it every ${lap}, so it rises and sets every ${lap}.${haze}`;
  }

  /** One moon of the planet, seen from the moon of it you're on: Deimos from Phobos, Europa from Io. */
  function moonFromMoon(s, m) {
    const toSun = s.sky.sun.vecAU.clone().sub(m.vecAU);
    const lit = (1 + Math.cos(toSun.angleTo(m.vecAU.clone().negate()))) / 2;
    const f = moonsOf(fromYou(s), m.parent).find((x) => x.id === m.id) ?? m; // (from where you really are)
    const seenKm = m.def.seenKm ?? m.def.radiusKm; // (Titan's haze top)
    const [a, b, c] = m.def.shapeKm ?? [seenKm, seenKm, seenKm];
    const seen = ((2 * b) / (f.dist * AU_KM)) * R2D * 60;
    const note =
      FROM_SIBLING[s.standingOn]?.[m.id] ?? (MOON_LOOKS[m.id] ? siblingNote(s.standingOn, m, s.ms) : undefined);
    return `<dl>${position(m, null)}
        <dt>Phase</dt><dd>${(lit * 100).toFixed(0)}% lit${shadowText(m, m.parent)}${m.behind ? `, behind ${m.parent}` : ""}</dd>
        ${moonRows(s, m.id, moonTowards(m.id), { type: "satellite", id: m.id, name: m.name }, SIBLING_SEARCH[s.standingOn])}</dl>
      <div class="section"><h4>Facts</h4><dl>
        <dt>Brightness</dt><dd>mag ${f.mag.toFixed(1)}</dd>
        <dt>Apparent size</dt><dd>${seen < 1 ? `${(seen * 60).toFixed(0)}″` : seen < 60 ? `${seen.toFixed(1)}′` : `${(seen / 60).toFixed(2)}°`}</dd>
        <dt>Distance</dt><dd>${sig(f.dist * AU_KM, 3)} km</dd>
        <dt>Goes round ${m.parent} in</dt><dd>${periodText(m.def.periodDays)}</dd>
        <dt>Size</dt><dd>${m.def.shapeKm ? `${sig(2 * a, 3)} × ${sig(2 * b, 3)} × ${sig(2 * c, 3)} km` : `${sig(m.def.radiusKm * 2, 4)} km across${m.def.seenKm ? `, ${sig(m.def.seenKm * 2, 3)} to the top of its haze` : ""}`}</dd>
      </dl>
      ${note ? `<p class="note">${note}</p>` : ""}</div>`;
  }

  /** The overview, standing on Phobos, Deimos, or one of Jupiter's or Saturn's big moons. */
  function moonWorldOverview(s) {
    const { sky, spot } = s;
    const planet = planetAboveOf(s);
    const others = moonsOf(sky, planet.id).filter((m) => m.id !== WORLDS[s.standingOn].satellite);
    const visible = sky.planets
      // (Not the ones behind the planet, a quarter of the sky from Phobos.)
      .filter(
        (p) => p !== planet && p.alt > 0 && p.mag < 6 && p.trueDir.angleTo(planet.trueDir) >= planet.angularRadius
      )
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    const where = (o) =>
      o.behind
        ? `Behind ${planet.name}`
        : o.alt < 0
          ? "Below the horizon"
          : `${compassPoint(o.az)}, ${o.alt.toFixed(0)}° up${shadowText(o, planet.name)}`;
    const link = (o) =>
      `<button class="jump" data-select="satellite" data-id="${o.id}" title="Look at ${o.name}">${o.name}</button>`;
    // (One other moon, from Phobos or Deimos: a section of its own. Several, from Io: a list.
    // None, from Triton: Neptune's others are too small to be in the planetarium.)
    // (Over Titan: above, in or under its haze.)
    const word = cloudWord(s);
    const level = WORLDS[s.standingOn].clouds
      ? ({ above: `above the ${word}`, in: `in the ${word}`, below: `under the ${word}` }[s.clouds] ?? "")
      : "";
    const moons = !others.length
      ? ""
      : others.length === 1
        ? `<div class="section"><h4>${link(others[0])}</h4><dl><dt>Now</dt><dd>${where(others[0])}</dd></dl></div>`
        : `<div class="section"><h4>${clouded(s) ? `Moons, behind the ${word}` : "Moons"}</h4><dl>${others.map((o) => `<dt>${link(o)}</dt><dd>${where(o)}</dd>`).join("")}</dl></div>`;
    return {
      head: `<div class="info-heading"><h3>${esc(spot.name)}</h3><p class="kind">On ${worldName(s)} · ${sunUp(sky) ? "day" : "night"}${level ? ` · ${level}` : ""}</p></div>`,
      body: `${siteNote(s)}
      ${behindClouds(s, "the Sun, the stars or anything else in the sky")}
      <div class="section"><h4><button class="jump" data-select="planet" data-id="${planet.id}" title="Look at ${planet.name}">${planet.name}</button></h4>${planetFromItsMoon(s, planet, false)}</div>
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunOnMoonWorld(s, false)}</div>
      ${moons}
      <div class="section"><h4><button class="jump" data-select="earth" title="Look at the Earth">Earth</button></h4>${earthFromPlanet(s, false)}</div>
      <div class="section"><h4>${clouded(s) ? `Planets up now, behind the ${word}` : "Planets up now"}</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to choose somewhere else on ${worldName(s)}, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  /** Venus itself, while you're standing on it (or in or above its clouds). */
  function venusUnderfoot(s) {
    const { spot, sky, ms } = s;
    const fromSun = A.HelioVector(Body.Venus, new Date(ms)).Length() * AU_KM;
    return `<dl>
        <dt>You’re at</dt><dd>${esc(spot.name)}</dd>
        <dt>Latitude, longitude</dt><dd>${formatLatLon(spot.lat, spot.lon)}</dd>
        <dt>Here it’s</dt><dd>${sunUp(sky) ? "Day" : "Night"}</dd>
        <dt>From the middle</dt><dd>${sig(distanceOn(VENUS_RADIUS_KM, spot, { lat: 0, lon: 0 }), 3)} km from 0° N 0° E</dd>
      </dl>
      ${siteNote(s)}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${sig(VENUS_RADIUS_KM * 2, 4)} km across, nearly as big as the Earth</dd>
        <dt>Gravity</dt><dd>Nine tenths of the Earth’s</dd>
        <dt>Air</dt><dd>Carbon dioxide, ${VENUS_GROUND.bar} times as thick as at home</dd>
        <dt>At the ground</dt><dd>${VENUS_GROUND.celsius} °C, day and night</dd>
        <dt>Clouds</dt><dd>48 to 70 km up, of sulphuric acid</dd>
        <dt>From the Sun</dt><dd>${(fromSun / 1e6).toFixed(1)} million km now (107–109 over its year)</dd>
        <dt>A year</dt><dd>${Math.round(VENUS_YEAR_DAYS)} Earth days round the Sun</dd>
        <dt>Turns once in</dt><dd>${Math.round(VENUS_SPIN_DAYS)} Earth days, backwards</dd>
        <dt>A day</dt><dd>${Math.round(VENUS_DAY_DAYS)} Earth days, sunrise to sunrise</dd>
      </dl>
      <p class="note">The planet nearest the Earth, and the most like it in size, but its thick air of carbon dioxide traps the Sun’s heat, so it’s the hottest planet of all, hotter even than Mercury. Standing on the ground here would feel like being 900 m under the sea.</p>
      <p class="note">Its clouds race round it in four days, sixty times as fast as it turns, in winds of 100 m a second, while down at the ground the air barely moves.</p></div>`;
  }

  /** The overview, on Venus: what you could see, if it weren't for the clouds. */
  function venusOverview(s) {
    const { sky, spot } = s;
    const visible = sky.planets
      .filter((p) => p.alt > 0 && p.mag < 6)
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    const where = { above: "above the clouds", in: "in the clouds", below: "under the clouds" }[s.clouds] ?? "";
    return {
      head: `<div class="info-heading"><h3>${esc(spot.name)}</h3><p class="kind">On Venus · ${sunUp(sky) ? "day" : "night"}${where ? ` · ${where}` : ""}</p></div>`,
      body: `${siteNote(s)}
      ${behindClouds(s, "the Sun, the stars or anything else in the sky")}
      <div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunOnPlanet(s, false)}</div>
      <div class="section"><h4><button class="jump" data-select="earth" title="Look at the Earth">Earth</button></h4>${earthFromPlanet(s, false)}</div>
      <div class="section"><h4>${clouded(s) ? "Planets up now, behind the clouds" : "Planets up now"}</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      <p class="note">Times are as back home in ${esc(s.loc.name)}, like the clock. Tap the place name at the top to choose somewhere else on Venus, or go back from the Earth’s card.</p>`,
      foot: "",
    };
  }

  /** When the Earth's next nearest the Sun, or furthest from it. */
  function apsisRow(s) {
    const a = cached(`apsis|${Math.floor(s.ms / DAY)}`, () =>
      A.SearchPlanetApsis(Body.Earth, A.MakeTime(new Date(s.ms)))
    );
    const what = a.kind === 0 ? "Nearest the Sun" : "Furthest from the Sun";
    return `<dt>${what}</dt><dd>${formatShortDate(a.time.date.getTime(), s.loc)} · ${(a.dist_km / 1e6).toFixed(1)} M km</dd>`;
  }

  function moonDetails(s, full) {
    // On it (or up above it).
    if (onMoon(s)) return s.below ? earthDetails(s.below) : moonUnderfoot(s);
    if (onPlanet(s)) return moonFromPlanet(s, full);
    const { sky, loc, ms } = s;
    const obs = sky.obs;
    const start = startOfLocalDay(ms, loc);
    const moon = sky.moon;
    const rs = cached(`moon|${start}|${loc.lat.toFixed(3)}|${loc.lon.toFixed(3)}`, () =>
      riseSet(Body.Moon, obs, start)
    );
    const headInner = `${phaseIcon(moon.phaseAngle, loc.lat < 0, moon.litAngle)}<div>
      <strong>${phaseName(moon.phaseAngle)}</strong><br><span class="kind">${(moon.phaseFraction * 100).toFixed(0)}% lit</span></div>`;
    // In the overview the phase is a button that takes you to the Moon.
    const head = full
      ? `<div class="info-head">${headInner}</div>`
      : `<button class="info-head jump" data-select="moon" title="Look at the Moon">${headInner}</button>`;
    let html = `${head}<dl>${position(moon, s.skyline)}${moonEclipseRow(moon)}${riseSetRows(rs, loc, bodyRef(Body.Moon, obs), MOON)}${skylineRow(Body.Moon, s, start, 0.26, MOON)}</dl>`;
    if (!full) return html;
    const phases = cached(`quarters|${Math.floor(ms / 3600000)}`, () => {
      const list = [];
      let q = A.SearchMoonQuarter(new Date(ms));
      for (let i = 0; i < 4; i++) {
        list.push(q);
        q = A.NextMoonQuarter(q);
      }
      const prevNew = A.SearchMoonPhase(0, new Date(ms - 30 * 86400000), 31);
      let age = prevNew ? (ms - prevNew.date.getTime()) / 86400000 : null;
      if (age !== null && age > 29.6) age -= 29.53;
      return { list, age };
    });
    const qn = ["New Moon", "First quarter", "Full Moon", "Last quarter"];
    const lunar = eclipses(s).lunar;
    html += `<div class="section"><h4>Coming up</h4><dl>
      ${phases.list.map((q) => `<dt>${qn[q.quarter]}</dt><dd>${formatDateTime(q.time.date.getTime(), loc)}</dd>`).join("")}
    </dl></div>
    <div class="section"><h4>Lunar eclipses here</h4>${lunar.length ? `<dl>${lunar.map((e) => lunarRow(e, loc)).join("")}</dl>` : "<p class=note>None in the next few years.</p>"}
      <p class="note">The Moon goes dark and red in the Earth’s shadow, lit only by sunlight bent through the Earth’s air.</p></div>
    <div class="section"><h4>Facts</h4><dl>
      ${phases.age !== null ? `<dt>Age</dt><dd>${phases.age.toFixed(1)} days</dd>` : ""}
      <dt>Distance</dt><dd>${Math.round(fromYou(s).moon.dist * AU_KM).toLocaleString()} km</dd>
      <dt>Light travel time</dt><dd>${((fromYou(s).moon.dist * AU_KM) / LIGHT_SPEED_KM_S).toFixed(2)} s</dd>
      <dt>Size</dt><dd>${sig(MOON_RADIUS_KM * 2, 4)} km across</dd>
      <dt>Apparent size</dt><dd>${(fromYou(s).moon.angularRadius * 2 * R2D * 60).toFixed(1)}′</dd>
      <dt>Brightness</dt><dd>mag ${fromYou(s).moon.mag.toFixed(1)}</dd>
    </dl>
    <p class="note">The phase is just geometry: you always see the half of the Moon facing the Sun, from a changing angle.</p>
    <p class="note">It always turns the same face to us: it spins once each time it goes round. And it’s slowly drifting away, about 3.8 cm a year, as the tides it raises slow the Earth’s spin.</p></div>`;
    return html;
  }

  function planetDetails(s, p) {
    const { sky, loc, ms } = s;
    const obs = sky.obs;
    const start = startOfLocalDay(ms, loc);
    const body = Body[p.id];
    const planet = { type: "planet", id: p.id, name: p.name };
    const riseRows = offEarth(s)
      ? moonRows(s, p.id, towardsOf(s, body), planet)
      : (() => {
          const rs = cached(`${p.id}|${start}|${loc.lat.toFixed(3)}|${loc.lon.toFixed(3)}`, () =>
            riseSet(body, obs, start)
          );
          return riseSetRows(rs, loc, bodyRef(body, obs), planet) + skylineRow(body, s, start, 0, planet);
        })();
    // (From Mercury, as seen from there.)
    const elong = onPlanet(s) ? p.trueDir.angleTo(sky.sun.trueDir) * R2D : A.AngleFromSun(body, new Date(ms));
    const con = A.Constellation(p.ra, p.dec);
    // (Its distance, size and so on from where you really are.)
    const f = fromYou(s).planets.find((x) => x.id === p.id) ?? p;
    const visible = f.mag < 6;
    const lightMin = (f.dist * AU_KM) / LIGHT_SPEED_KM_S / 60;
    return `<dl>${position(p, s.skyline)}${riseRows}</dl>
      <div class="section"><h4>Facts</h4><dl>
        <dt>Brightness</dt><dd>mag ${f.mag.toFixed(1)}${visible ? "" : " (needs a telescope)"}</dd>
        <dt>Distance</dt><dd>${f.dist.toFixed(3)} AU · ${((f.dist * AU_KM) / 1e6).toFixed(0)} M km</dd>
        <dt>Light travel time</dt><dd>${lightMin < 60 ? `${lightMin.toFixed(1)} min` : formatDuration(lightMin)}</dd>
        <dt>Size</dt><dd>${sig(PLANETS.find((x) => x.id === p.id).radiusKm * 2, 4)} km across</dd>
        <dt>Apparent size</dt><dd>${(f.angularRadius * 2 * R2D * 3600).toFixed(1)}″</dd>
        <dt>Lit</dt><dd>${(f.phaseFraction * 100).toFixed(0)}%</dd>
        <dt>Angle from Sun</dt><dd>${elong.toFixed(0)}°</dd>
        <dt>In</dt><dd>${esc(con.name)}</dd>
        <dt>Against the stars</dt><dd>${goingBackwards(p.id, ms, s.standingOn) ? "Going backwards (west)" : "Moving east, as usual"}</dd>
        ${onPlanet(s) ? "" : nextBestRow(p.id, s)}
      </dl>
      ${clouded(s) ? behindClouds(s, esc(p.name)) : elong < 15 ? `<p class="note">${esc(p.name)} is too close to the Sun to see right now.</p>` : ""}
      ${planetNote(s, p)}</div>
      ${p.id in MOONS_OF ? moonsSection(s, p) : ""}`;
  }

  const INNER = new Set(["Mercury", "Venus"]);

  /**
   * Whether a planet seems to go backwards (west) against the stars at `ms`: the
   * Earth overtaking it (or, for Mercury and Venus, it overtaking the Earth). From
   * Mercury (`from`), it's Mercury doing the overtaking, or being overtaken.
   */
  function goingBackwards(id, ms, from = "earth") {
    const seen = (t) => {
      // (From Phobos or Deimos, as from Mars.)
      const planet = WORLDS[from]?.planet ?? WORLDS[from]?.orbits;
      if (!planet) return A.GeoVector(Body[id], new Date(t), true);
      const a = A.HelioVector(Body[id], new Date(t));
      const b = A.HelioVector(Body[planet], new Date(t));
      return new A.Vector(a.x - b.x, a.y - b.y, a.z - b.z, a.t);
    };
    const lon = (t) => A.Ecliptic(seen(t)).elon;
    const d = lon(ms + DAY / 2) - lon(ms - DAY / 2);
    return ((d + 540) % 360) - 180 < 0;
  }

  /**
   * When a planet's next best for seeing: Mercury and Venus furthest from the Sun
   * in our sky, the others opposite the Sun (up all night, and nearest).
   */
  function nextBestRow(id, s) {
    const { ms, loc } = s;
    const day = Math.floor(ms / DAY);
    if (INNER.has(id)) {
      const e = cached(`elong|${id}|${day}`, () => A.SearchMaxElongation(Body[id], new Date(ms)));
      return `<dt>Furthest from the Sun</dt><dd>${formatShortDate(e.time.date.getTime(), loc)}, ${e.visibility} sky, ${e.elongation.toFixed(0)}°</dd>`;
    }
    const t = cached(`opp|${id}|${day}`, () => A.SearchRelativeLongitude(Body[id], 0, new Date(ms)).date.getTime());
    return `<dt>Next opposite the Sun</dt><dd>${formatYearDate(t, loc)}</dd>`;
  }

  /** A little more about each planet: some of it about how it is right now. */
  function planetNote(s, p) {
    const year = new Date(s.ms).getUTCFullYear();
    const note = (text) => `<p class="note">${text}</p>`;
    // (From another planet, what's said of Venus and Mars from the Earth isn't so.)
    if (s.standingOn === "mercury" && p.id === "Venus") return venusFromMercury(s, p);
    if (onPlanet(s) && (p.id === "Mars" || p.id === "Venus")) return "";
    switch (p.id) {
      case "Mercury":
        return note(
          "The smallest planet, and the quickest, round the Sun in 88 days. It spins so slowly that a day there, sunrise to sunrise, lasts two of its years. Always near the Sun in our sky, it’s easiest to catch when it’s furthest from it, low in the twilight."
        );
      case "Venus": {
        const lit = p.phaseFraction;
        const now =
          lit < 0.5
            ? `Right now it’s on our side of the Sun: big (${(p.angularRadius * 2 * R2D * 3600).toFixed(0)}″) but only ${(lit * 100).toFixed(0)}% lit, a crescent in a telescope.`
            : `Right now it’s far round the Sun from us: small (${(p.angularRadius * 2 * R2D * 3600).toFixed(0)}″) but ${(lit * 100).toFixed(0)}% lit.`;
        return note(
          `${now} Galileo saw it go through phases like the Moon’s in 1610, growing as it thinned: proof that it goes round the Sun, not the Earth. It spins backwards, so slowly that one turn takes longer than its year.`
        );
      }
      case "Mars":
        return note(
          `${goingBackwards("Mars", s.ms) ? "Right now Mars is going backwards against the stars: the Earth, on the inside track, is overtaking it." : "Every two years or so, when the Earth overtakes it on the inside track, Mars seems to go backwards against the stars for a couple of months."} That loop puzzled astronomers for thousands of years, until it was seen that the Earth goes round the Sun too.`
        );
      case "Jupiter": {
        const lightMin = (p.dist * AU_KM) / LIGHT_SPEED_KM_S / 60;
        const later = lightMin - CLOSEST_JUPITER_MIN;
        return note(
          `In 1676 Ole Rømer noticed that Io’s eclipses came late when Jupiter was far from us, and early when it was near, and worked out why: light takes time to get here. It was the first measure of the speed of light. Right now Jupiter’s light takes ${lightMin.toFixed(0)} minutes, so we see its moons’ eclipses ${later.toFixed(0)} minutes later than we would at its very closest.`
        );
      }
      case "Saturn":
        return saturnNote(s, p, year);
      case "Uranus":
        return (
          note(
            "The first planet found with a telescope: William Herschel saw it in 1781 and at first took it for a comet."
          ) + uranusNote(s, p)
        );
      case "Neptune":
        return note(
          "Found by maths: in 1846 Urbain Le Verrier worked out where an unseen planet must be, from how it tugged on Uranus, and Johann Galle found it that night. Galileo had drawn it beside Jupiter in 1612, taking it for a star. It first got back round the Sun to where it was found in 2011."
        );
      case "Pluto":
        return plutoNote(s, year);
      default:
        return "";
    }
  }

  /** Venus seen from Mercury: further out from the Sun, and so at its brightest opposite it. */
  function venusFromMercury(s, p) {
    const lit = p.phaseFraction;
    return `<p class="note">From Mercury, Venus is a planet further out from the Sun, so it’s at its best opposite the Sun, full and up all night, only 40 to 60 million km away. Then it’s the brightest thing in the sky after the Sun: at its very best about magnitude −8, some fifteen times as bright as it ever looks from the Earth. Right now it’s ${(lit * 100).toFixed(0)}% lit.</p>`;
  }

  // Jupiter at its very closest (perihelion, at opposition): 3.95 AU, in light-minutes.
  const CLOSEST_JUPITER_MIN = (3.95 * AU_KM) / LIGHT_SPEED_KM_S / 60;

  /** "we saw them … in 2007" or "we'll see them … in 2049", told from the year you're looking at. */
  const tense = (year, y, what) =>
    year < y
      ? `we’ll see them ${what} in ${y}`
      : year > y
        ? `we saw them ${what} in ${y}`
        : `this year they’re ${what}`;
  const andList = (parts) => parts.join(", ").replace(/, ([^,]*)$/, ", and $1");

  /** Saturn's rings, tipped like its equator, open and close as it goes round the Sun. */
  function saturnNote(s, p, year) {
    // How far the rings are open to us: 0° edge-on, at most about 27°.
    const open = Math.asin(Math.abs(planetPole("Saturn", s.sky).dot(p.trueDir))) * R2D;
    const now =
      open < 4
        ? `Right now its rings are almost edge-on to us (${open.toFixed(0)}°), so thin they nearly vanish`
        : open > 22
          ? `Right now its rings are wide open to us (${open.toFixed(0)}°)`
          : `Right now its rings are ${open.toFixed(0)}° open to us`;
    const when = andList([tense(year, 2025, "edge-on"), tense(year, 2032, "widest"), tense(year, 2039, "edge-on")]);
    return `<p class="note">${now}. Saturn is tipped over 27°, and its rings with it, so as it goes round the Sun, every 29 years, we see them from above, edge-on, then from below: ${when}. It’s so light for its size that it would float in water.</p>`;
  }

  /** How far round the Sun Pluto has got since it was found. */
  function plutoNote(s, year) {
    const FOUND = Date.UTC(1930, 1, 18);
    let since;
    // (How far round it's gone: in 2178, only a little once it's got back.)
    const swept = () =>
      (A.EclipticLongitude(Body.Pluto, new Date(s.ms)) - A.EclipticLongitude(Body.Pluto, new Date(FOUND)) + 360) % 360;
    if (s.ms < FOUND) since = "Clyde Tombaugh will find it in 1930, on photographs taken weeks apart.";
    else if (year > 2178 || (year === 2178 && swept() < 180))
      since = "Clyde Tombaugh found it in 1930, and in 2178 it got back round the Sun to where it was found.";
    else {
      since = `Clyde Tombaugh found it in 1930, spotting it move between photographs taken weeks apart. Since then it has gone ${(swept() / 3.6).toFixed(0)}% of the way round the Sun: it gets back to where it was found in 2178.`;
    }
    return `<p class="note">${since} Its oval orbit brings it closer to the Sun than Neptune for 20 years in every 248: last from 1979 to 1999.</p>`;
  }

  /**
   * Uranus spins on its side, and its moons go round its equator, so how we see their
   * orbits changes over its 84-year year: as circles round a solstice (2030), as lines
   * at an equinox (2007, 2049).
   */
  function uranusNote(s, p) {
    // How far its pole points towards us (or away): 1 straight at us, 0 side-on.
    const towards = Math.abs(planetPole("Uranus", s.sky).dot(p.trueDir));
    const seen =
      towards > 0.8
        ? "Its pole points nearly our way just now, so we see its moons’ orbits almost face-on, as circles"
        : towards < 0.3
          ? "Its side faces us just now, so we see its moons’ orbits almost edge-on, as lines"
          : "Just now we see its moons’ orbits at a slant, as ovals";
    // Told from the year you're looking at.
    const year = new Date(s.ms).getUTCFullYear();
    const when = andList([tense(year, 2007, "edge-on"), tense(year, 2030, "face-on"), tense(year, 2049, "edge-on")]);
    return `<p class="note">Uranus spins on its side, tipped over by 98°, perhaps by a giant collision long ago, and its moons go round its equator, tipped over with it. ${seen}. That changes over its 84 years round the Sun: ${when}.</p>`;
  }

  // When a moon next crosses its planet, casts its shadow on it, and so on. Every
  // event from a few days back to three weeks ahead is worked out at once (tens of
  // milliseconds), so scrubbing back and forth through time doesn't search again.
  const DAY = 86400000;
  const MOON_DAYS = 20;
  const moonMemo = new Map();
  /**
   * `from`: "itself", as they happen on the moon (standing on it), or "planet", as they
   * happen on its planet (standing there), not as seen from the Earth, minutes or hours later.
   */
  function moonEvents(id, ms, from = "earth") {
    const { parent } = SATELLITES.find((x) => x.id === id);
    // (Worked out again once Saturn's rings are in, for their shadow: see setRingsOf.)
    const key = `${id}|${from}|${ringsIn(parent)}`;
    let m = moonMemo.get(key);
    // (A day back from the window's start finds when one going on began.)
    if (!m || ms < m.from + DAY || ms > m.until - MOON_DAYS * DAY) {
      const start = ms - 3 * DAY;
      const until = ms + (MOON_DAYS + 3) * DAY;
      const seenFrom = { itself: fromTheMoon(id), planet: fromThePlanet(parent) }[from];
      m = { from: start, until, all: moonEventsBetween(id, start, until, seenFrom ? { seenFrom } : {}) };
      moonMemo.set(key, m);
    }
    return nextMoonEvents(m.all, ms, MOON_DAYS);
  }

  const moonEventLabels = (planet) => [
    ["shadow", `Its shadow on ${planet}`],
    ["transit", `Crosses ${planet}`],
    ["eclipse", `In ${planet}’s shadow`],
    // (Saturn's rings' shadow reaches some of its moons now and then, near its equinoxes:
    // Uranus's, hardly ever. See shadowOnMoons in rings.js.)
    ...(RING_SYSTEMS[planet]?.shadowOnMoons ? [["rings", `In the shadow of ${planet}’s rings`]] : []),
    ["hidden", `Behind ${planet}`],
  ];
  /**
   * For a moon half faded or more (see moonsOf): ", dark in Saturn’s shadow", or ", in
   * the shadow of Saturn’s rings" (", dark in…" if they hide the Sun), or "".
   */
  const shadowText = (m, planet) =>
    m.light >= 0.5
      ? ""
      : m.light / m.ringLight < 0.5
        ? `, dark in ${planet}’s shadow`
        : `, ${m.light < 0.02 ? "dark " : ""}in the shadow of ${planet}’s rings`;

  function moonEventRow(key, label, e, s) {
    if (!e) return `<dt>${label}</dt><dd>Not in the next 20 days</dd>`;
    const { loc, ms } = s;
    // (Each end goes there, looking as you are.)
    const go = (t) =>
      `<button class="jump" data-when="${t}" title="Go to ${formatTime(t, loc)} and look">${formatTime(t, loc)}</button>`;
    if (e.start <= ms) return `<dt>${label}</dt><dd>Now, until ${go(e.end)}</dd>`;
    return `<dt>${label}</dt><dd>${formatShortDate(e.start, loc)}, ${go(e.start)} – ${go(e.end)}</dd>`;
  }

  /** Where a moon is, as you see it: "1.0′ east of Jupiter", "Hidden behind Jupiter", … */
  function moonWhere(m, planet, sky) {
    // Which side of the planet it's on, on the sky: east is the way the Earth turns.
    const sep = m.trueDir.angleTo(planet.trueDir) * R2D * 60;
    const ra = (planet.ra * 15) / R2D;
    const eqj = m.offsetAU.clone().applyMatrix4(sky.eqjToWorld.clone().transpose());
    const side = -eqj.x * Math.sin(ra) + eqj.y * Math.cos(ra) >= 0 ? "east" : "west";
    const name = planet.name;
    if (m.behind) return `Hidden behind ${name}`;
    if (m.inFront) return `Crossing in front of ${name}`;
    if (m.light < 0.5 && m.light / m.ringLight >= 0.5)
      return `In the shadow of ${name}’s rings${m.light < 0.02 ? ", dark" : ""}`;
    if (m.light < 0.5)
      return `In ${name}’s shadow${m.light < 0.02 ? ", dark" : m.entering ? ", fading out" : ", lighting up"}`;
    const shadow =
      m.light < 0.98
        ? m.entering
          ? ", going into its shadow"
          : ", coming out of its shadow"
        : glare(m, planet) >= 4
          ? ", lost in its glare"
          : "";
    return `${sep < 1 ? `${(sep * 60).toFixed(sep < 0.1 ? 1 : 0)}″` : `${sep.toFixed(1)}′`} ${side} of ${name}${shadow}`;
  }

  // How many moons each planet has, and why only these few are here.
  const MOONS_NOTE = {
    Mars: "Mars has just these two little moons. They’re so small, and so close to bright Mars, that they’re hard to see even in a big telescope.",
    Jupiter:
      "Jupiter has at least 115 known moons. The planetarium has the four big Galilean moons, little Amalthea and Thebe close in (lost in Jupiter’s glare in all but big telescopes) and Himalia and Elara far out: the rest are far too faint to see without a very big telescope.",
    Saturn:
      "Saturn has nearly three hundred known moons. Only its seven big, round ones are in the planetarium: the rest are small and faint, or lost in the glare of Saturn and its rings.",
    Uranus:
      "Uranus has nearly thirty known moons. Only the five big ones are in the planetarium: the rest are small, dark and far too faint.",
    Neptune:
      "Neptune has sixteen known moons. Only Triton, by far the biggest, is in the planetarium: the next brightest, Nereid, is fainter than magnitude 19.",
    Pluto:
      "Pluto has five known moons. Only Charon, half Pluto’s size, is in the planetarium: the other four are tiny. Charon only just shows, zoomed in all the way, when it’s furthest from Pluto.",
  };

  /** A planet's moons, each a link, and where they are now. */
  function moonsSection(s, planet) {
    const rows = moonsOf(s.sky, planet.id)
      .map(
        (m) =>
          `<dt><button class="jump" data-select="satellite" data-id="${m.id}" title="Look at ${m.name}">${m.name}</button></dt><dd>${moonWhere(m, planet, s.sky)}</dd>`
      )
      .join("");
    return `<div class="section"><h4>Moons</h4><dl>${rows}</dl>
      <p class="note">${MOONS_NOTE[planet.id]}</p></div>`;
  }

  const GALILEAN = "One of the four big moons Galileo found in 1610.";
  const MOON_ABOUT = {
    Io: `The most volcanic place known, with hundreds of volcanoes kept molten by Jupiter’s tides squeezing it. ${GALILEAN}`,
    Europa: `Under its cracked ice lies a salty ocean holding more water than all the Earth’s seas: one of the best places to look for life beyond the Earth. ${GALILEAN}`,
    Ganymede: `The biggest moon in the Solar System, bigger than the planet Mercury, and the only one with a magnetic field of its own. ${GALILEAN}`,
    Callisto: `Craters from end to end: its surface has hardly changed in four billion years. ${GALILEAN}`,
    Amalthea:
      "A small, red, potato-shaped moon close in to Jupiter. Edward Barnard found it in 1892, the last moon anyone found by eye, without a camera.",
    Thebe: "A small, dark moon just outside Amalthea’s orbit, found in Voyager 1’s pictures in 1979.",
    Himalia:
      "The biggest of Jupiter’s far-out moons, probably a caught asteroid, on a tilted, oval orbit the Sun pulls about. Charles Perrine found it in 1904.",
    Elara: "Himalia’s smaller neighbour, found by Charles Perrine in 1905.",
    Phobos:
      "Mars’ bigger moon, a lumpy rock found by Asaph Hall in 1877. It goes round faster than Mars turns, so seen from Mars it rises in the west, and it’s slowly spiralling in.",
    Deimos: "Mars’ smaller, outer moon, found by Asaph Hall six days before Phobos, in 1877.",
    Mimas:
      "The smallest of Saturn’s round moons, with one huge crater, Herschel, a third as wide as itself, which makes it look like the Death Star from Star Wars. William Herschel found it in 1789.",
    Enceladus:
      "One of the whitest things in the Solar System: fresh snow from geysers at its south pole. William Herschel found it in 1789.",
    Tethys: "Found by Giovanni Cassini in 1684, with Dione.",
    Dione: "Found by Giovanni Cassini in 1684, with Tethys.",
    Rhea: "Saturn’s second biggest moon, found by Giovanni Cassini in 1672.",
    Titan:
      "Saturn’s biggest moon, bigger than the planet Mercury, wrapped in thick orange haze. Christiaan Huygens found it in 1655.",
    Iapetus:
      "One side is as bright as snow, the side it leads with as dark as coal, so it’s much brighter west of Saturn, going away from you, than east of it. Found by Giovanni Cassini in 1671.",
    Miranda:
      "The smallest of Uranus’ big moons, patched together with grooves, ridges and cliffs up to 20 km high. Gerard Kuiper found it in 1948.",
    Ariel: "The brightest of Uranus’ moons, found by William Lassell in 1851, with Umbriel.",
    Umbriel: "The darkest of Uranus’ big moons, found by William Lassell in 1851, with Ariel.",
    Titania: "Uranus’ biggest moon, found by William Herschel in 1787, with Oberon.",
    Oberon: "The furthest out of Uranus’ big moons, found by William Herschel in 1787, with Titania.",
    Triton:
      "Neptune’s big moon goes round backwards, against Neptune’s spin, so it was probably caught from beyond Neptune. William Lassell found it in 1846, just 17 days after Neptune itself.",
    Charon:
      "Half as wide as Pluto, so big that the two swing round a point between them, each always turning the same face to the other. James Christy found it in 1978.",
  };

  /** "1 day 18 hours", or "7 hours 39 minutes". */
  function periodText(days) {
    const hoursAll = days * 24;
    if (hoursAll < 24) {
      const h = Math.floor(hoursAll);
      return `${h} hours ${Math.round((hoursAll - h) * 60)} minutes`;
    }
    const whole = Math.floor(days);
    const hours = Math.round((days - whole) * 24);
    return `${whole} day${whole === 1 ? "" : "s"} ${hours} hours`;
  }

  // Mars's moons as you see them standing on Mars.
  const FROM_MARS = {
    Phobos:
      "From here Phobos is the biggest thing in the sky after the Sun, about a third as wide as the full Moon from home, and never quite round: it’s a lumpy potato, its long end always pointing down at Mars. It goes round faster than Mars turns, so it rises in the west and sets in the east, crossing the sky in about four hours, twice a day. It’s so close that from beyond 70° north or south it never rises at all. On most nights it goes dark for up to an hour in Mars’s shadow. Mars’s pull is slowly drawing it in: in 30 to 50 million years it will break up into a ring round Mars, or crash into it. Asaph Hall found it in 1877, six days after Deimos.",
    Deimos:
      "From here Deimos looks like a bright star, too small to see as more than a dot by eye. It goes round in 30 hours, only a little slower than Mars turns, so it creeps across the sky from east to west, up for two and a half days at a time, and then down for as long. From beyond 82° north or south it never rises. Asaph Hall found it in 1877, six days before Phobos.",
  };

  // Jupiter's moons as you see them from its clouds.
  const FROM_JUPITER = {
    Io: "From the clouds Io is bigger than the full Moon from home, and far brighter: yellow and orange, mottled with the dark spots of its volcanoes, the most active anywhere in the Solar System. It goes round in 42 hours, slower than Jupiter turns, so it rises in the east and sets in the west, about every 13 hours. Each time round it passes through Jupiter’s shadow and goes dark for two hours, and its own shadow crosses Jupiter’s clouds: under it, the Sun is in total eclipse.",
    Europa:
      "From the clouds Europa looks about half as wide as the full Moon from home: the smoothest, whitest of the big moons, an ice shell over an ocean with more water than all the Earth’s, where there might be life. It goes round in three and a half days.",
    Ganymede:
      "From the clouds Ganymede looks about as wide as Europa, half the width of the full Moon from home, though it’s much further out: the biggest moon in the Solar System, bigger than the planet Mercury, its ice patched dark and light. It goes round in just over a week.",
    Callisto:
      "From the clouds Callisto is a disc about a quarter as wide as the full Moon from home: the darkest of the big four, an old, battered ball of ice and rock, covered in craters. It goes round in 17 days, far enough out that its shadow often misses Jupiter altogether.",
    Amalthea:
      "From the clouds Amalthea is a tiny dark red sliver, big enough to see its shape: the biggest of Jupiter’s little inner moons, a lump of rock 250 km long. It goes round in 12 hours, only a little slower than Jupiter turns, so it crawls across the sky, up for more than a day at a time.",
    Thebe:
      "From the clouds Thebe is a bright star, just big enough to see as a speck: a dark lump of rock 100 km long, going round in 16 hours. Dust knocked off it makes the faintest of Jupiter’s rings.",
    Himalia:
      "Far out, 11 million km from Jupiter, Himalia is a faint star from here: a captured asteroid, perhaps, about 140 km across, going round in eight months.",
    Elara:
      "Out with Himalia, Elara is a faint star from here, about 80 km across, going round in eight and a half months.",
  };

  // Saturn's moons as you see them from its clouds.
  const FROM_SATURN = {
    Mimas:
      "From the clouds Mimas is a small grey-white disc, a third as wide as the full Moon from home: the nearest of the big moons, 125,000 km above the clouds, just outside the rings. It goes round in under a day, so it rises about every 20 hours, and each time round it goes dark in Saturn’s shadow.",
    Enceladus:
      "From the clouds Enceladus is a small white disc, about a third as wide as the full Moon from home: the brightest thing in the Solar System, its fresh ice sending back nearly all the sunlight that falls on it. From cracks near its south pole, jets of water vapour and ice spray out from an ocean under its ice, and feed Saturn’s faint, wide E ring. It goes round in 33 hours, rising about every 16.",
    Tethys:
      "From the clouds Tethys looks about half as wide as the full Moon from home: a ball of ice 1,060 km across, with a crater, Odysseus, two fifths as wide as itself, and a canyon running three quarters of the way round it. It goes round in 45 hours.",
    Dione:
      "From the clouds Dione looks about two fifths as wide as the full Moon from home: icy and cratered, with bright streaks across the side it trails with, which Cassini found are cliffs of ice hundreds of metres high. It goes round in 2 days 18 hours.",
    Rhea: "From the clouds Rhea looks about a third as wide as the full Moon from home: Saturn’s second biggest moon, an old, cratered ball of ice 1,530 km across. It goes round in four and a half days.",
    Titan:
      "From the clouds Titan looks half as wide as the full Moon from home, a dull orange ball: the only moon with thick air, thicker than the Earth’s, its haze hiding a land of dunes, rivers, and lakes and seas of liquid methane. The Huygens probe landed on it in 2005. It goes round in 16 days, so it rises and sets as Saturn turns, about every 11 hours.",
    Iapetus:
      "Far out, 3.6 million km from Saturn, Iapetus is a star from here, just big enough to see as a tiny disc: one side as bright as snow, the side it leads with as dark as coal, and round its equator a ridge 20 km high. It goes round in 79 days.",
  };

  // Uranus's moons as you see them from its clouds: they go round its equator, tipped over
  // with it, slower than it turns, so they rise and set as it turns under them, in the
  // west, as the Sun does here.
  const FROM_URANUS = {
    Miranda:
      "From the clouds Miranda is a small grey disc, half as wide as the full Moon from home: the nearest of Uranus’s big moons, 104,000 km above the clouds, and the smallest, patched together from grooved, ridged ground and cliffs up to 20 km high. It goes round in 34 hours, so it rises about every 35.",
    Ariel:
      "From the clouds Ariel is the biggest of the moons in the sky, three quarters as wide as the full Moon from home, and the brightest of them: young, icy ground cut by long valleys. It goes round in two and a half days, rising about once a day.",
    Umbriel:
      "From the clouds Umbriel looks about half as wide as the full Moon from home: the darkest of Uranus’s big moons, old and cratered, with a mysterious bright ring on the floor of one crater, Wunda. It goes round in four days, rising about every 21 hours.",
    Titania:
      "From the clouds Titania looks two fifths as wide as the full Moon from home, though it’s Uranus’s biggest moon, 1,580 km across: icy, cratered and split by canyons. It goes round in eight and a half days, rising about every 19 hours.",
    Oberon:
      "From the clouds Oberon looks under a third as wide as the full Moon from home: the furthest out of the big five, old and cratered, with a mountain near its edge that Voyager 2 saw standing 11 km high. It goes round in 13 and a half days, rising about every 18 hours.",
  };

  // Triton from Neptune's clouds: Neptune's turn carries it across the sky from east to
  // west, and as it goes round backwards, its own way round adds to that.
  // Charon from Pluto: it goes round as Pluto turns, so it never moves in the sky.
  const STILL_MOONS = new Set(["Charon"]);
  const FROM_PLUTO = {
    Charon:
      "From Pluto, Charon hangs still in the sky over the side facing it, nearly 4° across, seven times as wide as the full Moon from home: a grey ball with a dark red cap. It goes round exactly as fast as Pluto turns, so it never rises or sets, and from the far side of Pluto it’s never seen. The Sun shines from far north of its orbit, so it’s never new or full, only between a quarter and three quarters lit, and lights the ground at most a tenth as brightly as the full Moon at home. James Christy found it in 1978.",
  };

  const FROM_NEPTUNE = {
    Triton:
      "From the clouds Triton looks nearly as wide as the full Moon from home, a pale, pinkish ball: Neptune’s one big moon, 2,700 km across, with geysers of nitrogen and a thin, cold air. It goes round backwards, against the way Neptune turns, once in under six days, so it crosses the sky faster than the stars do, rising about every 14 and a half hours.",
  };

  /** One of a planet's moons, from the planet: Phobos and Deimos from Mars, or Jupiter's. */
  function moonFromItsPlanet(s, m) {
    const { sky } = s;
    const def = m.def;
    const parent = m.parent;
    const toSun = sky.sun.vecAU.clone().sub(m.vecAU);
    const lit = (1 + Math.cos(toSun.angleTo(m.vecAU.clone().negate()))) / 2;
    const f = moonsOf(fromYou(s), parent).find((x) => x.id === m.id) ?? m; // (from where you really are)
    const events = moonEvents(m.id, s.ms, "planet"); // (as they happen here, not as seen from the Earth)
    const [a, b, c] = def.shapeKm ?? [def.radiusKm, def.radiusKm, def.radiusKm];
    const seen = ((2 * b) / (f.dist * AU_KM)) * R2D * 60; // (its middle-sized axis, across the sky)
    const search = MOON_SEARCH[m.id] ?? GIANT_MOON_SEARCH;
    const rows = STILL_MOONS.has(m.id)
      ? `<dt>In the sky</dt><dd>${partlyUp(m) ? "Never moves: always here" : `Never seen from here, on the side of ${parent} away from it`}</dd>`
      : moonRows(s, m.id, moonTowards(m.id), { type: "satellite", id: m.id, name: m.name }, search);
    return `<dl>${position(m, null)}
        <dt>Phase</dt><dd>${(lit * 100).toFixed(0)}% lit${shadowText(m, parent)}</dd>
        ${rows}</dl>
      <div class="section"><h4>Coming up</h4><dl>
        ${moonEventRow("eclipse", `In ${parent}’s shadow`, events.eclipse, s)}
        ${RING_SYSTEMS[parent]?.shadowOnMoons ? moonEventRow("rings", `In the shadow of ${parent}’s rings`, events.rings, s) : ""}
        ${GIANT[parent.toLowerCase()] ? moonEventRow("shadow", "Its shadow on the clouds", events.shadow, s) : ""}
      </dl></div>
      ${clouded(s) ? behindClouds(s, esc(m.name)) : ""}
      <div class="section"><h4>Facts</h4><dl>
        <dt>Brightness</dt><dd>mag ${f.mag.toFixed(1)}</dd>
        <dt>Apparent size</dt><dd>${seen < 1 ? `${(seen * 60).toFixed(0)}″` : seen < 60 ? `${seen.toFixed(1)}′` : `${(seen / 60).toFixed(2)}°`}</dd>
        <dt>Distance</dt><dd>${sig(f.dist * AU_KM, 3)} km</dd>
        <dt>From ${parent}’s middle</dt><dd>${sig(m.offsetAU.length() * AU_KM, 3)} km</dd>
        <dt>Goes round in</dt><dd>${periodText(def.periodDays)}</dd>
        <dt>Size</dt><dd>${def.shapeKm ? `${Math.round(2 * a)} × ${Math.round(2 * b)} × ${Math.round(2 * c)} km` : `${sig(def.radiusKm * 2, 4)} km across`}</dd>
      </dl>
      <p class="note">${({ Jupiter: FROM_JUPITER, Saturn: FROM_SATURN, Uranus: FROM_URANUS, Neptune: FROM_NEPTUNE, Pluto: FROM_PLUTO }[parent] ?? FROM_MARS)[m.id] ?? ""}</p></div>`;
  }

  /** One of the planets' moons. */
  function satelliteDetails(s, id, parent) {
    const { sky } = s;
    const m = moonsOf(sky, parent).find((x) => x.id === id);
    const def = m.def;
    const planet = sky.planets.find((p) => p.id === parent);
    if (planet.underfoot) return moonFromItsPlanet(s, m);
    if (parent.toLowerCase() === planetAbove(s.standingOn)) return moonFromMoon(s, m);
    const planetKm = PLANETS.find((p) => p.id === parent).radiusKm;
    const fromPlanetKm = m.offsetAU.length() * AU_KM;
    const where = moonWhere(m, planet, sky);
    const f = moonsOf(fromYou(s), parent).find((x) => x.id === id) ?? m; // (from where you really are)
    const lightMin = (f.dist * AU_KM) / LIGHT_SPEED_KM_S / 60;
    const events = moonEvents(id, s.ms);
    // Placed by its average orbit: say how far out that can be, here and in seconds of arc from you.
    let accuracy = "";
    if (def.fitKm) {
      const arcsec = (def.fitKm / (m.dist * AU_KM)) * R2D * 3600;
      const year = new Date(s.ms).getUTCFullYear();
      const how = def.states
        ? "from JPL’s positions for it either side, a year and a half apart, with Jupiter’s and the Sun’s pull in between"
        : "from its average orbit";
      accuracy = `<p class="note">Its place is worked out ${how}, which keeps it within about ${sig(def.fitKm, 2)} km (${arcsec < 0.01 ? "under 0.01" : arcsec < 0.1 ? arcsec.toFixed(2) : arcsec.toFixed(1)}″ from here) of where it really is${year < 1950 || year >= 2100 ? " between 1950 and 2100. This far from them, it may be further out" : ""}.</p>`;
    }
    return `<dl>${position(m, s.skyline)}
        <dt>Seen from here</dt><dd>${where}</dd>
        ${m.shadowOnPlanet ? `<dt>Its shadow</dt><dd>On ${planet.name}${PLANETS.find((p) => p.id === parent).rocky ? "" : "’s clouds"}</dd>` : ""}</dl>
      <div class="section"><h4>Coming up</h4><dl>
        ${moonEventLabels(planet.name)
          .map(([key, label]) => moonEventRow(key, label, events[key], s))
          .join("")}
      </dl></div>
      <div class="section"><h4>Facts</h4><dl>
        <dt>Brightness</dt><dd>mag ${f.mag.toFixed(1)}</dd>
        <dt>From ${planet.name}</dt><dd>${sig(fromPlanetKm, 3)} km · ${(fromPlanetKm / planetKm).toFixed(1)} ${planet.name} radii</dd>
        <dt>Goes round in</dt><dd>${periodText(def.periodDays)}</dd>
        <dt>Size</dt><dd>${sig(def.radiusKm * 2, 4)} km across</dd>
        <dt>Distance</dt><dd>${f.dist.toFixed(3)} AU · ${((f.dist * AU_KM) / 1e6).toFixed(0)} M km</dd>
        <dt>Light travel time</dt><dd>${lightMin < 60 ? `${lightMin.toFixed(1)} min` : formatDuration(lightMin)}</dd>
      </dl>
      <p class="note">${MOON_ABOUT[id]}</p>${accuracy}</div>`;
  }

  /** The Webb telescope, far out at L2: where it is, and why you can't see it. */
  function farCraftDetails(s, def) {
    const c = s.sky.spacecraft?.find((x) => x.id === def.id);
    const orbit = s.craftOrbits?.[def.id];
    const facts = `<div class="section"><h4>Facts</h4><dl>
        <dt>Up since</dt><dd>${formatYearDate(def.launched, s.loc)}</dd>
        <dt>Size</dt><dd>${sig(def.sizeM, 3)} m across, its sunshield</dd>
        <dt>Crew</dt><dd>${def.crew}</dd>
        <dt>Goes round L2 in</dt><dd>About six months</dd>
      </dl><p class="note">${def.note}</p>${orbit ? `<p class="note">Where it is comes from JPL’s Horizons: the path it’s flown, from its tracking, then the one planned for it, to ${formatYearDate(orbit.to, s.loc)}.</p>` : ""}</div>`;
    if (!c) {
      const why = !orbit
        ? "Its path hasn’t loaded yet."
        : (cantRideWhy(def, orbit, s.ms, s.loc) ?? "Where it is can’t be worked out at this time.");
      return `<p class="note">${why}</p>${facts}`;
    }
    const you = craftFromYou(s, def.id, c);
    const lightSec = you.c.km / LIGHT_SPEED_KM_S;
    return `<dl>${offEarth(s) ? "" : position(c, s.skyline)}
        <dt>Brightness</dt><dd>mag ${you.c.mag.toFixed(1)}</dd>
        <dt>Distance</dt><dd>${sig(you.c.km / 1e6, 3)} million km from ${you.from}</dd>
        <dt>Light travel time</dt><dd>${lightSec.toFixed(1)} seconds</dd></dl>
      <div class="section"><h4>Seeing it</h4><p class="note">At about magnitude 16 it’s far too faint for the eye, or for the closest zoom here: it takes a big telescope and a camera. It’s always roughly opposite the Sun, so from the Earth it’s up at night, highest around midnight.</p></div>
      ${facts}`;
  }

  /**
   * The passes of a spacecraft you can see from where you are in the next three
   * days (worked out again every ten minutes), still to come or going on now.
   * Like Tonight's plan it's a lot of sums, so it's kept on its own, and with time
   * running fast it waits a couple of seconds between goes.
   */
  const passMemo = new Map();
  function visiblePasses(s, id) {
    const def = SPACECRAFT.find((d) => d.id === id);
    const orbit = s.craftOrbits?.[id];
    if (!orbit?.satrec || offEarth(s)) return [];
    const from = Math.floor(s.ms / 600000) * 600000;
    // (Only as far as the orbit can be trusted.)
    const days = Math.min(3, (orbit.epochMs + KNOWN_FOR_DAYS * 86400000 - from) / 86400000);
    if (days <= 0 || from < orbit.epochMs - KNOWN_FOR_DAYS * 86400000) return [];
    const place = { lat: s.loc.lat, lon: s.loc.lon, heightKm: (s.skyline?.ground ?? 0) / 1000 };
    const where = `${place.lat.toFixed(3)}|${place.lon.toFixed(3)}|${orbit.epochMs}`;
    const now = performance.now();
    let m = passMemo.get(id);
    if (!m || m.where !== where || (m.from !== from && now - m.at >= TONIGHT_PATIENCE_MS)) {
      m = { where, from, at: now, passes: nextPasses(def, orbit, place, from, { days, max: 30 }) };
      passMemo.set(id, m);
    }
    return m.passes.filter((p) => p.visible && p.seen.to.ms > s.ms);
  }

  /** Go there on a spacecraft's card: greyed out, saying why, while where it is isn't known. */
  function rideButton(s, id) {
    if (s.voyaging || s.riding === id) return "";
    if (s.sky.spacecraft?.some((c) => c.id === id)) return goButton("Go there", rideTitle(id));
    return goButton("Go there", unknownWhy(s, id), true);
  }
  /** Why a spacecraft isn't anywhere in the sky at this time (or null, if it is). */
  function unknownWhy(s, id) {
    if (s.sky.spacecraft?.some((c) => c.id === id)) return null;
    const def = SPACECRAFT.find((d) => d.id === id);
    return cantRideWhy(def, s.craftOrbits?.[id], s.ms, s.loc) ?? "Where it is can’t be worked out at this time.";
  }
  /**
   * A spacecraft for its distance and brightness: from where you really are (up
   * above, not your spot on the ground), unless you're riding it: then from your
   * place on the ground, named. Returns { c, from }.
   */
  function craftFromYou(s, id, ground) {
    const c = s.here?.spacecraft?.find((x) => x.id === id);
    if (c) return { c, from: "you" };
    return { c: ground, from: s.riding === id ? esc(s.loc.name) : "you" };
  }
  function rideTitle(id) {
    const def = SPACECRAFT.find((d) => d.id === id);
    return def.far
      ? `Fly out to ${theName(def)}, faster than light, and float there with it`
      : `Fly up to ${theName(def)} and ride along with it, round the Earth`;
  }
  function aboardNote(id) {
    const def = SPACECRAFT.find((d) => d.id === id);
    return def.far
      ? "You’re out here with it, still against the stars. Land to come home."
      : "You’re riding it: the Earth turns past below you and the stars stream by. Land to come back down.";
  }

  /**
   * What a spacecraft is flying over (a country and its continent, or a sea) and
   * which way it's heading along the ground. The outlines are fetched the first
   * time they're wanted; until they come, it's the latitude and longitude.
   */
  function overRows(orbit, ms) {
    const g = groundTrack(orbit, ms);
    if (!g) return "";
    const regions = loadedRegions();
    if (!regions) loadRegions();
    const over = regionText(regionAt(regions, g.lat, g.lon)) ?? formatLatLon(g.lat, g.lon);
    const heading = headingWord(g.heading);
    return `<dt>Flying over</dt><dd title="${formatLatLon(g.lat, g.lon)}">${esc(over)}</dd>
        <dt>Heading</dt><dd>${heading[0].toUpperCase()}${heading.slice(1)}</dd>`;
  }

  /** A spacecraft going round the Earth: where it is now, and when you can see it go over. */
  function craftDetails(s, id) {
    const def = SPACECRAFT.find((d) => d.id === id);
    if (def.far) return farCraftDetails(s, def);
    const c = s.sky.spacecraft?.find((x) => x.id === id);
    const orbit = s.craftOrbits?.[id];
    const facts = `<div class="section"><h4>Facts</h4><dl>
        <dt>Up since</dt><dd>${formatYearDate(def.launched, s.loc)}</dd>
        <dt>Size</dt><dd>${sig(def.sizeM, 3)} m across</dd>
        <dt>Crew</dt><dd>${def.crew}</dd>
        ${orbit ? `<dt>Goes round in</dt><dd>${Math.round((2 * Math.PI) / orbit.satrec.no)} minutes</dd>` : ""}
      </dl><p class="note">${def.note}</p>${orbit ? `<p class="note">Its orbit was measured on ${formatYearDate(orbit.epochMs, s.loc)} (from CelesTrak). The air drags it down a little more some days than others, so it’s only shown for ${KNOWN_FOR_DAYS} days either side.</p>` : ""}</div>`;
    if (!c) {
      const why = !orbit
        ? "Its orbit hasn’t come in yet. It’s fetched from CelesTrak, so the first time it needs a connection."
        : `Where it is can only be worked out from ${formatYearDate(orbit.epochMs - KNOWN_FOR_DAYS * 86400000, s.loc)} to ${formatYearDate(orbit.epochMs + KNOWN_FOR_DAYS * 86400000, s.loc)}, either side of when its orbit was last measured.`;
      return `<p class="note">${why}</p>${facts}`;
    }
    const allRound = c.lit >= 1 && orbit && sunlitAllRound(orbit, s.ms);
    const lit =
      c.lit >= 1
        ? allRound
          ? "In sunlight all the way round"
          : "In sunlight"
        : c.lit <= 0
          ? "In the Earth’s shadow: dark"
          : "Slipping in or out of the Earth’s shadow";
    const speed = Math.hypot(c.vel.x, c.vel.y, c.vel.z) * 3600;
    const you = craftFromYou(s, id, c);
    const now = `<dl>${offEarth(s) ? "" : position(c, s.skyline)}
        <dt>Light</dt><dd>${lit}</dd>
        ${c.lit > 0 ? `<dt>Brightness</dt><dd>mag ${you.c.mag.toFixed(1)}</dd>` : ""}
        <dt>Distance</dt><dd>${sig(you.c.km, 3)} km from ${you.from}</dd>
        <dt>Height</dt><dd>${sig(heightKm(c.pos), 3)} km above the Earth</dd>
        ${overRows(orbit, s.ms)}
        <dt>Speed</dt><dd>${sig(speed, 3)} km/h</dd></dl>${
          allRound
            ? "<p class=note>These few days its orbit is side-on to the Sun, so it never goes into the Earth’s shadow: it rides along above the line between day and night, in sunlight even when the ground below is dark.</p>"
            : ""
        }`;
    if (offEarth(s)) return `${now}${facts}`;
    const passes = visiblePasses(s, id);
    const what = { type: "spacecraft", id, name: def.name };
    const row = (p) => {
      const start = p.seen.from;
      const into =
        p.shadow && p.shadow <= p.seen.to.ms + 30000 ? `, into the shadow at ${formatTime(p.shadow, s.loc)}` : "";
      const label = `${formatShortDate(start.ms, s.loc)}, ${whenButton(what.type, id, start.ms, s.loc, def.name)}`;
      return `<dt>${label}</dt><dd>Up to ${p.seen.top.alt.toFixed(0)}°, ${compassPoint(start.az)} to ${compassPoint(p.seen.to.az)}, mag ${p.mag.toFixed(1)}${into}</dd>`;
    };
    const coming = passes.length
      ? `<dl>${passes.slice(0, 6).map(row).join("")}</dl>`
      : "<p class=note>None in the next three days. It’s only seen in sunlight, while the sky where you are is dark: around dawn and dusk, for a few weeks at a time.</p>";
    return `${now}<div class="section"><h4>When you can see it</h4>${coming}</div>${facts}`;
  }

  function starDetails(s, star) {
    if (offEarth(s)) {
      const what = { type: "star", id: star.hip, name: star.name };
      return `<dl>${position(star.position(s.sky), null)}${moonRows(s, `star${star.hip}`, towardsSky(star.ra, star.dec), what)}</dl>
        <div class="section"><h4>Facts</h4><dl>${starFactRows(s, star)}</dl>${[starAboutNote(star), starLightNote(s, star)].join("")}</div>`;
    }
    const { sky, loc, ms } = s;
    const obs = sky.obs;
    const start = startOfLocalDay(ms, loc);
    const rs = cached(`star${star.hip}|${start}|${loc.lat.toFixed(3)}|${loc.lon.toFixed(3)}`, () => {
      A.DefineStar(Body.Star1, star.ra / 15, star.dec, 1000);
      return riseSet(Body.Star1, obs, start);
    });
    A.DefineStar(Body.Star1, star.ra / 15, star.dec, 1000);
    const pos = star.position(sky);
    const always = !rs.rise && !rs.set;
    const ref = bodyRef(Body.Star1, obs);
    return `<dl>${position(pos, s.skyline)}${always ? `<dt>Rise / set</dt><dd>${rs.transit.hor.altitude > 0 ? "Never sets here" : "Never rises here"}</dd>` : riseSetRows(rs, loc, ref, { type: "star", id: star.hip, name: star.name })}</dl>
      <div class="section"><h4>Facts</h4><dl>${starFactRows(s, star)}</dl>${[starAboutNote(star), poleNote(s, star, pos), starLightNote(s, star), neverRisesNote(s, star, always, rs)].join("")}</div>`;
  }

  function starFactRows(s, star) {
    return `<dt>Brightness</dt><dd>mag ${star.mag.toFixed(2)}</dd>
        ${starDistance(s, star).rows}
        ${starNatureRows(s, star)}
        <dt>Colour (B−V)</dt><dd>${star.bv.toFixed(2)}</dd>
        <dt>RA / Dec</dt><dd>${(star.ra / 15).toFixed(2)}h / ${star.dec.toFixed(1)}°</dd>
        <dt>Catalogue</dt><dd>HIP ${star.hip}</dd>`;
  }

  /** How hot it is, from its colour, and how much light it really gives out, from its distance. */
  function starNatureRows(s, star) {
    const t = starTemperature(star.bv);
    const d = starDistance(s, star);
    let rows = `<dt>Surface</dt><dd>about ${sig(t.celsius, 2)} °C · ${t.colour}</dd>`;
    if (d.ly) {
      const l = starLuminosity(star.mag, d.ly);
      const amount = l >= 1 ? `${sig(l, 2)} times the Sun’s` : `${sig(l, 1)} of the Sun’s`;
      rows += `<dt>Gives out</dt><dd>${d.about ? "about " : ""}${amount} light</dd>`;
    }
    return rows;
  }

  /** What its name means, and something to know about it, for the famous ones. */
  function starAboutNote(star) {
    const f = star.proper && starFacts(star.proper);
    if (!f) return "";
    return `<p class="note">${f.name ?? `${esc(star.proper)} means ${f.meaning}.`} ${f.fact}</p>`;
  }

  /** Near a pole of the sky now, or one day (or once), as the poles slowly circle round. */
  function poleNote(s, star, pos) {
    const now = new Date(s.ms).getUTCFullYear();
    // (A sweep over 26,000 years: once a year is plenty.)
    const p = cached(`pole ${star.hip} ${now}`, () => poleNearness(star.ra, star.dec, now));
    const deg = (d) => (d < 1 ? d.toFixed(1) : d.toFixed(0));
    const parts = [];
    if (p.now.deg < 2) {
      parts.push(
        `Right now it’s only ${deg(p.now.deg)}° from the ${p.now.pole} pole of the sky, so as the Earth turns it hardly moves, while everything else circles round it.`
      );
      // Its height above the horizon is your latitude: how sailors found theirs.
      if ((p.now.pole === "north") === s.loc.lat > 0 && pos.alt > 0)
        parts.push(
          `From here it’s ${pos.alt.toFixed(0)}° up, almost the same as your latitude: sailors used it to find theirs.`
        );
    } else if (p.now.deg < 10) {
      parts.push(
        `It’s ${deg(p.now.deg)}° from the ${p.now.pole} pole of the sky, so it circles close round the pole each night.`
      );
    }
    const n = p.nearest;
    if (n.deg < 5) {
      const when = yearText(n.year, now);
      if (Math.abs(n.year - now) <= 150) {
        parts.push(
          n.year > now
            ? `The pole is still creeping closer: it’ll be nearest, ${deg(n.deg)}° away, around ${when}.`
            : `The pole was nearest it, ${deg(n.deg)}° away, around ${when}, and is now creeping away.`
        );
      } else {
        parts.push(
          `The poles of the sky slowly circle round over 26,000 years (precession), and the ${n.pole} pole ${n.year > now ? "will pass" : "passed"} about ${deg(n.deg)}° from it around ${when}: ${n.year > now ? "it will be" : "it was"} the ${n.pole === "north" ? "North" : "South"} Star then.`
        );
      }
    }
    return parts.length ? `<p class="note">${parts.join(" ")}</p>` : "";
  }

  /** "2100", "2830 BCE", "13,800 CE": rounded to the century when it's far off from `now` (a year). */
  function yearText(y, now) {
    // (The sums are good to a few decades: more exact would be pretending.)
    const gap = Math.abs(y - now);
    const round = (v) => Math.round(v / (gap > 1000 ? 100 : 50)) * (gap > 1000 ? 100 : 50);
    if (y <= 0) return `${round(1 - y)} BCE`;
    return y > 9999 ? `${round(y).toLocaleString("en-GB")} CE` : String(round(y));
  }

  /** For a star that never rises here: how far you'd have to go to see it. */
  function neverRisesNote(s, star, always, rs) {
    if (!always || rs.transit.hor.altitude > 0) return "";
    const v = fromLatitude([star.dec], s.loc.lat);
    return v.all === "rises" ? `<p class="note">To see it, you’d have to go ${v.toward} of ${v.seeFrom}.</p>` : "";
  }

  /** When the star's light set off, set against history (if its distance is known well enough). */
  function starLightNote(s, star) {
    const d = starDistance(s, star);
    return d.left == null ? "" : `<p class="note">${lightLeftNote(d.left, d.about)}</p>`;
  }

  // ---------------------------------------------------------------- Clusters, nebulae and galaxies

  const conButton = (con) =>
    `<button class="jump" data-select="constellation" data-id="${esc(con.id)}" title="Look at ${esc(con.name)}">${esc(con.name)}</button>`;
  const dsoButton = (o, text = o.name) =>
    `<button class="jump" data-select="dso" data-id="${esc(o.id)}" title="Look at ${esc(o.name)}">${esc(text)}</button>`;
  const HOW = { eye: "With your eyes, from a dark site", binoculars: "With binoculars", telescope: "With a telescope" };

  /** "3.2° × 1°" or "17′ across", and how that compares with the Moon (about 31′ wide). */
  function apparentSize(o) {
    const one = (m) => (m >= 60 ? `${sig(m / 60, 2)}°` : `${sig(m, 2)}′`);
    const size = o.major === o.minor ? `${one(o.major)} across` : `${one(o.major)} × ${one(o.minor)}`;
    const moons = o.major / 31;
    const like =
      moons >= 1.5
        ? `about ${Math.round(moons)} times the Moon’s width`
        : moons >= 0.75
          ? "about the Moon’s width"
          : moons >= 0.35
            ? "about half the Moon’s width"
            : "";
    return like ? `${size} · ${like}` : size;
  }

  /** Whether you can see it now, from here: by eye, with binoculars, or not at all. */
  function deepSkyNowRow(s, o) {
    const now = s.deepSkyNow?.(o);
    if (!now || o.mag == null) return "";
    let text;
    if (now.eye >= 5) text = "Easy to see by eye";
    else if (now.eye >= 1.2) text = "Just visible by eye";
    else if (now.binoculars >= 1.2) text = "Too faint for your eyes: try binoculars";
    else if (howToSee(o) === "telescope") text = "Too faint to see without a telescope";
    else text = "Lost in the glow of the sky";
    return `<dt>Right now</dt><dd>${text}</dd>`;
  }

  function deepSkyDetails(s, o) {
    const { sky, loc, ms } = s;
    const obs = sky.obs;
    const start = startOfLocalDay(ms, loc);
    const what = { type: "dso", id: o.id, name: o.name };
    const rs = offEarth(s)
      ? null
      : cached(`dso${o.id}|${start}|${loc.lat.toFixed(3)}|${loc.lon.toFixed(3)}`, () => {
          A.DefineStar(Body.Star1, o.ra / 15, o.dec, 1000);
          return riseSet(Body.Star1, obs, start);
        });
    A.DefineStar(Body.Star1, o.ra / 15, o.dec, 1000);
    const pos = o.position(sky);
    const always = rs && !rs.rise && !rs.set;
    const riseRows = !rs
      ? moonRows(s, `dso${o.id}`, towardsSky(o.ra, o.dec), what)
      : always
        ? `<dt>Rise / set</dt><dd>${rs.transit.hor.altitude > 0 ? "Never sets here" : "Never rises here"}</dd>`
        : riseSetRows(rs, loc, bodyRef(Body.Star1, obs), what);
    const how = howToSee(o);
    let rows = "";
    if (o.mag != null) rows += `<dt>Brightness</dt><dd>mag ${o.mag.toFixed(1)}, spread over its size</dd>`;
    if (o.type !== "pl") rows += `<dt>Size in the sky</dt><dd>${apparentSize(o)}</dd>`;
    if (o.ly) {
      const trillionKm = (o.ly * LIGHT_YEAR_KM) / 1e12;
      const km =
        trillionKm >= 1e6 ? `${sig(trillionKm / 1e6, 2)} million trillion km` : `${sig(trillionKm, 2)} trillion km`;
      const years = o.ly >= 1e6 ? `${sig(o.ly / 1e6, 2)} million` : sig(o.ly, 2);
      rows += `<dt>Distance</dt><dd>about ${km}</dd><dt>Light travel time</dt><dd>about ${years} years</dd>`;
      if (o.type !== "pl" && o.type !== "as") {
        const across = o.ly * ((o.major / 60) * (Math.PI / 180));
        rows += `<dt>Real size</dt><dd>about ${sig(across, 2)} light-years across</dd>`;
      }
    }
    if (o.numbers.length) rows += `<dt>Catalogue</dt><dd>${o.numbers.map(esc).join(" · ")}</dd>`;
    if (how) rows += `<dt>Best seen</dt><dd>${HOW[how]}</dd>`;
    const now = 1970 + ms / YEAR_MS;
    const light = !o.ly ? "" : o.ly < 15000 ? lightLeftNote(Math.round(now - o.ly), true) : deepTimeNote(o.ly);
    const notes = [...o.about, light, rs ? neverRisesDeepNote(s, o, always, rs) : ""].filter(Boolean);
    return `<dl>${position(pos, s.skyline)}${riseRows}${deepSkyNowRow(s, o)}</dl>
      <div class="section"><h4>Facts</h4><dl>${rows}</dl>
      ${notes.map((n) => `<p class="note">${n}</p>`).join("")}</div>`;
  }

  /** For one that never rises here: how far you'd have to go to see it. */
  function neverRisesDeepNote(s, o, always, rs) {
    if (!always || rs.transit.hor.altitude > 0) return "";
    const v = fromLatitude([o.dec], s.loc.lat);
    return v.all === "rises" ? `To see it, you’d have to go ${v.toward} of ${v.seeFrom}.` : "";
  }

  /** The clusters, nebulae and galaxies in a constellation, brightest first. */
  function deepSkyIn(c) {
    const list = catalog.deepSky
      .filter((o) => o.con?.id === c.id && o.mag != null)
      .sort((a, b) => a.mag - b.mag)
      .slice(0, 6);
    if (!list.length) return "";
    const how = { eye: "by eye", binoculars: "binoculars", telescope: "telescope" };
    return `<div class="section"><h4>Clusters, nebulae & galaxies</h4><dl>${list
      .map((o) => `<dt>${dsoButton(o)}</dt><dd>${esc(o.kind)} · ${how[howToSee(o)]}</dd>`)
      .join("")}</dl></div>`;
  }

  // ---------------------------------------------------------------- Tonight

  const WAY = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  /** "high in the south", "low in the north-east". */
  function whereIn(alt, az) {
    const way = WAY[Math.round(az / 45) % 8];
    if (alt >= 70) return "nearly overhead";
    if (alt >= 40) return `high in the ${way}`;
    if (alt >= 20) return `in the ${way}, ${Math.round(alt)}° up`;
    return `low in the ${way}`;
  }

  /** When it's up through the night: "Up all night", "Sets 01:20", "Rises 21:09", "Rises 21:09, sets 04:30". */
  function upText(u, loc) {
    const tm = (ms) => formatTime(ms, loc);
    if (u.upAtStart) {
      if (!u.set) return "Up all night";
      return u.rise && u.rise > u.set ? `Sets ${tm(u.set)}, rises again ${tm(u.rise)}` : `Sets ${tm(u.set)}`;
    }
    if (!u.rise) return null;
    return u.set && u.set > u.rise ? `Rises ${tm(u.rise)}, sets ${tm(u.set)}` : `Rises ${tm(u.rise)}`;
  }

  // The constellations worth naming as being high up: ones with a bright star.
  let brightConstellations = null;
  let tonightMemo = null;
  const TONIGHT_PATIENCE_MS = 2000;
  function tonightPlan(s) {
    const { loc, ms } = s;
    brightConstellations ??= catalog.constellations
      .filter((c) => (catalog.starsIn(c.id)[0]?.mag ?? 99) < 3)
      .map((c) => ({ id: c.id, ra: c.label[0], dec: c.label[1] }));
    // It's a lot of sums, so it's kept on its own (not in the shared cache, which it would
    // keep filling and clearing), worked out again every 15 minutes of the clock's time.
    // With time running fast that's many times a second, so then it waits a couple of
    // seconds between goes; moving somewhere else, it's worked out straight away.
    const place = `${loc.lat.toFixed(3)}|${loc.lon.toFixed(3)}|${s.lightPollution ? s.lightPollution.zenith : 0}`;
    const key = `${place}|${Math.floor(ms / (15 * 60000))}`;
    const now = performance.now();
    const m = tonightMemo;
    if (m && (m.key === key || (m.place === place && now - m.at < TONIGHT_PATIENCE_MS))) return m.plan;
    const plan = planTonight({
      ms,
      loc,
      obs: s.sky.obs,
      objects: catalog.deepSky,
      constellations: brightConstellations,
      glow: s.lightPollution,
    });
    tonightMemo = { key, place, at: now, plan };
    return plan;
  }

  /** One thing in a night's plan: its name with its best time beside it, and more about it underneath. */
  const planItem = (name, time, more) =>
    `<li><span class="plan-name">${name}</span><span class="plan-time">${time}</span><span class="plan-more">${more}</span></li>`;
  /** A list of them, under a heading that says what the times are. */
  const planList = (title, items) =>
    `<div class="plan-head"><span>${title}</span><span>Best time</span></div><ul class="plan">${items.join("")}</ul>`;

  function tonightSections(s) {
    const { loc } = s;
    const plan = tonightPlan(s);
    if (plan.sunUp) return "<div class=section><h4>Tonight</h4><p class=note>The Sun doesn’t set tonight.</p></div>";
    const tm = (ms) => formatTime(ms, loc);
    const rows = [];
    if (plan.darkAllDay) rows.push(["Dark", "All day and night"]);
    else if (plan.dark) rows.push(["Dark", `${tm(plan.dark.start)} – ${tm(plan.dark.end)}`]);
    else rows.push(["Dark", `Never quite: twilight all night, darkest at ${tm(plan.darkest)}`]);
    const moon = upText(plan.moon, loc);
    rows.push([
      "<button class=jump data-select=moon title='Look at the Moon'>Moon</button>",
      `${moon ?? "Down all night"} · ${Math.round(plan.moon.lit * 100)}% lit`,
    ]);
    // The spacecraft going over in the next few hours (the ISS most nights, for weeks at a time).
    for (const d of s.showCraft === false ? [] : SPACECRAFT) {
      const soon = visiblePasses(s, d.id).filter((p) => p.seen.from.ms < s.ms + 18 * 3600000);
      if (!soon.length) continue;
      const when = soon
        .slice(0, 3)
        .map(
          (p) => `${whenButton("spacecraft", d.id, p.seen.from.ms, loc, d.name)} (${p.seen.top.alt.toFixed(0)}° up)`
        );
      rows.push([
        `<button class=jump data-select=spacecraft data-id=${d.id} title='Look at ${theName(d)}'>${d.short}</button>`,
        when.join(", "),
      ]);
    }
    if (plan.constellations.length) {
      const names = plan.constellations.map((c) => catalog.constellations.find((cc) => cc.id === c.id));
      rows.push([`High up at ${tm(plan.middle)}`, names.map((c) => conButton(c)).join(", ")]);
    }
    const planets = plan.planets.map((p) =>
      planItem(
        `<button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button>`,
        whenButton("planet", p.id, p.best.t, loc, p.name),
        `${upText(p, loc) ?? "Up"} · ${whereIn(p.best.alt, p.best.az)}`
      )
    );
    let html = `<div class="section"><h4>Tonight</h4><dl>${rows.map(([dt, dd]) => `<dt>${dt}</dt><dd>${dd}</dd>`).join("")}</dl>
      ${planets.length ? planList("Planets", planets) : ""}</div>`;

    if (plan.twilightOnly) return html;
    const finds = plan.deepSky.map((f) => {
      const o = catalog.deepSky.find((x) => x.id === f.id);
      const how = f.how === "eye" ? "By eye" : "Binoculars";
      return planItem(
        dsoButton(o),
        whenButton("dso", o.id, f.best.t, loc, o.name),
        `${how} · ${whereIn(f.best.alt, f.best.az)}`
      );
    });
    const moonNote = plan.moon.bright
      ? "<p class=note>The Moon’s light will hide the faintest of them while it’s up.</p>"
      : "";
    html += `<div class="section"><h4>Faint things to find tonight</h4>${
      finds.length
        ? `${planList("", finds)}${moonNote}`
        : "<p class=note>Nothing faint will show tonight: the sky’s too bright.</p>"
    }</div>`;
    return html;
  }

  /** A mountain, town or landmark on the land. */
  function featureDetails(s, f) {
    const m = (v) => `${Math.round(v).toLocaleString()} m`;
    let rows = "";
    if (f.group === "peak") rows += `<dt>Height</dt><dd>${m(f.ele ?? f.height)}</dd>`;
    else if (f.tall) rows += `<dt>Height</dt><dd>${m(f.tall)} tall</dd>`;
    if (f.population) rows += `<dt>Population</dt><dd>${f.population.toLocaleString()}</dd>`;
    rows += `<dt>Distance</dt><dd>${f.distance < 10 ? f.distance.toFixed(1) : Math.round(f.distance)} km</dd>`;
    if (f.otherNames) rows += `<dt>Also called</dt><dd>${esc(f.otherNames)}</dd>`;
    return `<dl>${position(f, null)}${rows}</dl><p class="note">From OpenStreetMap.</p>`;
  }

  /** The world below you (the Earth, the Moon, a planet or one of Mars's moons), seen from up above it, with the story of the place right under you. */
  function earthDetails(e) {
    if (!e) return "";
    const km = (v) => (v < 1e6 ? `${Math.round(v).toLocaleString("en-GB")} km` : `${(v / 1e6).toFixed(1)} million km`);
    return `<dl>
        <dt>Below you</dt><dd>${esc(e.below)}, ${e.daylight}</dd>
        <dt>Height</dt><dd>${GIANT[e.world] ? depthText({ heightKm: e.km }, e.world) : `${km(e.km)} up`}</dd>
        <dt>Across the sky</dt><dd>${e.across.toFixed(e.across < 10 ? 1 : 0)}°</dd>
        <dt>Lit</dt><dd>${(e.lit * 100).toFixed(0)}% of the side facing you</dd>
      </dl>
      ${e.world !== "earth" && e.lat != null ? siteNote({ standingOn: e.world }, { lat: e.lat, lon: e.lon, name: e.below }) : ""}
      <div class="section"><h4>Facts</h4><dl>
        <dt>To the Sun</dt><dd>${km(e.sunKm)}</dd>
        ${
          e.world === "venus"
            ? `<dt>To the Earth</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${km(VENUS_RADIUS_KM * 2)} across</dd>
        <dt>Clouds</dt><dd>${{ above: "You’re above them", in: "You’re in them", below: "You’re below them" }[e.clouds]}</dd>
        <dt>Turns once in</dt><dd>${Math.round(VENUS_SPIN_DAYS)} days, backwards</dd>
        <dt>A year</dt><dd>${Math.round(VENUS_YEAR_DAYS)} days round the Sun</dd>`
            : GIANT[e.world]
              ? `<dt>To the Earth</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${km(GIANT[e.world].equatorKm * 2)} across</dd>
        <dt>Clouds</dt><dd>${{ above: "You’re above them", in: "You’re in them", below: "You’re below them" }[e.clouds]}</dd>
        <dt>Turns once in</dt><dd>${hoursText(GIANT[e.world].spinDays)}</dd>
        <dt>A year</dt><dd>${(GIANT[e.world].yearDays / 365.25).toFixed(1)} years round the Sun</dd>`
              : planetAbove(e.world)
                ? `<dt>To the Earth</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${ON_MOON_WORLD[e.world].size.map((x) => x.toLocaleString("en-GB")).join(" × ")} km</dd>
        <dt>Goes round ${WORLDS[e.world].orbits} in</dt><dd>${periodText(SATELLITES.find((m) => m.id === WORLDS[e.world].satellite).periodDays)}</dd>`
                : e.world === "pluto"
                  ? `<dt>To the Earth</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${km(PLUTO_RADIUS_KM * 2)} across</dd>
        <dt>Turns once in</dt><dd>${periodText(PLUTO_SPIN_DAYS)}</dd>
        <dt>A year</dt><dd>${Math.round(PLUTO_YEAR_DAYS / 365.25)} years round the Sun</dd>`
                  : e.world === "mars"
                    ? `<dt>To the Earth</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${km(MARS_RADIUS_KM * 2)} across</dd>
        <dt>Turns once in</dt><dd>${spinText()}</dd>
        <dt>A year</dt><dd>${Math.round(MARS_YEAR_DAYS)} days round the Sun</dd>`
                    : e.world === "mercury"
                      ? `<dt>To the Earth</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${km(MERCURY_RADIUS_KM * 2)} across</dd>
        <dt>Turns once in</dt><dd>${MERCURY_SPIN_DAYS.toFixed(1)} days</dd>
        <dt>A year</dt><dd>${MERCURY_YEAR_DAYS.toFixed(0)} days round the Sun</dd>`
                      : e.world === "moon"
                        ? `<dt>To the Earth</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${km(3475)} across</dd>
        <dt>Turns once in</dt><dd>27.3 days</dd>`
                        : `<dt>To the Moon</dt><dd>${km(e.otherKm)}</dd>
        <dt>Size</dt><dd>${km(12742)} across</dd>
        <dt>A day</dt><dd>23 h 56 min to turn once</dd>
        <dt>A year</dt><dd>365.26 days round the Sun</dd>`
        }
      </dl></div>`;
  }

  /** "α Orionis · Star in Orion", with the constellation a link to it. */
  function starKind(star) {
    const con =
      star.con &&
      `Star in <button class="jump" data-select="constellation" data-id="${esc(star.con)}" title="Look at ${esc(star.conName)}">${esc(star.conName)}</button>`;
    return [star.proper && esc(star.designation), con].filter(Boolean).join(" · ") || "Star";
  }

  function constellationDetails(s, c) {
    const pos = c.position(s.sky);
    const stars = catalog.starsIn(c.id).slice(0, 5);
    const f = constellationFacts(c.id);
    const year = new Date(s.ms).getUTCFullYear();
    const date = (ms) => formatShortDate(ms, s.loc);
    const range = (span) => `${date(span.start)} – ${date(span.end)}`;
    const sun = sunSpans(c.id, year);
    const nearest = nearestStarIn(s, c.id);
    // (From the Moon, "from here" and "at midnight" mean little: they're the Earth's.)
    const notes = [f.story, sunNote(c, sun, year, s.loc), offEarth(s) ? "" : fromHereNote(c, s.loc), f.origin].filter(
      Boolean
    );
    return `<dl>${position(pos, s.skyline)}</dl>
      <div class="section"><h4>Facts</h4><dl>
        <dt>Size</dt><dd>${Math.round(f.area).toLocaleString("en-GB")} square degrees · ${sizeRank(f.rank)}</dd>
        ${offEarth(s) ? "" : `<dt>Highest at midnight</dt><dd>Around ${date(highestAtMidnight(c.id, year))}</dd>`}
        ${sun.length ? `<dt>The Sun’s in front</dt><dd>${sun.map(range).join(", ")}</dd>` : ""}
        ${nearest ? `<dt>Nearest star</dt><dd><button class="jump" data-select="star" data-id="${nearest.star.hip}" title="Look at ${esc(nearest.star.name)}">${esc(nearest.star.label)}</button> · ${sig(nearest.ly, nearest.ly < 10 ? 2 : 3)} light-years</dd>` : ""}
      </dl>${notes.map((n) => `<p class="note">${n}</p>`).join("")}</div>
      ${deepSkyIn(c)}
      ${stars.length ? `<div class="section"><h4>Brightest stars</h4><dl>${stars.map((st) => `<dt><button class="jump" data-select="star" data-id="${st.hip}" title="Look at ${esc(st.name)}">${esc(st.label)}</button></dt><dd>${["mag " + st.mag.toFixed(1), starDistance(s, st).short].filter(Boolean).join(" · ")}</dd>`).join("")}</dl></div>` : ""}`;
  }

  /** "the biggest of the 88", "12th biggest of the 88", "the smallest of the 88". */
  function sizeRank(rank) {
    if (rank === 1) return "the biggest of the 88";
    if (rank === 88) return "the smallest of the 88";
    const suffix = rank % 100 >= 11 && rank % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][rank % 10] || "th";
    return `${rank}${suffix} biggest of the 88`;
  }

  /** When the Sun's in front of it this year (Sagittarius's: from December into January). */
  function sunSpans(id, year) {
    return cached(`sunIn|${id}|${year}`, () => sunInConstellation(id, year));
  }

  /** The Sun's real dates, set against the horoscope's. */
  function sunNote(c, spans, year, loc) {
    if (!spans.length) return "";
    const date = (ms) => formatShortDate(ms, loc);
    const real = spans.map((sp) => `${date(sp.start)} to ${date(sp.end)}`).join(" and ");
    if (c.id === "Oph")
      return `The Sun is in front of Ophiuchus from ${real}, longer than it spends in Scorpius, but horoscopes, with their twelve signs of a month each, leave it out.`;
    const h = HOROSCOPE[c.id];
    if (!h) return "";
    const at = ([m, d], y) => Date.UTC(y, m - 1, d, 12);
    const horo = `${date(at(h[0], year))} to ${date(at(h[1], h[1][0] < h[0][0] ? year + 1 : year))}`;
    return `The Sun is really in front of ${esc(c.name)} from ${real}, not from ${horo} as horoscopes say: their dates were fixed some 2,000 years ago, and the Earth’s slow wobble (precession) has turned the sky by almost a month since.`;
  }

  /** How much of it you can see from where you are. */
  function fromHereNote(c, loc) {
    const decs = c.lines.flat().map(([, dec]) => dec);
    if (!decs.length) return "";
    const v = fromLatitude(decs, loc.lat);
    if (v.all === "sets") return "From here it never sets: it circles the pole, all night, every night.";
    if (v.all === "rises")
      return `From here it never rises: you’d have to go ${v.toward} of ${v.seeFrom} to see any of it.`;
    if (v.someNeverRise)
      return `From here part of it never rises above the horizon: to see all of it, go ${v.toward} of ${v.seeAllFrom}.`;
    if (v.someNeverSet) return "From here part of it never sets, circling the pole all night.";
    return "";
  }

  /**
   * The nearest star in a constellation whose distance is known well, and how far:
   * { star, ly }. Of a close pair (as near as each other within their errors, like
   * the two stars of Alpha Centauri), the brighter one.
   */
  function nearestStarIn(s, id) {
    return cached(`nearest|${id}`, () => {
      const known = [];
      for (const star of catalog.stars) {
        if (star.con !== id) continue;
        const pos = starPosition(star);
        if (!pos || pos.relError > 0.1) continue;
        known.push({ star, ly: distanceAU(pos, bodyPosition(s.standingOn, s.ms)) / LIGHT_YEAR_AU });
      }
      if (!known.length) return null;
      const least = Math.min(...known.map((k) => k.ly));
      return known.filter((k) => k.ly < least * 1.1).sort((a, b) => a.star.mag - b.star.mag)[0];
    });
  }

  function eclipseOverview(s) {
    const { loc } = s;
    const { solar, lunar, total } = eclipses(s);
    const rows = [
      solar[0] && solarRow(solar[0], loc),
      lunar[0] && lunarRow(lunar[0], loc),
      totalAnywhereRow(total, loc, solar.slice(0, 1)),
    ];
    return `<div class="section"><h4>Next eclipses</h4><dl>${rows.filter(Boolean).join("")}</dl></div>`;
  }

  /** How dark the night sky is here, with the light pollution (once it's worked out). */
  function darkness(s) {
    const glow = s.lightPollution;
    if (!glow) return "";
    const sky = describeSky(glow.zenith);
    const way = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
    const where =
      sky.bortle > 2 && glow.brightest.contrast > 1.5
        ? ` The glow is brightest low in the ${way[Math.round(glow.brightest.az / 45) % 8]}.`
        : "";
    return `<div class="section"><h4>How dark the night sky is</h4><dl>
      <dt>Bortle scale</dt><dd>${sky.bortle} of 9</dd>
      <dt>Sky brightness</dt><dd>${sky.mag.toFixed(1)} mag/arcsec²</dd></dl>
      <p class="note">${sky.text}.${where}</p></div>`;
  }

  function overview(s) {
    if (onMoon(s)) return moonOverview(s);
    if (s.standingOn === "venus") return venusOverview(s);
    if (s.standingOn === "mars") return marsOverview(s);
    if (s.standingOn === "pluto") return plutoOverview(s);
    if (s.standingOn === "sun") return sunOverview(s);
    if (GIANT[s.standingOn]) return giantOverview(s);
    if (planetAbove(s.standingOn)) return moonWorldOverview(s);
    if (onPlanet(s)) return mercuryOverview(s);
    const { sky, loc } = s;
    const visible = sky.planets
      .filter((p) => p.alt > 0 && p.mag < 6)
      .sort((a, b) => a.mag - b.mag)
      .map(
        (p) =>
          `<dt><button class="jump" data-select="planet" data-id="${p.id}" title="Look at ${p.name}">${p.name}</button></dt><dd>${compassPoint(p.az)}, ${p.alt.toFixed(0)}° up</dd>`
      )
      .join("");
    const sunUp = sky.sun.alt > -6;
    const season = seasonAt(s.ms, loc.lat, startOfLocalDay(s.ms, loc));
    let seasonText = "Today at a glance";
    if (season?.event) seasonText = `${season.event} today · ${season.eventMeaning}`;
    else if (season?.tropical) seasonText = "Tropical: no real summer or winter here";
    else if (season) {
      const days = Math.ceil(season.daysToNext);
      seasonText = `${season.label} · ${days === 1 ? "1 day" : `${days} days`} to the ${season.nextEvent}`;
    }
    return {
      head: `<div class="info-heading"><h3>${esc(loc.name)}</h3><p class="kind">${seasonText}</p></div>`,
      body: `<div class="section"><h4><button class="jump" data-select="sun" title="Look at the Sun">Sun</button></h4>${sunDetails(s, false)}</div>
      <div class="section"><h4><button class="jump" data-select="moon" title="Look at the Moon">Moon</button></h4>${moonDetails(s, false)}</div>
      <div class="section"><h4>Planets up now</h4>${visible ? `<dl>${visible}</dl>` : NO_PLANETS}</div>
      ${tonightSections(s)}
      ${darkness(s)}
      ${eclipseOverview(s)}
      ${sunUp ? STARS_TIP : ""}
      <p class="note">Tap anything to look at it.</p>`,
      foot: "",
    };
  }

  // Everything a note can link to by name. (Not stars with names of under four
  // letters, which could be ordinary words. Not the Sun, the Moon or the Earth:
  // they're everywhere.)
  let targets = null;
  function linkTargets() {
    targets ??= [
      // Places on the worlds, not to be linked as what their names start with: Vega 1 and 2,
      // the landers, aren't the star. (First, so they win a name they share with something
      // in the sky too: Copernicus, on the Moon, is the crater, or the man, not the star.)
      ...Object.values(PLACES).flatMap((p) => (p.sites ?? []).map((site) => ({ name: site.name, type: null }))),
      ...PLANETS.map((p) => ({ name: p.name, type: "planet", id: p.id })),
      ...SATELLITES.map((m) => ({ name: m.name, type: "satellite", id: m.id })),
      ...SPACECRAFT.map((d) => ({ name: d.name, type: "spacecraft", id: d.id })),
      ...catalog.constellations.flatMap((c) => [
        { name: c.name, type: "constellation", id: c.id },
        ...(c.id === "Ser" ? [{ name: "Serpens", type: "constellation", id: "Ser" }] : []),
      ]),
      // (Clusters, nebulae and galaxies with names of their own: "the Pleiades", not "M2".)
      ...catalog.deepSky
        .filter((o) => !/^(M\d|NGC |IC |Collinder )/.test(o.name))
        .map((o) => ({ name: o.name, type: "dso", id: o.id })),
      // (Brightest first, so a name two stars share goes to the brighter.)
      ...catalog.named
        .filter((st) => st.proper.length >= 4)
        .sort((a, b) => a.mag - b.mag)
        .map((st) => ({ name: st.proper, type: "star", id: st.hip })),
    ];
    return targets;
  }

  /** Link the mentions in every note on a card (see linkMentions). */
  function linkNotes(html, sel) {
    const self = sel && {
      type: sel.type,
      id:
        sel.type === "star"
          ? sel.star.hip
          : sel.type === "constellation"
            ? sel.constellation.id
            : sel.type === "dso"
              ? sel.dso.id
              : sel.id,
    };
    return html.replace(
      /<p class="note">([\s\S]*?)<\/p>/g,
      (m, inner) => `<p class="note">${linkMentions(inner, linkTargets(), self)}</p>`
    );
  }

  function build() {
    const s = getState();
    const sel = s.selection;
    if (!sel) {
      const card = overview(s);
      return { ...card, body: linkNotes(card.body, null) };
    }
    const title = sel.name;
    let kind = "";
    let body = "";
    overTheSun = s.standingOn === "sun";
    if (sel.type === "sun") {
      kind = overTheSun ? "Below you" : "Our star";
      body = sunDetails(s, true);
    } else if (sel.type === "moon") {
      kind = !onMoon(s) ? "Earth’s moon" : s.below ? "Below you" : "Where you’re standing";
      body = moonDetails(s, true);
    } else if (sel.type === "planet") {
      const p = s.sky.planets.find((x) => x.id === sel.id);
      kind = PLANETS.find((x) => x.id === sel.id).dwarf ? "Dwarf planet" : "Planet";
      // (The one you're on: under your feet, or below you up above it.)
      if (p.underfoot) {
        kind = s.below ? "Below you" : "Where you’re standing";
        body = s.below
          ? earthDetails(s.below)
          : ({
              venus: venusUnderfoot,
              mars: marsUnderfoot,
              pluto: plutoUnderfoot,
              jupiter: giantUnderfoot,
              saturn: giantUnderfoot,
              uranus: giantUnderfoot,
              neptune: giantUnderfoot,
            }[s.standingOn]?.(s) ?? mercuryUnderfoot(s));
      } else if (p.id.toLowerCase() === planetAbove(s.standingOn)) body = planetFromItsMoon(s, p, true);
      else body = planetDetails(s, p);
    } else if (sel.type === "satellite") {
      kind = `Moon of <button class='jump' data-select='planet' data-id='${sel.parent}' title='Look at ${sel.parent}'>${sel.parent}</button>`;
      // (The one you're on: under your feet, or below you up above it.)
      if (WORLDS[s.standingOn].satellite === sel.id) {
        kind = s.below ? "Below you" : "Where you’re standing";
        body = s.below ? earthDetails(s.below) : moonWorldUnderfoot(s);
      } else body = satelliteDetails(s, sel.id, sel.parent);
    } else if (sel.type === "spacecraft") {
      kind = SPACECRAFT.find((d) => d.id === sel.id).kind;
      body = (s.riding === sel.id ? `<p class="note">${aboardNote(sel.id)}</p>` : "") + craftDetails(s, sel.id);
    } else if (sel.type === "star") {
      kind = starKind(sel.star);
      body = starDetails(s, sel.star);
    } else if (sel.type === "constellation") {
      kind = "Constellation";
      body = constellationDetails(s, sel.constellation);
    } else if (sel.type === "dso") {
      const o = sel.dso;
      kind = o.con ? `${esc(o.kind)} in ${conButton(o.con)}` : esc(o.kind);
      body = deepSkyDetails(s, o);
    } else if (sel.type === "feature") {
      kind = FEATURE_KIND[sel.feature.kind];
      body = featureDetails(s, sel.feature);
    } else if (sel.type === "earth") {
      kind = "Our home planet";
      body = s.below
        ? earthDetails(s.below)
        : onMoon(s)
          ? earthOnMoon(s, true)
          : onPlanet(s)
            ? earthFromPlanet(s, true)
            : "";
    }
    // A star's kind links to its constellation, and a moon's to its planet, so they're already HTML.
    const kindHtml = ["star", "satellite", "dso"].includes(sel.type) ? kind : esc(kind);
    return {
      head: `${backButton(s.backTo)}<div class="info-heading"><h3>${esc(title)}</h3><p class="kind">${kindHtml}</p></div>${s.backTo ? OVERVIEW_BUTTON : ""}`,
      body: linkNotes(body, sel),
      foot: `<div class="info-actions">
        ${
          s.following
            ? "<button class='chip small follow-btn' data-action='unfollow' aria-pressed='true' title='The view turns with it as it moves across the sky. Tap to stop'>Following</button>"
            : `<button class="chip small" data-action="look"${s.canLook === false ? ` disabled title="${(sel.type === "moon" && onMoon(s)) || s.sky.planets.find((x) => x.id === sel.id)?.underfoot || (sel.type === "satellite" && WORLDS[s.standingOn].satellite === sel.id) ? "You’re standing on it" : s.riding && s.riding === sel.id ? "You’re aboard it" : (hiddenWhy(s) ?? (sel.type === "spacecraft" ? esc(unknownWhy(s, sel.id) ?? OUT_OF_SIGHT) : OUT_OF_SIGHT))}"` : ""}>Look at it</button>`
        }
        ${sel.type === "feature" ? goButton(sel.feature.group === "peak" ? "Go to the summit" : "Go there") : ""}
        ${sel.type === "moon" && !onMoon(s) && !s.voyaging ? goButton("Go there", "Fly to the Moon, to the place nearest you, faster than light") : ""}
        ${sel.type === "earth" && offEarth(s) && !s.voyaging ? goButton("Go there", `Fly to the Earth, back to ${esc(s.loc.name)}`) : ""}
        ${sel.type === "sun" && s.standingOn !== "sun" && !s.voyaging ? goButton("Go there", "Fly to the Sun, high over its north pole, faster than light") : ""}
        ${sel.type === "planet" && worldOf(sel.id) && worldOf(sel.id) !== s.standingOn && !s.voyaging ? goButton("Go there", `Fly to ${esc(sel.name)}, to the place nearest you, faster than light`) : ""}
        ${sel.type === "satellite" && worldOfMoon(sel.id) && worldOfMoon(sel.id) !== s.standingOn && !s.voyaging ? goButton("Go there", `Fly to ${esc(sel.name)}, to the place nearest you, faster than light`) : ""}
        ${sel.type === "spacecraft" ? rideButton(s, sel.id) : ""}
      </div>`,
    };
  }

  const parts = { head: headEl, body: bodyEl, foot: footEl };
  const onClick = (e) => {
    const action = e.target.closest("[data-action]")?.dataset.action;
    if (action === "look") onLook();
    if (action === "unfollow") onUnfollow?.();
    if (action === "clear") onClear();
    if (action === "overview") onOverview?.();
    if (action === "go") onGo?.();
    const jump = e.target.closest("[data-select]");
    if (jump) onSelect(jump.dataset.select, jump.dataset.id);
    const when = e.target.closest("[data-when]")?.dataset.when;
    if (when) onWhen?.(+when);
    const eclipse = e.target.closest("[data-eclipse]")?.dataset;
    if (eclipse) {
      const place = eclipse.lat != null ? { lat: +eclipse.lat, lon: +eclipse.lon } : null;
      onEclipse(eclipse.eclipse, +eclipse.time, place);
    }
  };
  for (const el of Object.values(parts)) el.addEventListener("click", onClick);

  function update(force = false) {
    const now = performance.now();
    if (!force && now - lastBuild < 400) return;
    lastBuild = now;
    let html;
    try {
      html = build();
    } catch (err) {
      console.error(err);
      return;
    }
    for (const [part, el] of Object.entries(parts)) {
      if (html[part] === last[part]) continue;
      el.innerHTML = html[part];
      last[part] = html[part];
    }
  }

  return { update };
}

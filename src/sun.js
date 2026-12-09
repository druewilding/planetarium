// Over the Sun: its regions, the heights worth stopping at on the way out from it, and
// the numbers for its turning.
//
// The Sun has no ground. What we see as its surface, the photosphere, is just where its
// gas turns clear enough for light to get out: below it, you'd see nothing but white
// glare, so heights here are from there (`radiusKm` in its WORLDS entry), and you never
// go lower than just above it. Its longitudes are the IAU's (Carrington's, near enough):
// east, from −180° to 180°, turning once in 25.4 days. (It's gas, and its equator really
// goes round in about 25 days, its poles in about 35: the IAU's turn is the one at about
// 16° N and S, where sunspots are commonest.) Its marks, the sunspots, come and go in
// days or weeks, so none are drawn: only its granules (see the glowing globe in
// scene/earth.js), which are everywhere, all the time.

import { AU_KM } from "./constants.js";

/** How long it takes to turn once (the IAU's, at the sunspots' latitudes), in Earth days. */
export const SUN_SPIN_DAYS = 360 / 14.1844;
/** How far its axis is tipped from the planets' plane (degrees), and its pull at its surface (times the Earth's). */
export const SUN_FACTS = { tilt: 7.25, gravity: 28 };

/** Its regions, from north to south, each running all the way round: `to`, their southern edge (degrees). */
const BANDS = [
  { name: "North polar region", to: 60 },
  { name: "Northern mid-latitudes", to: 35 },
  { name: "Northern sunspot belt", to: 5 },
  { name: "Equator", to: -5 },
  { name: "Southern sunspot belt", to: -35 },
  { name: "Southern mid-latitudes", to: -60 },
  { name: "South polar region", to: -90 },
];

/** The region at a latitude. */
export const sunBand = (lat) => BANDS.find((b) => lat >= b.to) ?? BANDS[BANDS.length - 1];

/** Its poles: the only fixed places on it (`km`: how big a place is across). */
export const SUN_SITES = [
  {
    name: "North pole",
    lat: 90,
    lon: 0,
    kind: "point",
    note: "Straight up from here, you look down on the planets going round, anticlockwise, all in nearly the same plane: the Sun’s equator is tipped 7° to it.",
  },
  {
    name: "South pole",
    lat: -90,
    lon: 0,
    kind: "point",
    note: "Straight up from here, you look up at the planets going round from below, clockwise.",
  },
];

/**
 * Where a point is on the Sun among its sites, as siteAt in sites.js has it (its only sites
 * are its poles): at one within a degree of it (12,000 km: on a world this big, as near as
 * you'd call it), or null. (Not siteAt itself: sites.js needs worlds.js, which needs this.)
 */
export const sunSiteAt = (lat) => (Math.abs(lat) >= 89 ? { site: SUN_SITES[lat > 0 ? 0 : 1], near: false } : null);

/** What to call a point on the Sun: "North pole", "Northern sunspot belt". */
export function sunPlaceName(lat) {
  const at = sunSiteAt(lat);
  if (at) return at.near ? `Near the ${at.site.name}` : at.site.name;
  return sunBand(lat).name;
}

/** A place name from sunPlaceName, for after "over": "the North pole", "near the North pole". */
export const overSun = (name) => (/^(Near|near) /.test(name) ? `near ${name.slice(5)}` : `the ${name}`);

/** Parker Solar Probe's closest to the Sun's surface (km), on 24 December 2024. */
export const PARKER_KM = 6.1e6;

// What you find at each of the height buttons' stops (km above the photosphere), going
// out (see `stops` in worlds.js).
const HEIGHT_NOTES = {
  400: "Just above the Sun’s visible surface, the photosphere: gas at about 5,500 °C, far thinner than the air at home, but so deep that you can’t see into it. It’s covered in granules, each about 1,000 km across: hot gas welling up in the middle, cooling and sinking at the darker edges, each gone in about ten minutes. There’s no going lower: from here down, there’s only glare. The light you see was made in the core, 700,000 km below, and took over 100,000 years to work its way out.",
  2000: "In the chromosphere, a thin layer of glowing gas, too faint to see next to the photosphere’s glare: from home it only shows in a total eclipse, as a pink rim. Just above here the gas suddenly gets hotter, from about 10,000 °C to over a million, in the corona: no one yet knows quite why.",
  20000:
    "Twenty thousand kilometres up: the Sun stretches away below you on every side. Loops of cooler gas held up by its magnetism, prominences, can arch this high, and far higher. (They come and go in hours or days, and aren’t drawn here.)",
  100000:
    "A hundred thousand kilometres up, and the Sun still fills most of the sky below you: it’s 1.4 million km across, 109 times as wide as the Earth.",
  700000:
    "One Sun’s width up, in the corona, its thin outer air, at over a million degrees, streaming away as the solar wind. Next to the Sun’s face it’s a millionth as bright: from home, you only see it when the Moon covers the Sun.",
  [PARKER_KM]:
    "6.1 million km above the surface, as close as Parker Solar Probe came, on Christmas Eve 2024: the nearest anything made by people has been to the Sun, going at 690,000 km an hour. Behind its heat shield it stayed at about 30 °C.",
  58e6: "As far from the Sun as Mercury, 58 million km. The Sun is 1.4° across here, nearly three times as wide as from home.",
  [AU_KM]:
    "As far from the Sun as the Earth is: 150 million km, one astronomical unit (AU). The Sun’s light takes 8 minutes 20 seconds to get here.",
  [5.2 * AU_KM]: "As far from the Sun as Jupiter, 5.2 AU, 780 million km: sunlight takes 43 minutes to get here.",
  [30 * AU_KM]:
    "As far from the Sun as Neptune, 30 AU, 4.5 billion km: sunlight takes four hours to get here, and the Sun is a dazzling point, about a sixtieth of a degree across.",
  [120 * AU_KM]:
    "120 AU out, 18 billion km, about where Voyager 1 left the bubble the Sun’s wind blows in the thin gas between the stars, in 2012. The Sun is still the brightest star in the sky by far, about 30 times as bright as the full Moon from home.",
};

/** The height buttons' stops over the Sun (km above the photosphere), from the lowest. */
export const SUN_STOPS = Object.keys(HEIGHT_NOTES)
  .map(Number)
  .sort((a, b) => a - b);

/** What you find at the stop nearest `km` up (evenly in scale). */
export function sunHeightNote(km) {
  const stop = SUN_STOPS.reduce((a, b) => (Math.abs(Math.log(b / km)) < Math.abs(Math.log(a / km)) ? b : a));
  return HEIGHT_NOTES[stop];
}

/** How high you are over the Sun, for words on screen: "400 km up", "6.1 million km up", "120 AU up". */
export function sunHeightText(km) {
  if (km >= 0.5 * AU_KM) {
    const au = km / AU_KM;
    return `${au < 10 ? au.toFixed(1) : Math.round(au).toLocaleString("en-GB")} AU up`;
  }
  if (km >= 1e6) {
    const m = km / 1e6;
    return `${m < 10 ? m.toFixed(1) : Math.round(m).toLocaleString("en-GB")} million km up`;
  }
  return `${Math.round(km).toLocaleString("en-GB")} km up`;
}

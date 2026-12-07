// Standing on Phobos or Deimos, Mars's two little moons: the places on them worth
// knowing, and the light Mars throws on them. Latitudes and longitudes are as the
// IAU's gazetteer of planetary names has them (east longitudes, from −180° to 180°;
// 0° N 0° E is the middle of the side that always faces Mars); `km` is how big a
// place is across. Both are lumpy, but here they're taken as round, their mean size.
//
// Most of Phobos's names come from Gulliver's Travels (1726): in it, Jonathan Swift
// has the astronomers of the flying island Laputa find two moons of Mars, 151 years
// before Asaph Hall did.

import { A, AU_KM, D2R, SUN_ILLUMINANCE } from "./astro.js";
import { DEIMOS_RADIUS_KM, MARS_RADIUS_KM, PHOBOS_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";
import { WORLDS } from "./worlds.js";

/** Their shapes (km across, the longest way, along their orbit, and up through their poles), how far out from Mars's middle they go round (km), and their pull at the ground (times the Earth's). */
export const MARS_MOON_FACTS = {
  phobos: { size: [26, 22.8, 18.2], orbitKm: 9376, gravity: 0.0006, escapeMs: 11 },
  deimos: { size: [15.6, 12, 10.2], orbitKm: 23458, gravity: 0.0003, escapeMs: 5.6 },
};

/**
 * `kind`: crater, ridge, plain, region (a stretch of ground with a name, taken as
 * round) or point.
 */
export const PHOBOS_SITES = [
  {
    id: "submars",
    name: "Under Mars",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Mars, where Mars hangs straight overhead, 42° across: eighty times as wide as the full Moon from home. It never moves from there. Only its light changes, from a thin crescent to full and back every 7 hours 39 minutes, as Phobos goes round it.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Mars: from here Mars is never seen. Nights here are the darkest on Phobos, with no Mars to light them.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Phobos’s north pole, at the end of its shortest axis. Mars sits low on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Phobos’s south pole, near the crater Hall. Mars sits low on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "stickney",
    name: "Stickney",
    kind: "crater",
    lat: 1,
    lon: -49,
    km: 9,
    note: "By far the biggest crater, 9 km across: a third of the way round Phobos. Whatever made it nearly broke Phobos apart. It’s named after Angeline Stickney Hall, who urged her husband Asaph to keep looking for moons of Mars when he was ready to give up. From here Mars hangs 41° up in the east.",
  },
  {
    id: "limtoc",
    name: "Limtoc",
    kind: "crater",
    lat: -11,
    lon: -54,
    km: 2,
    note: "A crater 2 km across on the floor of Stickney, named after the general in Lilliput who drew up the charges against Gulliver.",
  },
  {
    id: "hall",
    name: "Hall",
    kind: "crater",
    lat: -80,
    lon: 150,
    km: 5.4,
    note: "The second biggest crater, near the south pole, named after Asaph Hall, who found Phobos and Deimos in August 1877 with the big telescope at the US Naval Observatory in Washington.",
  },
  {
    id: "gulliver",
    name: "Gulliver",
    kind: "crater",
    lat: 62,
    lon: -163,
    km: 5.5,
    note: "A crater 5.5 km across, on the far side from Mars, named after Lemuel Gulliver, the surgeon and sea captain of Gulliver’s Travels.",
  },
  {
    id: "roche",
    name: "Roche",
    kind: "crater",
    lat: 53,
    lon: 177,
    km: 2.3,
    note: "Named after Édouard Roche, who worked out in 1848 how close a moon can go round a planet before the planet’s pull tears it apart. Phobos is inside that line already, held together by its own strength: as it spirals in, in 30 to 50 million years it will break up into a ring round Mars, or crash into it.",
  },
  {
    id: "sharpless",
    name: "Sharpless",
    kind: "crater",
    lat: -27.5,
    lon: -154,
    km: 1.8,
    note: "Named after Bevan Sharpless, who found in 1945 that Phobos is speeding up: going round a little faster each year as Mars’s pull draws it in.",
  },
  {
    id: "shklovsky",
    name: "Shklovsky",
    kind: "crater",
    lat: 24,
    lon: 112,
    km: 2,
    note: "Named after Iosif Shklovsky, who wondered in 1959 whether Phobos speeds up because it’s hollow, and so perhaps something built. Spacecraft have since shown it’s a lump of rock, if a loose one: a quarter or more of it is empty space between the rubble.",
  },
  {
    id: "darrest",
    name: "D’Arrest",
    kind: "crater",
    lat: -39,
    lon: -179,
    km: 2.1,
    note: "Named after Heinrich d’Arrest, who searched for moons of Mars in 1862 and 1864, from Copenhagen, and found none: they were too close to its glare for his telescope.",
  },
  {
    id: "todd",
    name: "Todd",
    kind: "crater",
    lat: -9,
    lon: -153,
    km: 2.6,
    note: "Named after David Todd, an American astronomer who took a telescope to the Andes in 1907 to photograph Mars.",
  },
  {
    id: "wendell",
    name: "Wendell",
    kind: "crater",
    lat: -1,
    lon: -132,
    km: 1.7,
    note: "Named after Oliver Wendell, an American astronomer at Harvard who measured how bright the stars are.",
  },
  {
    id: "opik",
    name: "Öpik",
    kind: "crater",
    lat: -7,
    lon: 63,
    km: 2,
    note: "Named after Ernst Öpik, an Estonian astronomer who worked out how often things hit the planets and their moons.",
  },
  {
    id: "drunlo",
    name: "Drunlo",
    kind: "crater",
    lat: 36.5,
    lon: -92,
    km: 4.2,
    note: "A crater 4 km across, named, like most on Phobos, after a character in Gulliver’s Travels: one of the Lilliputians who told the treasurer Flimnap that his wife had visited Gulliver.",
  },
  {
    id: "clustril",
    name: "Clustril",
    kind: "crater",
    lat: 60,
    lon: -91,
    km: 3.4,
    note: "Named after Drunlo’s fellow informer in Lilliput, in Gulliver’s Travels.",
  },
  {
    id: "flimnap",
    name: "Flimnap",
    kind: "crater",
    lat: 60,
    lon: 10,
    km: 1.5,
    note: "Named after the treasurer of Lilliput, in Gulliver’s Travels, who had it in for Gulliver.",
  },
  {
    id: "reldresal",
    name: "Reldresal",
    kind: "crater",
    lat: 41,
    lon: -39,
    km: 2.9,
    note: "Named after Gulliver’s friend in Lilliput, its Secretary for Private Affairs, in Gulliver’s Travels.",
  },
  {
    id: "skyresh",
    name: "Skyresh",
    kind: "crater",
    lat: 52.5,
    lon: 40,
    km: 1.5,
    note: "Named after Skyresh Bolgolam, the High Admiral of Lilliput, who called Gulliver a traitor, in Gulliver’s Travels.",
  },
  {
    id: "grildrig",
    name: "Grildrig",
    kind: "crater",
    lat: 81,
    lon: 165,
    km: 2.6,
    note: "“Grildrig” is what the farmer’s daughter in Brobdingnag, the land of giants, calls the tiny Gulliver, in Gulliver’s Travels.",
  },
  {
    id: "kepler",
    name: "Kepler Dorsum",
    kind: "ridge",
    lat: -45,
    lon: 4,
    km: 15,
    note: "A long ridge, named after Johannes Kepler, who guessed in 1610 that Mars must have two moons, since the Earth has one and Jupiter four.",
  },
  {
    id: "laputa",
    name: "Laputa Regio",
    kind: "region",
    lat: 0,
    lon: 95,
    km: 14,
    note: "Named after Laputa, the flying island in Gulliver’s Travels whose astronomers have found two moons of Mars. From here Mars sits on the horizon in the west, partly hidden.",
  },
  {
    id: "lagado",
    name: "Lagado Planitia",
    kind: "plain",
    lat: 19,
    lon: 129,
    km: 4,
    note: "A low plain, named after Lagado, the city ruled from the flying island Laputa, in Gulliver’s Travels.",
  },
];

/** On Deimos, only two little craters have names: both are writers who wrote of moons of Mars long before they were found. */
export const DEIMOS_SITES = [
  {
    id: "submars",
    name: "Under Mars",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Mars, where Mars hangs straight overhead, 17° across: thirty times as wide as the full Moon from home. It never moves from there: only its light changes, from a thin crescent to full and back every 30 hours.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Mars: from here Mars is never seen.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Deimos’s north pole. Mars sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Deimos’s south pole, by a great hollow 11 km across, worn smooth: whatever made it knocked off a good part of Deimos. Mars sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "voltaire",
    name: "Voltaire",
    kind: "crater",
    lat: 22,
    lon: -3.5,
    km: 1.9,
    note: "The bigger of Deimos’s two named craters, near the middle of the side facing Mars. Voltaire, in his story Micromégas (1752), has a giant from the star Sirius pass two moons of Mars on his travels.",
  },
  {
    id: "swift",
    name: "Swift",
    kind: "crater",
    lat: 12.5,
    lon: 1.8,
    km: 1,
    note: "A crater 1 km across, Mars almost overhead. It’s named after Jonathan Swift, whose Gulliver’s Travels (1726) has two moons of Mars in it, 151 years before they were found.",
  },
];

export const phobosSiteAt = (lat, lon) => siteAt(PHOBOS_SITES, PHOBOS_RADIUS_KM, lat, lon);
export const phobosPlaceName = (lat, lon) => placeNameFrom(PHOBOS_SITES, PHOBOS_RADIUS_KM, lat, lon);
export const deimosSiteAt = (lat, lon) => siteAt(DEIMOS_SITES, DEIMOS_RADIUS_KM, lat, lon);
export const deimosPlaceName = (lat, lon) => placeNameFrom(DEIMOS_SITES, DEIMOS_RADIUS_KM, lat, lon);

// Mars sends back about 17% of the sunlight that falls on it, full (its geometric albedo).
const MARS_ALBEDO = 0.17;

/**
 * Mars as seen from `pos` (J2000, AU, from the Earth's centre) at `ms`: { phaseAngle
 * (degrees: 0 is full), km (to its centre), sunAU (its distance from the Sun), dir
 * (a unit vector to it, J2000) }.
 */
export function marsFrom(pos, ms) {
  const t = A.MakeTime(new Date(ms));
  const m = WORLDS.mars.centre(ms);
  const toMars = { x: m.x - pos.x, y: m.y - pos.y, z: m.z - pos.z };
  const e = A.HelioVector(A.Body.Earth, t);
  const sun = { x: -(e.x + m.x), y: -(e.y + m.y), z: -(e.z + m.z) }; // (from Mars)
  const r = Math.hypot(toMars.x, toMars.y, toMars.z);
  const s = Math.hypot(sun.x, sun.y, sun.z);
  const cos = -(toMars.x * sun.x + toMars.y * sun.y + toMars.z * sun.z) / (r * s);
  return {
    phaseAngle: Math.acos(Math.max(-1, Math.min(1, cos))) / D2R,
    km: r * AU_KM,
    sunAU: s,
    dir: { x: toMars.x / r, y: toMars.y / r, z: toMars.z / r },
  };
}

/**
 * Light from Mars on its moons (lux, on a surface facing it), as earthshine on the
 * Moon (see lunar.js): a lit sphere at its phase. From the middle of Phobos's near
 * side, a full Mars gives over a thousand lux, as much as a dull, overcast day at
 * home, so its nights there are bright.
 */
export function marsshineLux(mars) {
  const a = mars.phaseAngle * D2R;
  const phase = (Math.sin(a) + (Math.PI - a) * Math.cos(a)) / Math.PI;
  const sunlight = SUN_ILLUMINANCE / (mars.sunAU * mars.sunAU);
  return sunlight * MARS_ALBEDO * (MARS_RADIUS_KM / mars.km) ** 2 * phase;
}

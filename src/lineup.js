// The nine planets side by side, at their true sizes (planets.html): which way each is
// turned, how much room it takes, and where it goes in the row. The drawing is in
// scene/lineup.js; this is the arithmetic, so it can be tested without a screen.
//
// Their sizes are to scale, the gaps between them aren't: at the scale of the row, the
// Sun would be a ball as tall as a room, and Neptune a couple of kilometres away. So how
// far out each one is goes along a scale of its own, across the top (distanceX). Or, with
// the sizes toggle, their sizes are on a logarithmic scale: each is drawn as big as the logarithm
// of its size, so they keep their order but Jupiter no longer dwarfs Pluto.

import { Matrix4, Vector3 } from "three";

import {
  AU_KM,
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
  SUN_RADIUS_KM,
  URANUS_EQUATOR_KM,
  URANUS_POLAR_KM,
  VENUS_RADIUS_KM,
} from "./constants.js";
import { RINGS_OUTER_KM } from "./rings.js";

/**
 * On the logarithmic scale, a planet's radius is drawn as log(radius / LOG_FROM_KM): every
 * tenfold in size adds the same to it. (A world this big would shrink to nothing.)
 */
export const LOG_FROM_KM = 100;

/** How far each one's pole is tipped towards you, so Saturn's rings open out (radians). */
export const TIP = (22 * Math.PI) / 180;

/**
 * From the Sun outwards: each one's size (km, across its equator and pole to pole), how
 * far its axis is tipped from upright (degrees: over 90 turns backwards), how far it is
 * from the Sun on average (AU), how long its year and its turn are (Earth days), and
 * how it's lit: `rocky` (flat when full, like the Moon) or a ball of cloud, darker
 * towards its edge. `map`: its texture (Venus's clouds are drawn from clouds.js).
 */
export const LINEUP = [
  {
    id: "mercury",
    name: "Mercury",
    equatorKm: MERCURY_RADIUS_KM,
    poleKm: MERCURY_RADIUS_KM,
    tilt: 0.03,
    au: 0.387,
    yearDays: 87.969,
    spinDays: 58.646,
    rocky: true,
    map: "textures/mercury.jpg",
  },
  {
    id: "venus",
    name: "Venus",
    equatorKm: VENUS_RADIUS_KM,
    poleKm: VENUS_RADIUS_KM,
    tilt: 177.4,
    au: 0.723,
    yearDays: 224.701,
    spinDays: 243.02,
    note: "Turns backwards",
  },
  {
    id: "earth",
    name: "Earth",
    equatorKm: EARTH_RADIUS_KM,
    poleKm: EARTH_RADIUS_KM,
    tilt: 23.44,
    au: 1,
    yearDays: 365.256,
    spinDays: 0.99727,
    rocky: true,
    map: "textures/earth-day.jpg",
    night: "textures/earth-night.jpg",
  },
  {
    id: "mars",
    name: "Mars",
    equatorKm: MARS_RADIUS_KM,
    poleKm: MARS_RADIUS_KM,
    tilt: 25.19,
    au: 1.524,
    yearDays: 686.98,
    spinDays: 1.025957,
    rocky: true,
    map: "textures/mars.jpg",
  },
  {
    id: "jupiter",
    name: "Jupiter",
    equatorKm: JUPITER_EQUATOR_KM,
    poleKm: JUPITER_POLAR_KM,
    tilt: 3.13,
    au: 5.203,
    yearDays: 4332.59,
    spinDays: 0.413538,
    map: "textures/jupiter.jpg",
  },
  {
    id: "saturn",
    name: "Saturn",
    equatorKm: SATURN_EQUATOR_KM,
    poleKm: SATURN_POLAR_KM,
    tilt: 26.73,
    au: 9.537,
    yearDays: 10759.22,
    spinDays: 0.4440092,
    map: "textures/saturn.jpg",
    ringsKm: RINGS_OUTER_KM,
  },
  {
    id: "uranus",
    name: "Uranus",
    equatorKm: URANUS_EQUATOR_KM,
    poleKm: URANUS_POLAR_KM,
    tilt: 97.77,
    au: 19.19,
    yearDays: 30688.5,
    spinDays: 0.71833,
    map: "textures/uranus.jpg",
    note: "Lies on its side",
  },
  {
    id: "neptune",
    name: "Neptune",
    equatorKm: NEPTUNE_EQUATOR_KM,
    poleKm: NEPTUNE_POLAR_KM,
    tilt: 28.32,
    au: 30.07,
    yearDays: 60189,
    spinDays: 0.66526,
    map: "textures/neptune.jpg",
  },
  {
    id: "pluto",
    name: "Pluto",
    equatorKm: PLUTO_RADIUS_KM,
    poleKm: PLUTO_RADIUS_KM,
    tilt: 122.53,
    au: 39.48,
    yearDays: 90560,
    spinDays: 6.3872304,
    rocky: true,
    map: "textures/pluto.jpg",
    note: "A dwarf planet since 2006",
  },
];

/**
 * The Sun, to add at the start of the row: as LINEUP's entries, with `star` (it shines
 * with its own light) and no year. It turns once in 25.4 days at its sunspots' latitudes.
 */
export const SUN = {
  id: "sun",
  name: "Sun",
  equatorKm: SUN_RADIUS_KM,
  poleKm: SUN_RADIUS_KM,
  tilt: 7.25,
  au: 0,
  spinDays: 25.38,
  star: true,
  note: "Our star",
};

/**
 * Which way a planet is turned, as seen in the row: its axis leant over sideways by its
 * tilt (from upright, as if its orbit ran across the page), then tipped towards you by
 * TIP. Its own y is its axis.
 */
export function orientation(planet, out = new Matrix4()) {
  const lean = new Matrix4().makeRotationZ((-planet.tilt * Math.PI) / 180);
  return out.makeRotationX(TIP).multiply(lean);
}

/**
 * How far it reaches from its middle (km), across the page and up it: its globe, or
 * Saturn's rings, a circle round its equator seen slantwise.
 */
export function reach(planet) {
  const axis = new Vector3(0, 1, 0).applyMatrix4(orientation(planet));
  // (A circle of radius r, square to `axis`, reaches r·√(1 − axis.x²) across and r·√(1 − axis.y²) up.)
  const ring = planet.ringsKm ?? 0;
  // (A squashed globe, turned: near enough, its equator across and its pole up, mixed by how it's turned.)
  const globe = (along) => Math.hypot(planet.equatorKm * Math.sqrt(1 - along * along), planet.poleKm * along);
  return {
    x: Math.max(globe(axis.x), ring * Math.sqrt(1 - axis.x * axis.x)),
    y: Math.max(globe(axis.y), ring * Math.sqrt(1 - axis.y * axis.y)),
  };
}

/**
 * How big a planet is drawn, as pixels a km beside the Earth's: 1 at true sizes (`log` 0),
 * and on the logarithmic scale (`log` 1), its log(radius / LOG_FROM_KM) over its radius,
 * beside the Earth's. In between, part way (multiplied, so it grows or shrinks evenly).
 */
export function sizeWeight(planet, log = 0) {
  const perKm = (km) => Math.log(km / LOG_FROM_KM) / km;
  const full = perKm(planet.equatorKm) / perKm(EARTH_RADIUS_KM);
  return full ** log;
}

/**
 * Where everything goes, for a page `width` × `height` (CSS pixels): `scale` (pixels a
 * km), each planet's middle (`x`, and `y`, the same for all, so they line up along the
 * middle), how wide its column is (`column`: never narrower than `minColumn`, for the
 * words under it, or, if that's too wide for the page, down to `leastColumn`), where
 * the words start (`textTop`, with `bottom` pixels kept clear below them), and how wide the row is in all
 * (`width`: wider than the page, to scroll across, if it can't fit). `log`: true sizes
 * (0), the logarithmic scale (1), or part way between, as it moves from one to the other;
 * each planet's `pxPerKm` is how big it's drawn. `presence`: by id, how far each one is
 * there (0 to 1, as the Sun comes or goes: it shrinks, and its column closes up); 1 if not given.
 */
export function layout(
  planets,
  width,
  height,
  {
    minColumn = 112,
    leastColumn = 96,
    gap = 18,
    margin = 32,
    top = 96,
    textHeight = 150,
    bottom = 32,
    maxScale = Infinity,
    log = 0,
    presence = {},
  } = {}
) {
  const there = planets.map((p) => presence[p.id] ?? 1);
  // (The gap before each: none before the first that's there.)
  let before = 0;
  const gaps = there.map((t) => {
    const g = gap * Math.min(t, before);
    before = Math.max(before, t);
    return g;
  });
  const weights = planets.map((p, i) => sizeWeight(p, log) * there[i]);
  // (In pixels a unit of scale: true km at true sizes.)
  const reaches = planets.map((p, i) => {
    const r = reach(p);
    return { x: r.x * weights[i], y: r.y * weights[i] };
  });
  const fixed = 2 * margin + gaps.reduce((a, b) => a + b, 0);
  // (Narrower columns, if that lets the row fit the page.)
  const count = there.reduce((a, b) => a + b, 0);
  const least = Math.max(leastColumn, Math.min(minColumn, (width - fixed) / count));
  const columnsAt = (s) => reaches.map((r, i) => Math.max(least, 2 * r.x * s) * there[i]);
  const rowWidth = (s) => fixed + columnsAt(s).reduce((a, b) => a + b, 0);
  // The widest row the page has room for (or, if even the narrowest is too wide, that one).
  const room = Math.max(width, rowWidth(0));
  let lo = 0;
  let hi = 1;
  while (rowWidth(hi) < room) hi *= 2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (rowWidth(mid) <= room) lo = mid;
    else hi = mid;
  }
  const tallest = Math.max(...reaches.map((r) => r.y));
  const roomUp = Math.max(40, height - top - textHeight - bottom);
  const scale = Math.min(lo, roomUp / (2 * tallest), maxScale);

  const columns = columnsAt(scale);
  const used = rowWidth(scale);
  const rowLeft = Math.max(0, (room - used) / 2);
  let x = rowLeft + margin;
  const centres = columns.map((c, i) => {
    x += gaps[i];
    const centre = x + c / 2;
    x += c;
    return centre;
  });
  // The row and the words under it, together in the middle of the room below the title.
  const block = 2 * tallest * scale + 28 + textHeight;
  const y = top + Math.max(0, (height - bottom - top - block) / 2) + tallest * scale;
  return {
    scale,
    width: room,
    y,
    textTop: y + tallest * scale + 28,
    planets: planets.map((p, i) => ({
      ...p,
      x: centres[i],
      column: columns[i],
      reach: reaches[i],
      pxPerKm: scale * weights[i],
      presence: there[i],
    })),
  };
}

const grouped = (n, digits = 0) => n.toLocaleString("en-GB", { maximumFractionDigits: digits });

/** A length of time in Earth days, as words: hours under a couple of days, years over one. */
export function duration(days) {
  if (days < 2) {
    const minutes = Math.round(days * 24 * 60);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h} h ${m} min` : `${h} hours`;
  }
  if (days < 365.25 * 2) return `${grouped(days, days < 100 ? 1 : 0)} days`;
  const years = days / 365.256;
  return `${grouped(years, years < 100 ? 1 : 0)} years`;
}

/** A distance in km, as words: millions, or billions further out. */
export function distance(km) {
  if (km >= 1e9) return `${grouped(km / 1e9, 1)} billion km`;
  return `${grouped(km / 1e6)} million km`;
}

/** The few facts shown under a planet: [label, value] pairs. */
export function facts(planet) {
  const diameter = (2 * (2 * planet.equatorKm + planet.poleKm)) / 3;
  const earths = diameter / (2 * EARTH_RADIUS_KM);
  if (planet.star) {
    return [
      ["Across", `${grouped(Math.round(diameter / 100) * 100)} km`],
      ["Size", `${grouped(earths)} Earths`],
      ["Mass", "99.86% of the Solar System’s"],
      ["Turns in", duration(planet.spinDays)],
    ];
  }
  return [
    ["Across", `${grouped(Math.round(diameter / 10) * 10)} km`],
    ["Size", planet.id === "earth" ? "1 Earth" : `${grouped(earths, earths < 10 ? 2 : 1)} Earths`],
    ["From the Sun", distance(planet.au * AU_KM)],
    ["Year", duration(planet.yearDays)],
    ["Turns in", duration(planet.spinDays)],
  ];
}

/**
 * At the row's scale (pixels a km): how many pixels across the Sun would be, and how far
 * away, in metres, Neptune would be (taking a CSS pixel as 1/96 of an inch).
 */
export function atThisScale(scale) {
  const metresPerPx = 0.0254 / 96;
  return {
    sunPx: 2 * SUN_RADIUS_KM * scale,
    neptuneM: 30.07 * AU_KM * scale * metresPerPx,
  };
}

// How far out each one is, along a scale across the top of the page, from the Sun at
// its left end: true distances, or logarithmic ones, where each step along it is the same
// many times further out, so the four inner planets aren't crowded into its first few
// per cent. (Its scale is its own: at the planets' true sizes, Neptune would be
// kilometres away.)

/** Where the true scale ends (km): a little past Pluto's average distance. */
export const DISTANCE_TRUE_KM = 6e9;
/** Where the logarithmic one starts and ends (km): inside Mercury's, past Pluto's. */
export const DISTANCE_LOG_KM = [40e6, 7e9];
/** On the logarithmic scale, the room left between the Sun and its start (pixels). */
export const LOG_GAP_PX = 44;

/** The marks along each scale (km) and what they say. */
export const DISTANCE_TICKS = {
  true: [1, 2, 3, 4, 5].map((b) => ({ km: b * 1e9, label: `${b} billion km` })),
  log: [
    [50e6, "50 million km"],
    [100e6, "100 million km"],
    [200e6, "200 million km"],
    [500e6, "500 million km"],
    [1e9, "1 billion km"],
    [2e9, "2 billion km"],
    [5e9, "5 billion km"],
  ].map(([km, label]) => ({ km, label })),
};

/**
 * Where something `km` from the Sun goes along the scale, from `left` (the Sun) to `right`
 * (pixels): `log` 0 on the true scale, 1 on the logarithmic one, or part way between
 * (each point slides straight from one place to the other). On the logarithmic scale,
 * anything closer in than its start is at the Sun.
 */
export function distanceX(km, left, right, log = 0) {
  const onTrue = left + (km / DISTANCE_TRUE_KM) * (right - left);
  const [from, to] = DISTANCE_LOG_KM;
  const start = left + LOG_GAP_PX;
  const along = km > 0 ? Math.log(km / from) / Math.log(to / from) : -Infinity;
  const onLog = along < 0 ? left : start + along * (right - start);
  return onTrue + (onLog - onTrue) * log;
}

/** How far out the four inner planets all are, as a share of the way out to Pluto. */
export function innerShare(planets = LINEUP) {
  const au = (id) => planets.find((p) => p.id === id).au;
  return au("mars") / au("pluto");
}

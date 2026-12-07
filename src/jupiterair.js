// Jupiter's air, from above its clouds all the way down to its core, and what it
// does to the light at each depth.
//
// Jupiter has no ground. Its clouds are three decks, one under another, as the Galileo
// probe found falling through them in 1995: white ammonia ice at the top (about where
// the pressure's the same as the Earth's at sea level: the top of the "globe"),
// ammonium hydrosulphide, browner, some 30 to 50 km down, and water, like the Earth's
// clouds, at 70 to 90 km. Above them the hydrogen scatters blue light, as the Earth's
// air does, so the sky's blue by day. Below them the sunlight soon gives out: by 150
// km down, where the probe's last word came from at 22 times the Earth's air pressure
// and 150 °C, it's dark. Further down, it only gets hotter and denser: a thousand
// kilometres down, the hydrogen glows red-hot; at 10,000 km, squeezed by millions of
// times the Earth's air pressure, it turns into a liquid metal; and the core, if
// there is one, is at about 20,000 °C, hotter than the Sun's surface. There's no
// surface on the way down, only air turning gradually into liquid.
//
// It's a simple model, as clouds.js is for Venus: the clear air above the clouds is
// drawn as the Earth's (see ATMOSPHERES.jupiter in scene/atmosphere.js), and these
// numbers dim, light and colour everything below it. Its depths are measured down
// from the top of the clouds; worlds.js measures heights up from the core.

import { MathUtils } from "three";

import { JUPITER_CORE_KM, JUPITER_RADIUS_KM } from "./constants.js";

/** From the core to the top of the clouds (km): the depth of the whole air, and all the way down. */
export const JUPITER_DEPTH_KM = JUPITER_RADIUS_KM - JUPITER_CORE_KM;

// The three decks of cloud: from and to (km down from the top), and how thick each is
// (its optical depth in visible light).
const DECKS = [
  { from: -5, to: 15, depth: 3, name: "ammonia" },
  { from: 30, to: 50, depth: 5, name: "ammonium hydrosulphide" },
  { from: 70, to: 90, depth: 10, name: "water" },
];
// How much the hydrogen and helium scatter, as an optical depth for each bar of
// pressure above you: about the Earth's for the same weight of air, more for each bar,
// since Jupiter's lighter gas has more molecules for its weight, and its stronger pull
// makes a bar less of it. (See ATMOSPHERES.jupiter.)
const RAYLEIGH_PER_BAR = 0.105;

/**
 * The temperature (kelvin) down in the air: at the top of the clouds about −110 °C,
 * then hotter all the way down, from the probe's measurements to 150 km, and models of
 * Jupiter's insides below that. [km down, kelvin]
 */
const TEMPERATURE = [
  [0, 165],
  [150, 425],
  [1000, 2000],
  [3000, 3500],
  [10000, 7000],
  [20000, 10000],
  [40000, 15000],
  [JUPITER_DEPTH_KM, 20000],
];
/** How bright the fog and overcast are (as the share in clouds.js), with depth: [km down, share]. */
const SHARE = [
  [-5, 0.8],
  [15, 0.6],
  [50, 0.25],
  [90, 0.05],
  [150, 0.008],
  [400, 2e-4],
  [1000, 1e-7],
];
/** And the colour of that light (red, green, blue): cream at the top, browner below, then a dull red-brown. */
const TINT = [
  [-5, [1, 0.96, 0.88]],
  [50, [1, 0.86, 0.66]],
  [150, [1, 0.7, 0.45]],
  [400, [1, 0.6, 0.35]],
];

const clamp01 = (x) => MathUtils.clamp(x, 0, 1);
const smooth = (x) => x * x * (3 - 2 * x);
const LUMA = [0.2126, 0.7152, 0.0722];
const asWhite = (c) => {
  const y = c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];
  return c.map((v) => v / y);
};
/** Along a table of [x, y]: straight between its rows, or `inScale` between their logarithms. */
function along(table, x, inScale = false) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i];
    if (x > x1) continue;
    const [x0, y0] = table[i - 1];
    const k = (x - x0) / (x1 - x0);
    if (Array.isArray(y0)) return y0.map((v, j) => v + (y1[j] - v) * k);
    return inScale ? y0 * (y1 / y0) ** k : y0 + (y1 - y0) * k;
  }
  return table[table.length - 1][1];
}

/** How far down from the top of the clouds `km` above the core is (negative above them). */
const downFrom = (km) => JUPITER_DEPTH_KM - km;

/** The temperature (kelvin) `km` above the core. */
export function temperatureAt(km) {
  return along(TEMPERATURE, Math.max(0, downFrom(km)));
}

/**
 * Deeper down, where the hydrogen's squeezed into a liquid and the sum below no longer
 * holds, the pressure (bars) from models of Jupiter's insides: [km down, bars]. A
 * million and a half where it turns metallic, and some 40 million at the core.
 */
const DEEP_PRESSURE = [
  [3000, 1e5],
  [10000, 1.5e6],
  [20000, 7e6],
  [40000, 2.5e7],
  [JUPITER_DEPTH_KM, 4e7],
];
/** Down to here, the pressure climbs with the temperature (see pressureAt); below, DEEP_PRESSURE. */
const SHALLOW_KM = 1000;

/**
 * The pressure (in bars: the Earth's at sea level is 1) `km` above the core. Above the
 * clouds it halves every 17 km or so; below them it climbs with the temperature, as in
 * air that's stirred from below (as T^3.5, for hydrogen), and deeper still, as
 * DEEP_PRESSURE has it.
 */
export function pressureAt(km) {
  const d = downFrom(km);
  if (d <= 0) return Math.exp(d / 24);
  const adiabat = (t) => (t / 165) ** 3.5;
  if (d <= SHALLOW_KM) return adiabat(temperatureAt(km));
  return along([[SHALLOW_KM, adiabat(along(TEMPERATURE, SHALLOW_KM))], ...DEEP_PRESSURE], d, true);
}

/** How much of a deck of cloud from `from` to `to` (km down) is above depth `d`, 0…1. */
const overhead = (deck, d) => smooth(clamp01((d - deck.from) / (deck.to - deck.from)));

/**
 * The optical depth above you, `km` above the core, beyond the clear air above the
 * clouds (which the sky's own model takes care of: see ATMOSPHERES.jupiter): the decks
 * of cloud, and the air below their top, thick enough by 100 km down to scatter all
 * the light that comes.
 */
export function airAbove(km) {
  const d = downFrom(km);
  let tau = RAYLEIGH_PER_BAR * Math.max(0, pressureAt(km) - 1);
  for (const deck of DECKS) tau += deck.depth * overhead(deck, d);
  return tau;
}

// The glow of the hot air, as clouds.js has Venus's (cd/m², as seen: ten times its true
// brightness while it's faint, at the threshold of seeing). Hydrogen this hot is clear,
// at first: it only glows once it's dense enough to be opaque, over its first thousand
// kilometres down. Soon it's far brighter than the Sun's face: held here at about a
// bright day's sky, since the eye adapts to it all round anyway.
const GLOW_SEEN = 0.012; // at…
const GLOW_K = 738; // …this temperature (kelvin), as on Venus
const HC_LK = 22130; // (see clouds.js)
const GLOW_MOST = 20000;
const OPAQUE = [300, 1500]; // km down: where the hot air starts to glow, and glows fully

/** The colour of something glowing at `kelvin` (as bright as white): from deep red, through white, to blue-white. */
export function glowColour(kelvin) {
  // (Planck's law at the three colours' wavelengths, as in scene/atmosphere.js.)
  const planck = (nm) => nm ** -5 / Math.expm1(1.4388e7 / (nm * kelvin));
  return asWhite([planck(610), planck(550), planck(465)].map((v) => v / planck(550)));
}

/** How bright the hot air's glow is (cd/m², as seen), `km` above the core. */
export function glowAt(km) {
  const t = temperatureAt(km);
  const opaque = smooth(clamp01((downFrom(km) - OPAQUE[0]) / (OPAQUE[1] - OPAQUE[0])));
  return Math.min(GLOW_MOST, GLOW_SEEN * Math.exp(HC_LK / GLOW_K - HC_LK / t)) * opaque;
}

/**
 * The light round you, `km` above the core, as cloudLight in clouds.js has it for
 * Venus: { depth, fog, share, shape, tint, glow, glowTint }.
 */
export function jupiterLight(km) {
  const d = downFrom(km);
  const depth = airAbove(km);
  const fog = 1 - Math.exp(-Math.min(depth, 30));
  // (Between the decks, and below them, an overcast: in them, fog.)
  const inDeck = Math.max(...DECKS.map((deck) => smooth(clamp01(1 - Math.abs(d - (deck.from + deck.to) / 2) / 15))));
  return {
    depth,
    fog,
    share: along(SHARE, d, true) * fog * (d > SHARE[SHARE.length - 1][0] ? 0 : 1),
    shape: d < 0 ? 0 : 1 - inDeck,
    tint: asWhite(along(TINT, d)),
    glow: glowAt(km),
    glowTint: glowColour(temperatureAt(km)),
  };
}

/** Where `km` above the core is, for a word on screen: "above", "in" or "below" the clouds. */
export function inJupiterClouds(km) {
  const d = downFrom(km);
  if (d <= 0) return "above";
  return d < DECKS[DECKS.length - 1].to ? "in" : "below";
}

/** Jupiter's clouds as a deck, as clouds.js's VENUS_CLOUDS. `top` and `base`: km above the core. */
export const JUPITER_CLOUDS = {
  top: JUPITER_DEPTH_KM,
  base: JUPITER_DEPTH_KM - DECKS[DECKS.length - 1].to,
  above: airAbove,
  light: jupiterLight,
  // (As on Venus: thick clouds spread out a low Sun's light, and less of it gets in.)
  sunShare: (alt) => {
    const mu = Math.max(0, Math.sin(MathUtils.degToRad(alt)));
    const dusk = 0.004 * smooth(clamp01((alt + 8) / 8));
    return Math.min(1, mu * (0.4 + 0.6 * mu) + dusk);
  },
  where: inJupiterClouds,
  starlit: 0.008,
  airTop: [60, 150],
};

/** How far below the top of the clouds `km` above the core is (km: negative above them). */
export const belowTops = downFrom;

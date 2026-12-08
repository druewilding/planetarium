// The air of a giant planet (Jupiter, Saturn), from above its clouds all the way down to
// its core, and what it does to the light at each depth: a simple model, as clouds.js
// is for Venus, made from each planet's numbers (see jupiterair.js, saturnair.js).
//
// There's no ground: below the clouds the air only gets hotter and denser, till it's a
// liquid, then a liquid metal. The clear air above the clouds is drawn as the Earth's
// (see ATMOSPHERES in scene/atmosphere.js), and these numbers dim, light and colour
// everything below it. Depths are measured down from the top of the clouds (where the
// pressure's the same as at sea level at home); worlds.js measures heights up from the
// core.

import { MathUtils } from "three";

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

// The glow of the hot air, as clouds.js has Venus's (cd/m², as seen: ten times its true
// brightness while it's faint, at the threshold of seeing). Hydrogen this hot is clear,
// at first: it only glows once it's dense enough to be opaque (`opaque`, below). Soon
// it's far brighter than the Sun's face: held here at about a bright day's sky, since the
// eye adapts to it all round anyway.
const GLOW_SEEN = 0.012; // at…
const GLOW_K = 738; // …this temperature (kelvin), as on Venus
const HC_LK = 22130; // (see clouds.js)
const GLOW_MOST = 20000;

/** The colour of something glowing at `kelvin` (as bright as white): from deep red, through white, to blue-white. */
export function glowColour(kelvin) {
  // (Planck's law at the three colours' wavelengths, as in scene/atmosphere.js.)
  const planck = (nm) => nm ** -5 / Math.expm1(1.4388e7 / (nm * kelvin));
  return asWhite([planck(610), planck(550), planck(465)].map((v) => v / planck(550)));
}

/**
 * A giant planet's air, from its numbers:
 * - `depthKm`: from the core to the top of the clouds.
 * - `decks`: its decks of cloud, { from, to (km down from the top), depth (optical), name }.
 * - `rayleighPerBar`: how much its hydrogen and helium scatter, as an optical depth for
 *   each bar of pressure above you, below the clouds' top.
 * - `temperature`: [km down, kelvin], `topK` the first.
 * - `scaleKm`: above the clouds, how far up the pressure takes to fall by e.
 * - `shallowKm`: down to here, the pressure climbs with the temperature, as in air stirred
 *   from below (as T^3.5, for hydrogen); below, `deepPressure` ([km down, bars]), from
 *   models of its insides.
 * - `share`, `tint`: how bright the fog and overcast are, and their colour, with depth
 *   ([km down, share], [km down, [r, g, b]]).
 * - `opaque`: km down, where the hot air starts to glow, and glows fully.
 * - `airTop`: how far over the clouds' top the thin air above them runs out (km), fading.
 */
export function giantAir(spec) {
  const { depthKm, decks, rayleighPerBar, temperature, scaleKm, shallowKm, deepPressure, share, tint, opaque } = spec;
  const topK = temperature[0][1];
  /** How far down from the top of the clouds `km` above the core is (negative above them). */
  const downFrom = (km) => depthKm - km;
  /** The temperature (kelvin) `km` above the core. */
  const temperatureAt = (km) => along(temperature, Math.max(0, downFrom(km)));
  /** The pressure (bars: the Earth's at sea level is 1) `km` above the core. */
  function pressureAt(km) {
    const d = downFrom(km);
    if (d <= 0) return Math.exp(d / scaleKm);
    const adiabat = (t) => (t / topK) ** 3.5;
    if (d <= shallowKm) return adiabat(temperatureAt(km));
    return along([[shallowKm, adiabat(along(temperature, shallowKm))], ...deepPressure], d, true);
  }
  /** How much of a deck of cloud is above depth `d`, 0…1. */
  const overhead = (deck, d) => smooth(clamp01((d - deck.from) / (deck.to - deck.from)));
  /**
   * The optical depth above you, `km` above the core, beyond the clear air above the
   * clouds (which the sky's own model takes care of): the decks of cloud, and the air
   * below their top, thick enough some way down to scatter all the light that comes.
   */
  function airAbove(km) {
    const d = downFrom(km);
    let tau = rayleighPerBar * Math.max(0, pressureAt(km) - 1);
    for (const deck of decks) tau += deck.depth * overhead(deck, d);
    return tau;
  }
  /** How bright the hot air's glow is (cd/m², as seen), `km` above the core. */
  function glowAt(km) {
    const t = temperatureAt(km);
    const o = smooth(clamp01((downFrom(km) - opaque[0]) / (opaque[1] - opaque[0])));
    return Math.min(GLOW_MOST, GLOW_SEEN * Math.exp(HC_LK / GLOW_K - HC_LK / t)) * o;
  }
  /** The light round you, `km` above the core, as cloudLight in clouds.js has it for Venus. */
  function light(km) {
    const d = downFrom(km);
    const depth = airAbove(km);
    const fog = 1 - Math.exp(-Math.min(depth, 30));
    // (Between the decks, and below them, an overcast: in them, fog.)
    const half = (deck) => Math.max(15, (deck.to - deck.from) * 0.75);
    const inDeck = Math.max(
      ...decks.map((deck) => smooth(clamp01(1 - Math.abs(d - (deck.from + deck.to) / 2) / half(deck))))
    );
    return {
      depth,
      fog,
      share: along(share, d, true) * fog * (d > share[share.length - 1][0] ? 0 : 1),
      shape: d < 0 ? 0 : 1 - inDeck,
      tint: asWhite(along(tint, d)),
      glow: glowAt(km),
      glowTint: glowColour(temperatureAt(km)),
    };
  }
  /** Where `km` above the core is, for a word on screen: "above", "in" or "below" the clouds. */
  function where(km) {
    const d = downFrom(km);
    if (d <= 0) return "above";
    return d < decks[decks.length - 1].to ? "in" : "below";
  }
  /** Its clouds as a deck, as clouds.js's VENUS_CLOUDS. `top` and `base`: km above the core. */
  const clouds = {
    top: depthKm,
    base: depthKm - decks[decks.length - 1].to,
    above: airAbove,
    light,
    // (As on Venus: thick clouds spread out a low Sun's light, and less of it gets in.)
    sunShare: (alt) => {
      const mu = Math.max(0, Math.sin(MathUtils.degToRad(alt)));
      const dusk = 0.004 * smooth(clamp01((alt + 8) / 8));
      return Math.min(1, mu * (0.4 + 0.6 * mu) + dusk);
    },
    where,
    starlit: 0.008,
    airTop: spec.airTop,
    // (For the card: how hot it is, and how thick the air is, where you are.)
    temperatureAt,
    pressureAt,
    belowTops: downFrom,
  };
  return { depthKm, temperatureAt, pressureAt, airAbove, glowAt, light, where, clouds, belowTops: downFrom };
}

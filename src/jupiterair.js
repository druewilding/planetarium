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
// It's a simple model (see giantair.js): the clear air above the clouds is drawn as the
// Earth's (see ATMOSPHERES.jupiter in scene/atmosphere.js), and these numbers dim, light
// and colour everything below it. Its depths are measured down from the top of the
// clouds; worlds.js measures heights up from the core.

import { JUPITER_CORE_KM, JUPITER_RADIUS_KM } from "./constants.js";
import { giantAir } from "./giantair.js";

export { glowColour } from "./giantair.js";

/** From the core to the top of the clouds (km): the depth of the whole air, and all the way down. */
export const JUPITER_DEPTH_KM = JUPITER_RADIUS_KM - JUPITER_CORE_KM;

const air = giantAir({
  depthKm: JUPITER_DEPTH_KM,
  // The three decks of cloud: from and to (km down from the top), and how thick each is
  // (its optical depth in visible light).
  decks: [
    { from: -5, to: 15, depth: 3, name: "ammonia" },
    { from: 30, to: 50, depth: 5, name: "ammonium hydrosulphide" },
    { from: 70, to: 90, depth: 10, name: "water" },
  ],
  // How much the hydrogen and helium scatter, for each bar of pressure above you: about
  // the Earth's for the same weight of air, more for each bar, since Jupiter's lighter gas
  // has more molecules for its weight, and its stronger pull makes a bar less of it. (See
  // ATMOSPHERES.jupiter.)
  rayleighPerBar: 0.105,
  // At the top of the clouds about −110 °C, then hotter all the way down, from the probe's
  // measurements to 150 km, and models of Jupiter's insides below that.
  temperature: [
    [0, 165],
    [150, 425],
    [1000, 2000],
    [3000, 3500],
    [10000, 7000],
    [20000, 10000],
    [40000, 15000],
    [JUPITER_DEPTH_KM, 20000],
  ],
  // Above the clouds, the pressure halves every 17 km or so.
  scaleKm: 24,
  // Deeper down, where the hydrogen's squeezed into a liquid: a million and a half bars
  // where it turns metallic, and some 40 million at the core.
  shallowKm: 1000,
  deepPressure: [
    [3000, 1e5],
    [10000, 1.5e6],
    [20000, 7e6],
    [40000, 2.5e7],
    [JUPITER_DEPTH_KM, 4e7],
  ],
  // How bright the fog and overcast are (as the share in clouds.js), and their colour:
  // cream at the top, browner below, then a dull red-brown.
  share: [
    [-5, 0.8],
    [15, 0.6],
    [50, 0.25],
    [90, 0.05],
    [150, 0.008],
    [400, 2e-4],
    [1000, 1e-7],
  ],
  tint: [
    [-5, [1, 0.96, 0.88]],
    [50, [1, 0.86, 0.66]],
    [150, [1, 0.7, 0.45]],
    [400, [1, 0.6, 0.35]],
  ],
  // (It glows over its first thousand kilometres down.)
  opaque: [300, 1500],
  airTop: [60, 150],
});

/** The temperature (kelvin) `km` above the core. */
export const temperatureAt = air.temperatureAt;
/**
 * The pressure (in bars: the Earth's at sea level is 1) `km` above the core. Above the
 * clouds it halves every 17 km or so; below them it climbs with the temperature, and
 * deeper still, as models of its insides have it.
 */
export const pressureAt = air.pressureAt;
/** The optical depth above you, `km` above the core, beyond the clear air above the clouds. */
export const airAbove = air.airAbove;
/** How bright the hot air's glow is (cd/m², as seen), `km` above the core. */
export const glowAt = air.glowAt;
/** The light round you, `km` above the core: { depth, fog, share, shape, tint, glow, glowTint }. */
export const jupiterLight = air.light;
/** Where `km` above the core is, for a word on screen: "above", "in" or "below" the clouds. */
export const inJupiterClouds = air.where;
/** Jupiter's clouds as a deck, as clouds.js's VENUS_CLOUDS. `top` and `base`: km above the core. */
export const JUPITER_CLOUDS = air.clouds;
/** How far below the top of the clouds `km` above the core is (km: negative above them). */
export const belowTops = air.belowTops;

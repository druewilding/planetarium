// Saturn's air, from above its clouds all the way down to its core, and what it does to
// the light at each depth: Jupiter's (see jupiterair.js), but colder, and stretched out.
//
// Saturn pulls less than half as hard as Jupiter, so its air is piled less tightly, and
// colder, so its clouds form deeper down: white ammonia ice at the top, around where the
// pressure's the same as the Earth's at sea level (the top of the "globe"), ammonium
// hydrosulphide some 80 to 115 km down, and water, like the Earth's clouds, at 180 to
// 230 km. A haze high above them, thicker than Jupiter's, hides them, which is why
// Saturn looks so smooth and pale. Further down, as in Jupiter, the air only gets
// hotter and denser: thousands of kilometres down, the hydrogen glows red-hot; at about
// 25,000 km, squeezed by two million times the Earth's air pressure, it turns into a
// liquid metal, and helium, which no longer mixes with it there, falls through it as
// rain. No probe has been below the clouds: the numbers below them are from models.
//
// A simple model (see giantair.js): the clear air above the clouds is drawn as the
// Earth's (see ATMOSPHERES.saturn in scene/atmosphere.js), and these numbers dim, light
// and colour everything below it. Its depths are measured down from the top of the
// clouds; worlds.js measures heights up from the core.

import { SATURN_CORE_KM, SATURN_RADIUS_KM } from "./constants.js";
import { giantAir } from "./giantair.js";

/** From the core to the top of the clouds (km): the depth of the whole air, and all the way down. */
export const SATURN_DEPTH_KM = SATURN_RADIUS_KM - SATURN_CORE_KM;

const air = giantAir({
  depthKm: SATURN_DEPTH_KM,
  // (Thicker than Jupiter's, under the haze, and further apart.)
  decks: [
    { from: -10, to: 30, depth: 4, name: "ammonia" },
    { from: 80, to: 115, depth: 5, name: "ammonium hydrosulphide" },
    { from: 180, to: 230, depth: 10, name: "water" },
  ],
  // Its hydrogen scatters as Jupiter's does, for each molecule, but Saturn's weaker pull
  // makes a bar of it more than twice as much air. (See ATMOSPHERES.saturn.)
  rayleighPerBar: 0.29,
  // At the top of the clouds about −140 °C, then hotter by about three quarters of a
  // degree for each km down, as in air stirred from below, and as models of Saturn's
  // insides have it deeper.
  temperature: [
    [0, 134],
    [150, 245],
    [400, 430],
    [1000, 850],
    [3000, 2000],
    [10000, 4000],
    [25000, 7000],
    [35000, 9000],
    [SATURN_DEPTH_KM, 12000],
  ],
  // Above the clouds, the pressure halves every 30 km or so.
  scaleKm: 45,
  // Deeper down: two million bars where the hydrogen turns metallic, and some ten million
  // at the core.
  shallowKm: 1000,
  deepPressure: [
    [3000, 1.3e4],
    [10000, 3e5],
    [25000, 2e6],
    [35000, 5e6],
    [SATURN_DEPTH_KM, 1e7],
  ],
  // How bright the fog and overcast are, and their colour: pale butterscotch at the top,
  // browner below, then a dull red-brown.
  share: [
    [-10, 0.8],
    [30, 0.6],
    [115, 0.25],
    [230, 0.05],
    [350, 0.008],
    [800, 2e-4],
    [2000, 1e-7],
  ],
  tint: [
    [-10, [1, 0.95, 0.82]],
    [115, [1, 0.85, 0.62]],
    [350, [1, 0.7, 0.45]],
    [800, [1, 0.6, 0.35]],
  ],
  // (Cooler than Jupiter's at the same depth, so it starts to glow deeper down.)
  opaque: [800, 3000],
  airTop: [120, 300],
});

/** Saturn's clouds as a deck, as clouds.js's VENUS_CLOUDS. `top` and `base`: km above the core. */
export const SATURN_CLOUDS = air.clouds;
export const saturnTemperatureAt = air.temperatureAt;
export const saturnPressureAt = air.pressureAt;
export const saturnLight = air.light;
export const saturnGlowAt = air.glowAt;

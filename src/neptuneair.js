// Neptune's air, from above its clouds all the way down to its core, and what it does to
// the light at each depth: Uranus's (see uranusair.js), but with a stronger pull, and a
// heat of its own.
//
// At the top of the clouds it's −201 °C, and a little higher, −218 °C. Neptune is half
// as far again from the Sun as Uranus, but no colder: it gives out more than twice as
// much heat as it gets from the Sun, which stirs its air into the fastest winds of any
// planet. Methane, a part or two in a hundred of the air, freezes into a thin deck of cloud
// just above where the pressure's the same as the Earth's at sea level (the top of the
// "globe"), and now and then into bright white streaks higher still, that cast shadows on
// the deck below. Under it, a thicker deck of hydrogen sulphide ice, the main one, found
// from the way it takes in sunlight; deeper still, models have clouds of ammonium
// hydrosulphide, and of water, but no one has seen them. The methane takes in red light,
// so the sunlight that gets back out is blue.
//
// A few thousand km down, the hydrogen gives way to a hot, dense fluid of water, ammonia
// and methane (the "ices"), which makes up most of Neptune, round a core of rock. No probe
// has been below the clouds: the numbers below them are from models.
//
// A simple model (see giantair.js): the clear air above the clouds is drawn as the
// Earth's (see ATMOSPHERES.neptune in scene/atmosphere.js), and these numbers dim, light
// and colour everything below it. Its depths are measured down from the top of the
// clouds; worlds.js measures heights up from the core.

import { NEPTUNE_CORE_KM, NEPTUNE_RADIUS_KM } from "./constants.js";
import { giantAir } from "./giantair.js";

/** From the core to the top of the clouds (km): the depth of the whole air, and all the way down. */
export const NEPTUNE_DEPTH_KM = NEPTUNE_RADIUS_KM - NEPTUNE_CORE_KM;

const air = giantAir({
  depthKm: NEPTUNE_DEPTH_KM,
  // (A thin deck of methane ice on top, then the thick hydrogen sulphide deck, then the
  // two from models: nearer together than Uranus's, in Neptune's stronger pull.)
  decks: [
    { from: -10, to: 12, depth: 1.5, name: "methane" },
    { from: 30, to: 75, depth: 8, name: "hydrogen sulphide" },
    { from: 120, to: 170, depth: 6, name: "ammonium hydrosulphide" },
    { from: 250, to: 350, depth: 15, name: "water" },
  ],
  // Its hydrogen and helium scatter as Uranus's do, for each molecule, but Neptune's pull is
  // stronger, so a bar of it is a little less air. (See ATMOSPHERES.neptune.)
  rayleighPerBar: 0.25,
  // At the top of the clouds about −201 °C, then hotter by about a degree for each km
  // down, as in air stirred from below; deeper, as models of its insides have it: some
  // 2,500 °C where the hydrogen gives way to the ices, and over 5,000 °C at the core.
  temperature: [
    [0, 72],
    [50, 120],
    [100, 165],
    [200, 250],
    [400, 390],
    [1000, 800],
    [2000, 1450],
    [5000, 2800],
    [10000, 4300],
    [15000, 5300],
    [NEPTUNE_DEPTH_KM, 5700],
  ],
  // Above the clouds, the pressure halves every 14 km or so.
  scaleKm: 20,
  // Deeper down: about two hundred thousand bars where the hydrogen gives way to the ices,
  // and some eight million at the core.
  shallowKm: 1000,
  deepPressure: [
    [2000, 2e4],
    [5000, 2e5],
    [10000, 2e6],
    [15000, 5e6],
    [NEPTUNE_DEPTH_KM, 8e6],
  ],
  // How bright the fog and overcast are, and their colour: pale blue at the top, deeper
  // blue below, as the methane takes in more and more of the red.
  share: [
    [-10, 0.8],
    [12, 0.6],
    [75, 0.25],
    [170, 0.06],
    [350, 0.008],
    [700, 2e-4],
    [2000, 1e-7],
  ],
  tint: [
    [-10, [0.7, 0.85, 1]],
    [75, [0.5, 0.72, 1]],
    [350, [0.38, 0.62, 1]],
    [700, [0.32, 0.55, 1]],
  ],
  // (Glowing a little higher up than in Uranus, which is colder inside.)
  opaque: [900, 2800],
  airTop: [100, 250],
});

/** Neptune's clouds as a deck, as clouds.js's VENUS_CLOUDS. `top` and `base`: km above the core. */
export const NEPTUNE_CLOUDS = air.clouds;
export const neptuneTemperatureAt = air.temperatureAt;
export const neptunePressureAt = air.pressureAt;
export const neptuneLight = air.light;
export const neptuneGlowAt = air.glowAt;

// Uranus's air, from above its clouds all the way down to its core, and what it does to
// the light at each depth: Saturn's (see saturnair.js), but far colder, and with methane
// in it.
//
// At the top of the clouds it's −197 °C, and higher up colder still: the coldest air of
// any planet. So cold that methane, two or three parts in a hundred of the air, freezes
// into the top deck of cloud, just above where the pressure's the same as the Earth's at
// sea level (the top of the "globe"). Below it, a thicker deck of hydrogen sulphide ice,
// found in 2018 from the way it takes in sunlight: it would smell of rotten eggs. Deeper
// still, models have clouds of ammonium hydrosulphide, and of water, hundreds of km down,
// but no one has seen them. The methane in the air takes in red light, more the further
// the light goes through it, so the sunlight that gets back out is blue-green.
//
// A few thousand km down, the hydrogen gives way to a hot, dense fluid of water, ammonia
// and methane (the "ices" an ice giant is named for, though they're nothing like ice
// here), which makes up most of Uranus, round a core of rock. No probe has been below the
// clouds: the numbers below them are from models.
//
// A simple model (see giantair.js): the clear air above the clouds is drawn as the
// Earth's (see ATMOSPHERES.uranus in scene/atmosphere.js), and these numbers dim, light
// and colour everything below it. Its depths are measured down from the top of the
// clouds; worlds.js measures heights up from the core.

import { URANUS_CORE_KM, URANUS_RADIUS_KM } from "./constants.js";
import { giantAir } from "./giantair.js";

/** From the core to the top of the clouds (km): the depth of the whole air, and all the way down. */
export const URANUS_DEPTH_KM = URANUS_RADIUS_KM - URANUS_CORE_KM;

const air = giantAir({
  depthKm: URANUS_DEPTH_KM,
  // (A thin deck of methane ice on top, then the thick hydrogen sulphide deck, then the
  // two from models.)
  decks: [
    { from: -10, to: 15, depth: 2, name: "methane" },
    { from: 40, to: 90, depth: 8, name: "hydrogen sulphide" },
    { from: 150, to: 205, depth: 6, name: "ammonium hydrosulphide" },
    { from: 300, to: 420, depth: 15, name: "water" },
  ],
  // Its hydrogen and helium scatter as Saturn's do, for each molecule, but Uranus's pull
  // is weaker still, so a bar of it is more air, and the methane in it scatters more.
  // (See ATMOSPHERES.uranus.)
  rayleighPerBar: 0.32,
  // At the top of the clouds about −197 °C, then hotter by about two thirds of a degree
  // for each km down, as in air stirred from below; deeper, as models of its insides
  // have it: some 2,000 °C where the hydrogen gives way to the ices, and over 5,000 °C at
  // the core.
  temperature: [
    [0, 76],
    [50, 110],
    [100, 145],
    [200, 215],
    [400, 340],
    [1000, 700],
    [2000, 1300],
    [5000, 2500],
    [10000, 4000],
    [15000, 5000],
    [URANUS_DEPTH_KM, 5500],
  ],
  // Above the clouds, the pressure halves every 18 km or so.
  scaleKm: 26,
  // Deeper down: about a hundred thousand bars where the hydrogen gives way to the ices,
  // and some eight million at the core.
  shallowKm: 1000,
  deepPressure: [
    [2000, 1.5e4],
    [5000, 1.5e5],
    [10000, 1.5e6],
    [15000, 4e6],
    [URANUS_DEPTH_KM, 8e6],
  ],
  // How bright the fog and overcast are, and their colour: pale blue-green at the top,
  // bluer below, as the methane takes in more and more of the red.
  share: [
    [-10, 0.8],
    [15, 0.6],
    [90, 0.25],
    [205, 0.06],
    [420, 0.008],
    [800, 2e-4],
    [2000, 1e-7],
  ],
  tint: [
    [-10, [0.75, 0.95, 1]],
    [90, [0.55, 0.85, 1]],
    [420, [0.4, 0.75, 1]],
    [800, [0.35, 0.7, 1]],
  ],
  // (Colder than Saturn's at the same depth, so it starts to glow deeper down.)
  opaque: [1000, 3000],
  airTop: [100, 250],
});

/** Uranus's clouds as a deck, as clouds.js's VENUS_CLOUDS. `top` and `base`: km above the core. */
export const URANUS_CLOUDS = air.clouds;
export const uranusTemperatureAt = air.temperatureAt;
export const uranusPressureAt = air.pressureAt;
export const uranusLight = air.light;
export const uranusGlowAt = air.glowAt;

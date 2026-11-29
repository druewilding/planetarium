// Shared by the tests of the sky, places and sites on Mercury.
import { Matrix4 } from "three";

import { computeSky } from "../../src/astro.js";
import { positionOn, surfaceFrame, WORLDS } from "../../src/worlds.js";

const home = { lat: 55.68, lon: 12.57 };
// Mercury between the Earth and the Sun: the Earth's opposite the Sun in Mercury's sky.
export const MS = Date.parse("2027-02-18T16:33:00Z");
// Mercury nearest the Sun.
export const PERIHELION = Date.parse("2027-02-06T07:43:06Z");

/** The sky standing at a place on Mercury (or, with `centre`, from its centre, in J2000). */
export function skyOn(lat, lon, ms, { centre = false } = {}) {
  return computeSky(ms, home, {
    posAU: centre ? WORLDS.mercury.centre(ms) : positionOn("mercury", lat, lon, ms, 0.002),
    eqjToWorld: centre ? new Matrix4() : surfaceFrame("mercury", lat, lon, ms),
    air: 0,
    world: "mercury",
  });
}

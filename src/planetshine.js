// The light a planet throws on its moons, as the Earth's on the Moon (earthshine, in
// lunar.js): Mars's on Phobos and Deimos, Jupiter's on its big four, Saturn's on its seven, Uranus's on its five, Neptune's on Triton, Pluto's on Charon.

import { A, AU_KM, D2R, SUN_ILLUMINANCE } from "./astro.js";
import { globeRadiusKm, WORLDS } from "./worlds.js";

/**
 * A planet (its world: "mars") as seen from `pos` (J2000, AU, from the Earth's centre)
 * at `ms`: { phaseAngle (degrees: 0 is full), km (to its centre), sunAU (its distance
 * from the Sun), dir (a unit vector to it, J2000) }.
 */
export function planetFrom(world, pos, ms) {
  const t = A.MakeTime(new Date(ms));
  const p = WORLDS[world].centre(ms);
  const toPlanet = { x: p.x - pos.x, y: p.y - pos.y, z: p.z - pos.z };
  const e = A.HelioVector(A.Body.Earth, t);
  const sun = { x: -(e.x + p.x), y: -(e.y + p.y), z: -(e.z + p.z) }; // (from the planet)
  const r = Math.hypot(toPlanet.x, toPlanet.y, toPlanet.z);
  const s = Math.hypot(sun.x, sun.y, sun.z);
  const cos = -(toPlanet.x * sun.x + toPlanet.y * sun.y + toPlanet.z * sun.z) / (r * s);
  return {
    phaseAngle: Math.acos(Math.max(-1, Math.min(1, cos))) / D2R,
    km: r * AU_KM,
    sunAU: s,
    dir: { x: toPlanet.x / r, y: toPlanet.y / r, z: toPlanet.z / r },
  };
}

/**
 * Light from a planet on its moons (lux, on a surface facing it), as earthshine on
 * the Moon: a lit sphere at its phase (`p`, from planetFrom), sending back its
 * `albedo` of the sunlight. From the middle of Phobos's near side, a full Mars gives
 * over a thousand lux, as much as a dull, overcast day at home; from Io's, a full
 * Jupiter, in sunlight 27 times fainter, about 70, like a room lit by one lamp.
 */
export function planetshineLux(world, p) {
  const a = p.phaseAngle * D2R;
  const phase = (Math.sin(a) + (Math.PI - a) * Math.cos(a)) / Math.PI;
  const sunlight = SUN_ILLUMINANCE / (p.sunAU * p.sunAU);
  return sunlight * WORLDS[world].albedo * (globeRadiusKm(world) / p.km) ** 2 * phase;
}

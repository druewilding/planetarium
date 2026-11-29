import * as THREE from "three";
import { describe, expect, test } from "vitest";

import {
  A,
  AU_KM,
  compassPoint,
  computeSky,
  earthMagnitude,
  horizonFrame,
  moonMagnitude,
  OUT_AU,
  planetMagnitude,
  PLANETS,
  R2D,
  refractionDeg,
  sunVisibleFraction,
} from "../src/astro.js";
import { surfaceDirection, WORLDS } from "../src/worlds.js";
import { MS, PERIHELION, skyOn } from "./fixtures/mercury.js";

const oslo = { lat: 59.91, lon: 10.75, tz: "Europe/Oslo" };

describe("computeSky", () => {
  test("puts the midsummer Sun 53.5° up, due south, at noon in Oslo", () => {
    const { sun } = computeSky(Date.parse("2026-06-21T11:19Z"), oslo);
    // 90° − 59.91° latitude + 23.44° tilt, plus a little refraction
    expect(sun.alt).toBeCloseTo(53.54, 1);
    expect(sun.az).toBeCloseTo(180, 0);
  });

  test("keeps the midwinter Sun under 7° up in Oslo", () => {
    const { sun } = computeSky(Date.parse("2026-12-21T11:15Z"), oslo);
    expect(sun.alt).toBeGreaterThan(6.5);
    expect(sun.alt).toBeLessThan(7);
  });

  test("puts the Sun below the horizon at midnight in Oslo in winter", () => {
    expect(computeSky(Date.parse("2026-12-21T23:00Z"), oslo).sun.alt).toBeLessThan(-40);
  });

  test("covers the Sun completely in Luxor during the eclipse of 2 August 2027", () => {
    const luxor = { lat: 25.69, lon: 32.64 };
    expect(computeSky(Date.parse("2027-08-02T10:02Z"), luxor).sun.visibleFraction).toBe(0);
    expect(computeSky(Date.parse("2027-08-02T13:00Z"), luxor).sun.visibleFraction).toBe(1);
  });

  test("has a full Moon on 3 January 2026", () => {
    const { moon } = computeSky(Date.parse("2026-01-03T10:03Z"), oslo);
    expect(moon.phaseAngle).toBeCloseTo(180, 0);
    expect(moon.phaseFraction).toBeGreaterThan(0.99);
  });

  test("gives the Sun and Moon about half a degree across", () => {
    const { sun, moon } = computeSky(Date.parse("2026-01-03T10:03Z"), oslo);
    for (const body of [sun, moon]) {
      const degrees = (2 * body.angularRadius * 180) / Math.PI;
      expect(degrees).toBeGreaterThan(0.48);
      expect(degrees).toBeLessThan(0.57);
    }
  });

  test("includes the seven other planets, and Pluto", () => {
    const { planets } = computeSky(Date.now(), oslo);
    expect(planets.map((p) => p.name)).toEqual([
      "Mercury",
      "Venus",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
      "Pluto",
    ]);
  });
});

describe("refractionDeg", () => {
  test("lifts the horizon by about half a degree", () => {
    expect(refractionDeg(0)).toBeCloseTo(0.48, 2);
  });

  test("barely lifts anything high in the sky", () => {
    expect(refractionDeg(45)).toBeLessThan(0.02);
    expect(refractionDeg(90)).toBeLessThan(0.001);
  });

  test("fades out below the horizon", () => {
    expect(refractionDeg(-45)).toBeLessThan(refractionDeg(-1));
    expect(refractionDeg(-90)).toBe(0);
  });
});

describe("sunVisibleFraction", () => {
  test("is all of the Sun when the Moon is clear of it", () => {
    expect(sunVisibleFraction(1, 1, 2.5)).toBe(1);
  });

  test("is none of the Sun in a total eclipse", () => {
    expect(sunVisibleFraction(1, 1.05, 0)).toBe(0);
  });

  test("leaves a ring in an annular eclipse", () => {
    expect(sunVisibleFraction(1, 0.9, 0)).toBeCloseTo(0.19, 5);
  });

  test("is half the Sun when the Moon's edge passes through its centre, for a huge Moon", () => {
    // A Moon so large its edge is nearly straight across the Sun
    expect(sunVisibleFraction(1, 1000, 1000)).toBeCloseTo(0.5, 2);
  });
});

describe("compassPoint", () => {
  test.each([
    [0, "N"],
    [359, "N"],
    [90, "E"],
    [225, "SW"],
    [-90, "W"],
    [720 + 22.5, "NNE"],
  ])("%f° is %s", (az, point) => {
    expect(compassPoint(az)).toBe(point);
  });
});

describe("floating over a place", () => {
  test("over anywhere on Earth, its own frame puts the Earth's centre straight below you", () => {
    const ms = Date.parse("2026-11-25T12:00:00Z");
    for (const [lat, lon] of [
      [59.91, 10.75],
      [-26.2, 28.05],
      [78.22, 15.65],
      [0, -78.5],
      [-77.8, 166.7],
    ]) {
      const d = surfaceDirection("earth", lat, lon, ms);
      const up = new THREE.Vector3(d.x, d.y, d.z).applyMatrix4(horizonFrame(ms, { lat, lon }));
      // (Within the small difference between geodetic and geocentric latitude.)
      expect(up.angleTo(new THREE.Vector3(0, 1, 0)) * (180 / Math.PI)).toBeLessThan(0.25);
    }
  });
});

describe("computeSky from above the Earth", () => {
  const ms = Date.parse("2026-11-24T22:00Z");
  const above = (km, air = 0) => {
    const d = surfaceDirection("earth", oslo.lat, oslo.lon, ms);
    const r = (6371 + km) / 149597870.7;
    return { posAU: { x: d.x * r, y: d.y * r, z: d.z * r }, eqjToWorld: horizonFrame(ms, oslo), air };
  };

  test("agrees with the ground just above it", () => {
    const ground = computeSky(ms, oslo);
    const up = computeSky(ms, oslo, above(0.01, 1));
    expect(up.sun.dir.angleTo(ground.sun.dir)).toBeLessThan(1e-4);
    expect(up.moon.dir.angleTo(ground.moon.dir)).toBeLessThan(1e-3);
    expect(up.planets[2].dir.angleTo(ground.planets[2].dir)).toBeLessThan(1e-4);
  });

  test("shifts the nearby Moon against the stars as you rise, and the Sun hardly at all", () => {
    const low = computeSky(ms, oslo, above(1));
    const high = computeSky(ms, oslo, above(100000));
    expect((low.moon.dir.angleTo(high.moon.dir) * 180) / Math.PI).toBeGreaterThan(5);
    expect((low.sun.dir.angleTo(high.sun.dir) * 180) / Math.PI).toBeLessThan(0.05);
  });
});

describe("Pluto", () => {
  test("is a dwarf planet far out, faint and tiny", () => {
    const pluto = computeSky(Date.parse("2026-11-26T20:00Z"), oslo).planets.find((p) => p.id === "Pluto");
    expect(pluto.dist).toBeGreaterThan(35);
    expect(pluto.dist).toBeLessThan(37);
    expect(pluto.mag).toBeGreaterThan(14.2);
    expect(pluto.mag).toBeLessThan(14.9);
    // About a tenth of a second of arc across.
    expect(pluto.angularRadius * 2 * (180 / Math.PI) * 3600).toBeCloseTo(0.1, 1);
  });
});

describe("brightness seen from somewhere other than the ground", () => {
  const ms = Date.parse("2026-05-31T08:56:01Z");
  // Out by the Webb telescope: about 1.74 million km from the Earth, away from the Sun.
  const sunDir = A.GeoVector(A.Body.Sun, A.MakeTime(new Date(ms)), true);
  const r = Math.hypot(sunDir.x, sunDir.y, sunDir.z);
  const webb = {
    x: (-sunDir.x / r) * (1.74e6 / AU_KM),
    y: (-sunDir.y / r) * (1.74e6 / AU_KM),
    z: (-sunDir.z / r) * (1.74e6 / AU_KM),
  };
  const above = (posAU) => ({ posAU, eqjToWorld: new THREE.Matrix4(), air: 0, world: "earth" });

  test("the Moon's formula is astronomy-engine's own, seen from the Earth's centre", () => {
    const time = A.MakeTime(new Date(ms));
    const ill = A.Illumination(A.Body.Moon, time);
    expect(moonMagnitude(ill.phase_angle, ill.helio_dist, ill.geo_dist)).toBeCloseTo(ill.mag, 6);
  });

  test("at full Moon, from out by Webb you see its dark side: you're beyond it, looking back towards the Sun", () => {
    const ground = computeSky(ms, oslo);
    const far = computeSky(ms, oslo, above(webb));
    expect(ground.moon.phaseFraction).toBeGreaterThan(0.99); // (full, from the Earth)
    expect(far.moon.dist / ground.moon.dist).toBeGreaterThan(3);
    expect(far.moon.phaseFraction).toBeLessThan(0.1); // a thin crescent
    expect(far.moon.mag - ground.moon.mag).toBeGreaterThan(8);
  });

  test("standing on the Moon, its brightness stays as from the Earth (it's the ground)", () => {
    const ground = computeSky(ms, oslo);
    const onIt = computeSky(ms, oslo, {
      posAU: A.GeoMoon(A.MakeTime(new Date(ms))),
      eqjToWorld: new THREE.Matrix4(),
      air: 0,
      world: "moon",
    });
    expect(onIt.moon.mag).toBeCloseTo(ground.moon.mag, 6);
  });

  test("keeps the phase as seen from the Earth, for the earthshine, wherever you are", () => {
    const ground = computeSky(ms, oslo);
    const far = computeSky(ms, oslo, above(webb));
    expect(far.moon.phaseFromEarth).toBeCloseTo(ground.moon.phaseFraction, 6);
    expect(far.moon.phaseFraction).not.toBeCloseTo(far.moon.phaseFromEarth, 1);
  });

  test("on the Moon, or anywhere up over it, the Sun is placed as from the Earth, with its aberration", () => {
    const time = A.MakeTime(new Date(ms));
    const moon = A.GeoMoon(time);
    const m = Math.hypot(moon.x, moon.y, moon.z);
    // (On its far side, 50,000 km up: as far from the Earth as you can be, there.)
    const k = 1 + (1737.4 + 50000) / AU_KM / m;
    const posAU = { x: moon.x * k, y: moon.y * k, z: moon.z * k };
    expect(Math.hypot(posAU.x, posAU.y, posAU.z)).toBeLessThan(OUT_AU);
    const sky = computeSky(ms, oslo, { posAU, eqjToWorld: new THREE.Matrix4(), air: 0, world: "moon" });
    const g = A.GeoVector(A.Body.Sun, time, true);
    const want = new THREE.Vector3(g.x - posAU.x, g.y - posAU.y, g.z - posAU.z).normalize();
    expect(sky.sun.trueDir.angleTo(want) * R2D * 3600).toBeLessThan(0.5); // arcseconds
  });

  test("far out, a planet is where its light reaching you puts it: close to Mercury, where Mercury is", () => {
    const c = WORLDS.mercury.centre(ms);
    const r = Math.hypot(c.x, c.y, c.z);
    const k = 1 - 50000 / AU_KM / r; // (50,000 km short of it, coming from the Earth)
    const sky = computeSky(ms, oslo, above({ x: c.x * k, y: c.y * k, z: c.z * k }));
    const m = sky.planets.find((p) => p.id === "Mercury");
    const toIt = new THREE.Vector3(c.x * (1 - k), c.y * (1 - k), c.z * (1 - k)).normalize();
    expect(m.trueDir.angleTo(toIt) * R2D).toBeLessThan(0.1);
    expect(m.dist * AU_KM).toBeCloseTo(50000, -2);
  });

  test("a planet's phase is as it's lit seen from you: full from its sunny side, new from behind it", () => {
    const time = A.MakeTime(new Date(ms));
    const g = A.GeoVector(A.Body.Mercury, time, true);
    const h = A.HelioVector(A.Body.Mercury, time);
    const r = Math.hypot(h.x, h.y, h.z);
    const near = (k) => above({ x: g.x + (h.x / r) * k, y: g.y + (h.y / r) * k, z: g.z + (h.z / r) * k });
    const phase = (k) => computeSky(ms, oslo, near(k)).planets.find((p) => p.id === "Mercury").phaseFraction;
    expect(phase(-0.01)).toBeGreaterThan(0.99); // (between it and the Sun)
    expect(phase(0.01)).toBeLessThan(0.01); // (beyond it)
    const fromEarth = A.Illumination(A.Body.Mercury, time).phase_fraction;
    expect(computeSky(ms, oslo, above({ x: 0, y: 0, z: 0 })).planets[0].phaseFraction).toBeCloseTo(fromEarth, 2);
  });

  test("a planet's brightness follows its distance from you", () => {
    const centre = computeSky(ms, oslo, above({ x: 0, y: 0, z: 0 }));
    const far = computeSky(ms, oslo, above(webb));
    for (const id of ["Venus", "Mars", "Jupiter"]) {
      const [a, b] = [centre, far].map((s) => s.planets.find((p) => p.id === id));
      expect(b.mag - a.mag).toBeCloseTo(5 * Math.log10(b.dist / a.dist), 3);
    }
    // (From the Earth's centre it's exactly as astronomy-engine has it.)
    const venus = centre.planets.find((p) => p.id === "Venus");
    expect(venus.mag).toBeCloseTo(A.Illumination(A.Body.Venus, A.MakeTime(new Date(ms))).mag, 2);
  });
});

describe("the sky from Mercury", () => {
  // JPL Horizons, seen from Mercury's centre (500@199), 2027-02-18 16:33 UT: astrometric
  // RA and Dec, magnitude and angular diameter.
  const HORIZONS = {
    earth: { ra: 150.210054472, dec: 8.196117544, mag: -4.973, diam: 27.32081 },
    moon: { ra: 150.110165611, dec: 8.253180597, mag: -0.644, diam: 7.418599 },
    venus: { ra: 246.44510426, dec: -23.039416723, mag: -5.681, diam: 24.14407 },
    sun: { ra: 334.05285385, dec: -18.103970274, diam: 5506.708 },
  };
  const sky = skyOn(0, 0, MS, { centre: true });
  const bodies = { earth: sky.earth, moon: sky.moon, venus: sky.planets.find((p) => p.id === "Venus"), sun: sky.sun };

  test("puts the Earth, the Moon, Venus and the Sun where Horizons does", () => {
    for (const [key, h] of Object.entries(HORIZONS)) {
      const b = bodies[key];
      const dRa = (b.ra * 15 - h.ra) * Math.cos(h.dec / R2D);
      // (Within 15″: astronomy-engine has Mercury itself a few thousand km out, so all of
      // them shift together by a few arcseconds, far too little to see.)
      expect(Math.hypot(dRa, b.dec - h.dec) * 3600, key).toBeLessThan(15);
      expect(b.angularRadius * 2 * R2D * 3600, key).toBeCloseTo(h.diam, 0);
    }
  });

  test("makes them as bright as Horizons does, as they're lit seen from there", () => {
    for (const key of ["earth", "moon", "venus"]) expect(bodies[key].mag, key).toBeCloseTo(HORIZONS[key].mag, 1);
    // (Venus is far brighter than its distance alone would make it: from Mercury it's nearly full.)
    expect(bodies.venus.phaseFraction).toBeGreaterThan(0.8);
  });

  test("has Mercury under your feet, not in the sky", () => {
    const mercury = sky.planets.find((p) => p.id === "Mercury");
    expect(mercury.underfoot).toBe(true);
    expect(mercury.mag).toBeGreaterThan(50);
    expect(sky.planets.filter((p) => p.underfoot)).toHaveLength(1);
  });

  test("draws the Earth and the Moon as lights, as the planets are", () => {
    expect(sky.far.map((b) => b.id)).toEqual(["Earth", "Moon"]);
    expect(sky.far[0]).toBe(sky.earth);
    // The Moon never strays more than a quarter of a degree or so from the Earth.
    expect(sky.earth.trueDir.angleTo(sky.moon.trueDir) * R2D).toBeLessThan(0.3);
  });

  test("shows the Sun three times as wide as from the Earth at perihelion, and 10 times as bright", () => {
    const peri = skyOn(0, 0, PERIHELION);
    expect(peri.sun.angularRadius * 2 * R2D).toBeCloseTo(1.73, 2);
    expect(peri.sun.illuminance / 127000).toBeGreaterThan(10);
    expect(peri.sun.visibleFraction).toBe(1);
  });

  test("stops the Sun and sends it back for a while at perihelion: its middle sets, rises and sets again at 90° E", () => {
    const events = [];
    let prev = null;
    for (let h = -20 * 24; h <= 20 * 24; h += 2) {
      const alt = skyOn(0, 90, PERIHELION + h * 3600000).sun.alt;
      if (prev !== null && Math.sign(alt) !== Math.sign(prev)) events.push(alt > 0 ? "rise" : "set");
      prev = alt;
    }
    expect(events).toEqual(["set", "rise", "set"]);
  });
});

describe("planetMagnitude and earthMagnitude", () => {
  test("are astronomy-engine's own, seen from the Earth", () => {
    const t = A.MakeTime(new Date(MS));
    for (const p of PLANETS) {
      const ill = A.Illumination(A.Body[p.id], t);
      expect(planetMagnitude(p.id, ill.phase_angle, ill.helio_dist, ill.geo_dist, ill.gc, t), p.id).toBeCloseTo(
        ill.mag,
        6
      );
    }
  });

  test("make the full Earth −3.99 at 1 AU from the Sun and from you, and fainter as it thins", () => {
    expect(earthMagnitude(0, 1, 1)).toBeCloseTo(-3.99, 6);
    expect(earthMagnitude(90, 1, 1)).toBeGreaterThan(-3);
  });
});

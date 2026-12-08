import { Vector3 } from "three";
import { describe, expect, test } from "vitest";

import { A, AU_KM, OUT_AU } from "../src/astro.js";
import { createOrbits, earthSeenDelayMs, orbitFade } from "../src/scene/orbits.js";
import { surfaceDirection } from "../src/worlds.js";

// The shaders aren't compiled here: only the lines' geometry is checked.
const shared = {
  uRefract: { value: 0 },
  uStereo: { value: 0 },
  uProjScale: { value: 1 },
  uAspect: { value: 1 },
  uPixelRatio: { value: 1 },
};
const glsl = { REFRACTION: "", PROJECTION: "" };
const MS = Date.parse("2026-11-24T10:30:00Z");

/** You, `km` straight up above Oslo (J2000, AU, from the Earth's centre). */
function above(km) {
  const d = surfaceDirection("earth", 59.91, 10.75, MS);
  const r = (6371 + km) / AU_KM;
  return { x: d.x * r, y: d.y * r, z: d.z * r };
}

/** The lengths of a line's vertices: 870 in front of the Earth, 960 behind it. */
function depths(obj) {
  const pos = obj.geometry.attributes.position.array;
  const out = [];
  for (let i = 0; i < obj.geometry.drawRange.count; i++) {
    out.push(Math.round(Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])));
  }
  return out;
}

describe("orbits", () => {
  const orbits = createOrbits(shared, glsl);
  orbits.update(MS, above(20000), { moonOrbits: true, planetOrbits: true });

  test("every orbit is drawn", () => {
    for (const obj of [orbits.layers.moonOrbits, ...orbits.layers.planetOrbits.children]) {
      expect(obj.geometry.drawRange.count).toBeGreaterThan(300);
    }
  });

  test("the Earth's orbit runs through the Earth, so the Earth hides part of it", () => {
    const d = depths(orbits.layers.planetOrbits.children[0]);
    expect(d.filter((r) => r === 960).length).toBeGreaterThan(0);
    expect(d.filter((r) => r === 870).length).toBeGreaterThan(d.length / 2);
  });

  test("from above Oslo the whole of the Moon's orbit is in view, clear of the Earth", () => {
    expect(new Set(depths(orbits.layers.moonOrbits))).toEqual(new Set([870]));
  });

  test("from the far side of the Earth from the Moon, the Earth hides part of its orbit", () => {
    const m = A.GeoMoon(A.MakeTime(new Date(MS)));
    const k = -(6371 + 20000) / AU_KM / Math.hypot(m.x, m.y, m.z);
    orbits.update(MS, { x: m.x * k, y: m.y * k, z: m.z * k }, { moonOrbits: true });
    const d = depths(orbits.layers.moonOrbits);
    expect(d.filter((r) => r === 960).length).toBeGreaterThan(0);
    expect(d.filter((r) => r === 870).length).toBeGreaterThan(d.length / 2);
  });

  test("lines fade with distance: the far side of Mars's orbit is far fainter than the near side", () => {
    orbits.update(MS, above(20000), { planetOrbits: true });
    const fade = orbits.layers.planetOrbits.children[3].geometry.attributes.aFade;
    const n = orbits.layers.planetOrbits.children[3].geometry.drawRange.count;
    const values = Array.from(fade.array.subarray(0, n));
    // (The whole orbit is fainter than the Moon's, too, being further away: see orbitFade.)
    expect(Math.max(...values) / Math.min(...values)).toBeGreaterThan(4);
  });

  test("each orbit is named, along the line", () => {
    orbits.update(MS, above(20000), { moonOrbits: true, planetOrbits: true });
    const names = orbits.names().map((n) => n.text);
    expect(names).toContain("Mars’s orbit");
    expect(names).toContain("Moon’s orbit");
  });

  test("the months along the Earth's orbit run round to the far side of the Sun", () => {
    const { o } = orbits.update(MS, above(20000), { planetOrbits: true });
    const marks = orbits.monthMarks(o, above(20000));
    expect(marks.map((m) => m.text)).toEqual([
      "1 Dec",
      "1 Jan",
      "1 Feb",
      "1 Mar",
      "1 Apr",
      "1 May",
      "1 Jun",
      "1 Jul",
      "1 Aug",
      "1 Sept",
      "1 Oct",
      "1 Nov",
    ]);
    // Half a year on, the Earth is beyond the Sun: almost the opposite way from where it is now.
    const sun = { x: -o.x, y: -o.y, z: -o.z };
    const r = Math.hypot(sun.x, sun.y, sun.z);
    const may = marks[5].dir;
    expect(Math.acos((may.x * sun.x + may.y * sun.y + may.z * sun.z) / r) * (180 / Math.PI)).toBeLessThan(15);
  });
});

describe("fading with distance, on one scale for every orbit", () => {
  const KM = 1 / AU_KM;

  test("draws the Moon's orbit at full strength, from the Earth or from out by the Webb telescope", () => {
    expect(orbitFade(363000 * KM)).toBe(1);
    expect(orbitFade(1.1e6 * KM)).toBe(1);
  });

  test("seen from out there, Mercury's and Venus's orbits behind it are about half as strong", () => {
    const venus = orbitFade(0.7);
    expect(venus).toBeGreaterThan(0.35);
    expect(venus).toBeLessThan(0.55);
  });

  test("fainter the further out, but never gone", () => {
    const [venus, jupiter, neptune, beyond] = [0.28, 4.2, 29, 1e6].map(orbitFade);
    expect(venus).toBeGreaterThan(jupiter);
    expect(jupiter).toBeGreaterThan(neptune);
    expect(beyond).toBe(0.15);
  });
});

describe("the Moon's orbit, seen from far off", () => {
  test("is where the Earth was when its light left it, from another planet", () => {
    // (From Venus at its nearest, about 0.28 AU: some 2⅓ minutes.)
    expect(earthSeenDelayMs(0.28) / 1000).toBeCloseTo((0.28 * AU_KM) / 299792.458, 3);
    expect(earthSeenDelayMs(0.28) / 60000).toBeCloseTo(2.33, 1);
  });

  test("isn't shifted at all close by, as by the Moon, where it would miss the Moon", () => {
    const moonAU = 384400 / AU_KM;
    expect(earthSeenDelayMs(moonAU)).toBe(0);
    expect(earthSeenDelayMs(0)).toBe(0);
    expect(earthSeenDelayMs(OUT_AU)).toBe(0);
    expect(earthSeenDelayMs(OUT_AU * 1.01)).toBeGreaterThan(0);
  });

  test("from just above the Moon, runs right through it", () => {
    const orbits = createOrbits(shared, glsl);
    const m = A.GeoMoon(A.MakeTime(new Date(MS)));
    // (About 1,760 km above its surface, on the side away from the Earth.)
    const k = 1 + 3500 / (Math.hypot(m.x, m.y, m.z) * AU_KM);
    const you = { x: m.x * k, y: m.y * k, z: m.z * k };
    orbits.update(MS, you, { moonOrbits: true });
    const toMoon = new Vector3(m.x - you.x, m.y - you.y, m.z - you.z).normalize();
    const { geometry } = orbits.layers.moonOrbits;
    const pos = geometry.attributes.position.array;
    let closest = Math.PI;
    for (let i = 0; i + 1 < geometry.drawRange.count; i++) {
      const a = new Vector3().fromArray(pos, i * 3);
      const b = new Vector3().fromArray(pos, i * 3 + 3);
      for (let t = 0; t <= 1; t += 0.02) closest = Math.min(closest, a.clone().lerp(b, t).angleTo(toMoon));
    }
    // (Shifted as from another planet, by the light-time to the Earth's centre, it missed by 0.005°.)
    expect((closest * 180) / Math.PI).toBeLessThan(0.002);
  });
});

describe("a planet's orbit, seen from close by it", () => {
  /**
   * How far (degrees) the drawn line strays from where Mars really goes, seen from `you`
   * (`km` from Mars's centre, along `d`), over the three days either side of now.
   */
  function strayFromMars(km, d) {
    const orbits = createOrbits(shared, glsl);
    const at = (ms) => A.HelioVector(A.Body.Mars, new Date(ms));
    const mars = at(MS);
    const earth = A.HelioVector(A.Body.Earth, new Date(MS));
    const k = km / AU_KM;
    const youSun = new Vector3(mars.x + k * d[0], mars.y + k * d[1], mars.z + k * d[2]);
    orbits.update(MS, { x: youSun.x - earth.x, y: youSun.y - earth.y, z: youSun.z - earth.z }, { planetOrbits: true });
    const line = orbits.layers.planetOrbits.children[3]; // (the Earth's, Mercury's, Venus's, then Mars's)
    // Mars's true path, a minute apart, as directions from you.
    const path = [];
    for (let s = -3 * 86400; s <= 3 * 86400; s += 60) {
      const p = at(MS + s * 1000);
      path.push(new Vector3(p.x, p.y, p.z).sub(youSun).normalize());
    }
    const pos = line.geometry.attributes.position.array;
    let worst = 0;
    for (let i = 0; i < line.geometry.drawRange.count; i++) {
      const v = new Vector3().fromArray(pos, i * 3).normalize();
      // Its nearest point along the path, if it's beside this stretch of it.
      let best = Infinity;
      let near = -1;
      for (let j = 0; j < path.length; j++) {
        const a = v.angleTo(path[j]);
        if (a < best) [best, near] = [a, j];
      }
      // (Not beside this stretch: another part of the orbit, further round.)
      if (near <= 0 || near >= path.length - 1 || best > 5 * (Math.PI / 180)) continue;
      // Off the arc between the path's points either side.
      for (const j of [near - 1, near]) {
        const n = path[j]
          .clone()
          .cross(path[j + 1])
          .normalize();
        const off = Math.asin(Math.abs(v.dot(n)));
        best = Math.min(best, off);
      }
      worst = Math.max(worst, best);
    }
    return (worst * 180) / Math.PI;
  }

  test("from Phobos's height, it follows where Mars really goes, without corners", () => {
    // (Each straight piece of the line may bend 0.05° from the curve: see MAX_BEND. Before, the
    // curve through a point every two days was up to 15 km off, and the line strayed up to 0.14°.)
    expect(strayFromMars(9400, [0, 0, 1])).toBeLessThan(0.08);
    expect(strayFromMars(3000, [0.3, -0.5, 0.8])).toBeLessThan(0.08);
  });
});

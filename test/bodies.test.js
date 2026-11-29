import * as THREE from "three";
import { describe, expect, test } from "vitest";

import { computeSky } from "../src/astro.js";
import { createMoon } from "../src/scene/bodies.js";
import * as glsl from "../src/scene/glsl.js";

describe("the Moon's glow", () => {
  // A night with a bright Moon well up, from Oslo.
  const oslo = { lat: 59.91, lon: 10.75, tz: "Europe/Oslo" };
  const sky = computeSky(Date.parse("2026-11-24T22:00:00Z"), oslo);
  const camera = new THREE.PerspectiveCamera();
  const dark = 1.4; // (the eye on a dark night)

  test("(the Moon's up and bright, that night)", () => {
    expect(sky.moon.alt).toBeGreaterThan(20);
    expect(sky.moon.phaseFraction).toBeGreaterThan(0.8);
  });

  test("shows on a dark night, in the air", () => {
    const moon = createMoon({}, glsl, null, 1);
    moon.update(sky.moon, sky, [0.9, 0.9, 0.9], dark, camera);
    expect(moon.glow.visible).toBe(true);
  });

  test("fades with the air as you rise, and there's none out of it, however dark the sky", () => {
    const moon = createMoon({}, glsl, null, 1);
    const glowWith = (air) => {
      moon.update(sky.moon, sky, [1, 1, 1], dark, camera, 1, false, true, air);
      return moon.glow.visible ? moon.glow.material.uniforms.uGlow.value : 0;
    };
    expect(glowWith(0.5)).toBeCloseTo(glowWith(1) / 2, 6);
    expect(glowWith(0)).toBe(0);
  });
});

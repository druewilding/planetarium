import { describe, expect, it } from "vitest";

import { SUN_ILLUMINANCE } from "../src/astro.js";
import {
  CLOUD_CREAM,
  cloudAbove,
  cloudLight,
  CLOUDS,
  cloudTopAt,
  cloudTopsMap,
  GLOW_TINT,
  hotGlow,
  inClouds,
  sunShare,
} from "../src/clouds.js";

const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

describe("Venus's clouds", () => {
  it("are clear above their top, and thicker the further down", () => {
    expect(cloudAbove(100)).toBe(0);
    expect(cloudAbove(CLOUDS.top + 2)).toBe(0);
    let last = 0;
    for (let km = 71; km >= 0; km -= 1) {
      expect(cloudAbove(km)).toBeGreaterThan(last);
      last = cloudAbove(km);
    }
    // (Thin enough at the top to see the Sun through, if dimly; none of it by their middle.)
    expect(Math.exp(-cloudAbove(66))).toBeGreaterThan(0.001);
    expect(Math.exp(-cloudAbove(60))).toBeLessThan(1e-5);
    expect(cloudAbove(0)).toBeCloseTo(35, 0);
  });

  it("fill the sky with fog inside, and an overcast below, dimmer and more orange the lower you go", () => {
    expect(cloudLight(80).fog).toBe(0);
    expect(cloudLight(80).share).toBe(0);
    expect(cloudLight(60).fog).toBeGreaterThan(0.99);
    expect(cloudLight(60).shape).toBe(0); // (as bright every way, in fog)
    expect(cloudLight(20).shape).toBe(1); // (brightest overhead, below them)
    let last = Infinity;
    for (let km = 66; km >= 0; km -= 2) {
      const { share, tint } = cloudLight(km);
      expect(share).toBeLessThan(last);
      last = share;
      expect(luma(tint)).toBeCloseTo(1, 6);
    }
    const ground = cloudLight(0);
    expect(ground.share).toBeCloseTo(0.035, 3);
    expect(ground.tint[2] / ground.tint[0]).toBeLessThan(0.4); // orange
    expect(cloudLight(66).tint[2] / cloudLight(66).tint[0]).toBeGreaterThan(0.85); // nearly white
  });

  it("let through about as much light at noon as Venera measured: like an overcast day at home", () => {
    const above = SUN_ILLUMINANCE / 0.723 ** 2;
    // (The overcast's brightness overhead, and the light on the ground from all of it.)
    const zenith = (cloudLight(0).share * sunShare(90) * above) / Math.PI;
    const lux = (7 / 9) * Math.PI * zenith;
    expect(lux).toBeGreaterThan(3000);
    expect(lux).toBeLessThan(15000);
  });

  it("pass on less light the lower the Sun, and a little through a long dusk", () => {
    expect(sunShare(90)).toBeCloseTo(1, 6);
    expect(sunShare(30)).toBeLessThan(sunShare(60));
    expect(sunShare(-5)).toBeGreaterThan(0);
    expect(sunShare(-5)).toBeLessThan(0.01);
    expect(sunShare(-13)).toBe(0);
  });

  it("leave the ground glowing faintly at night, only low down, where it's hottest", () => {
    expect(hotGlow(0)).toBeGreaterThan(0.005);
    expect(hotGlow(0)).toBeLessThan(0.05);
    expect(hotGlow(5)).toBeLessThan(hotGlow(0) / 3);
    expect(hotGlow(15)).toBeLessThan(hotGlow(0) / 100);
    expect(GLOW_TINT[2]).toBeLessThan(GLOW_TINT[0]); // (deep red)
  });

  it("say whether you're above, in or below them", () => {
    expect(inClouds(75)).toBe("above");
    expect(inClouds(60)).toBe("in");
    expect(inClouds(20)).toBe("below");
  });

  it("are almost featureless from above, a pale cream", () => {
    const { data, width, height, mean } = cloudTopsMap(64, 32);
    expect(data.length).toBe(64 * 32 * 4);
    let lo = 255;
    let hi = 0;
    for (let i = 0; i < width * height; i++) {
      lo = Math.min(lo, data[i * 4 + 1]);
      hi = Math.max(hi, data[i * 4 + 1]);
      expect(data[i * 4 + 2]).toBeLessThan(data[i * 4]); // (a little yellow)
    }
    expect(hi - lo).toBeLessThan(30);
    expect(mean).toBeGreaterThan(0.6);
  });
});

describe("the map of the clouds' top", () => {
  // A DataTexture isn't flipped as it loads, and the globe puts the north at the top of
  // its map (as the JPEG maps load, flipped): so its first row has to be the south.
  it("starts with the south, so the north lands at the top as on the other maps", () => {
    const width = 64;
    const height = 32;
    const { data } = cloudTopsMap(width, height);
    const row = (j) => {
      const lat = ((j + 0.5) / height - 0.5) * Math.PI;
      return Array.from({ length: width }, (_, i) =>
        Math.round(255 * Math.min(1, CLOUD_CREAM[1] * cloudTopAt(lat, ((i + 0.5) / width) * 2 * Math.PI)))
      );
    };
    const green = (j) => Array.from({ length: width }, (_, i) => data[(j * width + i) * 4 + 1]);
    expect(green(0)).toEqual(row(0));
    expect(green(height - 1)).toEqual(row(height - 1));
    expect(green(5)).toEqual(row(5));
  });

  it("isn't the same north and south, so a map the wrong way up would show", () => {
    let differ = 0;
    for (let lon = 0; lon < 6; lon += 0.1)
      differ = Math.max(differ, Math.abs(cloudTopAt(0.5, lon) - cloudTopAt(-0.5, lon)));
    expect(differ).toBeGreaterThan(0.01);
  });
});

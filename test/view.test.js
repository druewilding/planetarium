import { Quaternion, Vector3 } from "three";
import { describe, expect, test } from "vitest";

import {
  DEFAULT_FOV,
  driveGoesOn,
  freeCarry,
  lostSightText,
  MIN_FOV,
  nameInSentence,
  nearMoonZoom,
  orbitFov,
  outOfSightView,
  overviewZoom,
  sunZoom,
  uprightCarry,
} from "../src/ui/view.js";

describe("zooming back out at the overview", () => {
  test("on the ground: back out to the usual 80°, from a planet, a star or a galaxy", () => {
    expect(DEFAULT_FOV).toBe(80);
    for (const fov of [MIN_FOV, 0.1, 3, 8, 50, 79.9]) expect(overviewZoom(fov, false), `${fov}°`).toBe(80);
  });

  test("on the ground, already zoomed out that far or wider (Look up's whole sky): it stays as it is", () => {
    for (const fov of [80, 100, 150]) expect(overviewZoom(fov, false), `${fov}°`).toBeNull();
  });

  test("in orbit: back out as far as Reset zoom goes there", () => {
    for (const fov of [MIN_FOV, 0.1, 3, 49.9]) expect(overviewZoom(fov, true), `${fov}°`).toBe(50);
    // (In orbit, anything from 50° to 100° is already zoomed out.)
    for (const fov of [50, 70, 100, 140]) expect(overviewZoom(fov, true), `${fov}°`).toBeNull();
  });

  test("Reset zoom in orbit keeps 50° to 100°, and brings a wider view back in to 100°", () => {
    expect(orbitFov(0.1)).toBe(50);
    expect(orbitFov(70)).toBe(70);
    expect(orbitFov(140)).toBe(100);
  });
});

// The motor drive: Look at it, with time sped up, keeps turning the view to follow.
describe("the motor drive", () => {
  // (Up y, north −z, east x: as the world frame is.)
  const towards = (alt, az) => {
    const a = (alt * Math.PI) / 180;
    const z = (az * Math.PI) / 180;
    return new Vector3(Math.cos(a) * Math.sin(z), Math.sin(a), -Math.cos(a) * Math.cos(z));
  };

  test("on the ground, turns the view by the change in height and bearing", () => {
    const { alt, az } = uprightCarry(towards(20, 100), towards(22.5, 103));
    expect(alt).toBeCloseTo(2.5, 6);
    expect(az).toBeCloseTo(3, 6);
  });

  test("on the ground, takes the short way round past north", () => {
    expect(uprightCarry(towards(10, 359), towards(10, 1)).az).toBeCloseTo(2, 6);
    expect(uprightCarry(towards(10, 1), towards(10, 359)).az).toBeCloseTo(-2, 6);
  });

  test("in space, turns the view so what was ahead is still ahead", () => {
    const from = new Vector3(0, 0, -1);
    const to = new Vector3(0.3, 0.2, -1).normalize();
    const orient = new Quaternion(); // looking along −z, at `from`
    freeCarry(orient, from, to);
    const ahead = new Vector3(0, 0, -1).applyQuaternion(orient);
    expect(ahead.distanceTo(to)).toBeLessThan(1e-9);
  });

  const going = { same: true, dir: new Vector3(0, 0, -1), turnedAt: 100, since: 200, busy: false, hidden: false };

  test("keeps going while what it follows is selected and in sight", () => {
    expect(driveGoesOn(going)).toBe(true);
    // (Turning the view before it started doesn't count.)
    expect(driveGoesOn({ ...going, turnedAt: 200 })).toBe(true);
  });

  test("stops when you turn the view, choose something else, or lose sight of it", () => {
    expect(driveGoesOn({ ...going, turnedAt: 250 })).toBe(false);
    expect(driveGoesOn({ ...going, same: false })).toBe(false);
    expect(driveGoesOn({ ...going, dir: null })).toBe(false);
    expect(driveGoesOn({ ...going, hidden: true })).toBe(false);
  });

  test("stops when something else is moving the view or you (the sensor, a flight)", () => {
    expect(driveGoesOn({ ...going, busy: true })).toBe(false);
  });
});

describe("when what the motor drive's following goes out of sight", () => {
  test("on the ground, zooms back out to the usual view, facing where it set", () => {
    expect(outOfSightView({ az: 243, aloft: false, fov: 0.1, horizonAlt: 22 })).toEqual({
      az: 243,
      alt: 22,
      fov: DEFAULT_FOV,
    });
  });

  test("up above, zooms out as Reset zoom does, still looking the same way", () => {
    expect(outOfSightView({ az: 243, aloft: true, fov: 0.1, horizonAlt: 22 })).toEqual({ fov: 50 });
    expect(outOfSightView({ az: 243, aloft: true, fov: 70, horizonAlt: 22 })).toEqual({ fov: 70 });
  });
});

describe("the note when what the motor drive's following goes out of sight", () => {
  const moon = { type: "moon", name: "Moon" };

  test("says why it's gone: set, behind the hills, the world below or the clouds", () => {
    expect(lostSightText(moon, "set")).toBe("The Moon has set, so you’re no longer following it.");
    expect(lostSightText(moon, "hills")).toBe("The Moon has gone behind the hills, so you’re no longer following it.");
    expect(lostSightText({ type: "planet", name: "Mars" }, "world", "the Earth")).toBe(
      "Mars has gone behind the Earth, so you’re no longer following it."
    );
    expect(lostSightText({ type: "sun", name: "Sun" }, "clouds", "Venus")).toBe(
      "The Sun has gone behind the clouds, so you’re no longer following it."
    );
  });

  test("names it as you would in a sentence", () => {
    expect(nameInSentence({ type: "earth", name: "Earth" })).toBe("the Earth");
    expect(nameInSentence({ type: "spacecraft", name: "International Space Station" })).toBe(
      "the International Space Station"
    );
    expect(nameInSentence({ type: "spacecraft", name: "Tiangong" })).toBe("Tiangong");
    expect(nameInSentence({ type: "dso", name: "Andromeda Galaxy" })).toBe("the Andromeda Galaxy");
    expect(nameInSentence({ type: "dso", name: "Ptolemy’s Cluster" })).toBe("Ptolemy’s Cluster");
    expect(nameInSentence({ type: "dso", name: "Winnecke 4" })).toBe("Winnecke 4");
    expect(nameInSentence({ type: "dso", name: "Pleiades" })).toBe("the Pleiades");
    expect(nameInSentence({ type: "dso", name: "Omega Centauri" })).toBe("Omega Centauri");
    expect(nameInSentence({ type: "dso", name: "Centaurus A" })).toBe("Centaurus A");
    expect(nameInSentence({ type: "star", name: "Sirius" })).toBe("Sirius");
    expect(nameInSentence({ type: "constellation", name: "Orion" })).toBe("Orion");
  });
});

describe("Look at it, on a moon close by", () => {
  test("shows a moon's disc as the Moon from home, with sky round it: a twenty-fifth of the view", () => {
    // (Ganymede from Callisto, at its nearest: 22′ across.)
    expect(nearMoonZoom(22 / 60, 80, 0.1)).toBeCloseTo(9.17, 2);
    // (Io from Callisto: 5′ to 9′.)
    expect(nearMoonZoom(5 / 60, 80, 0.1)).toBeCloseTo(2.08, 2);
  });

  test("keeps a closer zoom while all of the disc fits, and zooms out when it doesn't", () => {
    expect(nearMoonZoom(22 / 60, 3, 0.1)).toBe(3);
    expect(nearMoonZoom(22 / 60, 0.1, 0.1)).toBeCloseTo(0.88, 2);
  });

  test("never zooms in closer than for a point, for a moon too small to see as a disc", () => {
    expect(nearMoonZoom(0.2 / 3600, 80, 0.1)).toBe(0.1);
    expect(nearMoonZoom(0.2 / 3600, 80, 0.04)).toBe(0.04);
  });
});

describe("Look at it on the Sun", () => {
  test("zooms to 20° from home, and as much further in as the Sun is smaller from further out", () => {
    expect(sunZoom(0.533, 80)).toBeCloseTo(20, 5);
    // (From Jupiter, a fifth as wide; from Neptune and Pluto, about a minute of arc: under a degree.)
    expect(sunZoom(0.102, 80)).toBeCloseTo(3.8, 1);
    expect(sunZoom(1 / 60, 80)).toBeCloseTo(0.63, 2);
    expect(sunZoom(0.92 / 60, 80)).toBeLessThan(0.6);
  });

  test("never wider than 20°, nor than you're zoomed in already, nor past the closest zoom", () => {
    expect(sunZoom(1.4, 80)).toBe(20); // (from Mercury, nearly three times as wide as from home)
    expect(sunZoom(0.533, 5)).toBe(5);
    expect(sunZoom(1 / 60, 0.2)).toBe(0.2);
    expect(sunZoom(0.0001, 80)).toBe(MIN_FOV);
  });
});

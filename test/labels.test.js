import { describe, expect, it } from "vitest";

import { placeLabels } from "../src/ui/labels.js";

// (A 1000 × 1000 px screen, with each label's `dir` its point there in px, for short.)
const W = 1000;
const project = ({ x, y }) => ({ x: (x / W) * 2 - 1, y: 1 - (y / W) * 2 });
const label = (key, x, y, priority, crowd = true) => ({
  key,
  text: key,
  dir: { x, y },
  priority,
  crowd,
  always: crowd && key === "Sun", // (as main.js has them: the Sun's never left out)
  offset: [8, -8],
});
const overlaps = (a, b) => {
  const box = (p) => [p.x, p.y - 7, p.x + p.it.text.length * 7 + 4, p.y + 7];
  const [p, q] = [box(a), box(b)];
  return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
};

describe("placing labels", () => {
  it("puts each name at its own place when there's room", () => {
    const placed = placeLabels([label("Sun", 100, 100, 100), label("Mars", 600, 600, 89)], project, W, W);
    expect(placed.map((p) => [p.it.key, Math.round(p.x), Math.round(p.y)])).toEqual([
      ["Sun", 108, 92],
      ["Mars", 608, 592],
    ]);
  });

  it("moves the planets' names round their points when they crowd, never on top of each other", () => {
    // (From Pluto: the Sun, and the Earth, Venus, Mercury and Mars all within a few pixels.)
    const items = [
      label("Sun", 500, 500, 100),
      label("Earth", 502, 501, 99),
      label("Venus", 499, 503, 94),
      label("Mercury", 503, 498, 90),
      label("Mars", 501, 497, 88),
    ];
    const placed = placeLabels(items, project, W, W);
    expect(placed.length).toBe(5);
    for (const a of placed) for (const b of placed) if (a !== b) expect(overlaps(a, b)).toBe(false);
    // (Each still beside its own point.)
    for (const p of placed) {
      expect(Math.abs(p.y - p.it.dir.y)).toBeLessThan(45);
      expect(Math.abs(p.x - p.it.dir.x)).toBeLessThan(80);
    }
  });

  it("leaves a planet's name out with no room left round it (zoom in to see it), but always the Sun's", () => {
    const items = [label("Sun", 500, 500, 100)];
    for (let k = 0; k < 14; k++) items.push(label(`P${k}`, 500 + (k % 3), 500 - (k % 2), 90 - k));
    const placed = placeLabels(items, project, W, W);
    expect(placed[0].it.key).toBe("Sun");
    expect(placed.length).toBeLessThan(items.length);
    for (const a of placed) for (const b of placed) if (a !== b) expect(overlaps(a, b)).toBe(false);
  });

  it("only moves the Sun's, the Moon's and the planets'; a star's name that would overlap is left out", () => {
    const placed = placeLabels([label("Jupiter", 500, 500, 92), label("Regulus", 502, 500, 10, false)], project, W, W);
    expect(placed.map((p) => p.it.key)).toEqual(["Jupiter"]);
  });

  it("keeps a moved name where it was last time, if there's still room", () => {
    const items = [label("Sun", 500, 500, 100), label("Earth", 502, 501, 99)];
    const first = placeLabels(items, project, W, W);
    const earth = first.find((p) => p.it.key === "Earth");
    expect(earth.at).toBeGreaterThan(0);
    // (Its own place free again, but it was elsewhere: it stays there.)
    const again = placeLabels(
      [label("Sun", 300, 300, 100), label("Earth", 502, 501, 99)],
      project,
      W,
      W,
      new Set(["Sun", "Earth"]),
      new Map([["Earth", earth.at]])
    );
    expect(again.find((p) => p.it.key === "Earth").at).toBe(earth.at);
  });

  it("draws an `always` name (the compass, you, home) at its own place, over whatever's there", () => {
    const compass = { key: "N", text: "N", dir: { x: 500, y: 500 }, priority: 200, always: true, offset: [-5, -14] };
    const you = { key: "you", text: "You", dir: { x: 501, y: 500 }, priority: 300, always: true, offset: [-5, -14] };
    const placed = placeLabels([compass, you], project, W, W);
    expect(placed.map((p) => [p.it.key, Math.round(p.x), Math.round(p.y), p.at])).toEqual([
      ["you", 496, 486, 0],
      ["N", 495, 486, 0],
    ]);
  });

  it("never leaves the Sun's name out, even under ones that outrank it", () => {
    const you = {
      key: "you",
      text: "You are here",
      dir: { x: 500, y: 500 },
      priority: 300,
      always: true,
      crowd: false,
    };
    const items = [you, label("Sun", 500, 500, 100)];
    for (let k = 0; k < 12; k++) items.push({ ...you, key: `x${k}`, dir: { x: 440 + (k % 4) * 40, y: 470 + k * 5 } });
    expect(placeLabels(items, project, W, W).map((p) => p.it.key)).toContain("Sun");
  });
});

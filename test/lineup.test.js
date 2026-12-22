import { describe, expect, test } from "vitest";

import { EARTH_RADIUS_KM, JUPITER_EQUATOR_KM } from "../src/constants.js";
import {
  atThisScale,
  distance,
  DISTANCE_LOG_KM,
  DISTANCE_TICKS,
  DISTANCE_TRUE_KM,
  distanceX,
  duration,
  facts,
  innerShare,
  layout,
  LINEUP,
  LOG_FROM_KM,
  reach,
  sizeWeight,
  SUN,
} from "../src/lineup.js";
import { RINGS_OUTER_KM } from "../src/rings.js";

const byId = (id) => LINEUP.find((p) => p.id === id);

describe("LINEUP", () => {
  test("is the nine planets, from the Sun outwards", () => {
    expect(LINEUP.map((p) => p.name)).toEqual([
      "Mercury",
      "Venus",
      "Earth",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
      "Pluto",
    ]);
    for (let i = 1; i < LINEUP.length; i++) expect(LINEUP[i].au).toBeGreaterThan(LINEUP[i - 1].au);
  });
});

describe("reach", () => {
  test("is a round planet's radius, across and up", () => {
    const { x, y } = reach(byId("earth"));
    expect(x).toBeCloseTo(EARTH_RADIUS_KM, 0);
    expect(y).toBeCloseTo(EARTH_RADIUS_KM, 0);
  });

  test("takes in Saturn's rings: nearly all their width across, much less up", () => {
    const { x, y } = reach(byId("saturn"));
    expect(x).toBeGreaterThan(0.85 * RINGS_OUTER_KM);
    expect(x).toBeLessThanOrEqual(RINGS_OUTER_KM);
    expect(y).toBeLessThan(0.7 * RINGS_OUTER_KM);
  });
});

describe("layout", () => {
  const plan = layout(LINEUP, 1440, 900);

  test("keeps the sizes to scale", () => {
    const earth = plan.planets.find((p) => p.id === "earth");
    const jupiter = plan.planets.find((p) => p.id === "jupiter");
    expect((2 * jupiter.reach.x * plan.scale) / (2 * earth.reach.x * plan.scale)).toBeCloseTo(
      JUPITER_EQUATOR_KM / EARTH_RADIUS_KM,
      1
    );
  });

  test("puts them in order across the page, in columns that don't overlap, all within it", () => {
    for (let i = 1; i < plan.planets.length; i++) {
      const [a, b] = [plan.planets[i - 1], plan.planets[i]];
      expect(b.x - b.column / 2).toBeGreaterThanOrEqual(a.x + a.column / 2);
    }
    const last = plan.planets.at(-1);
    expect(plan.width).toBe(1440);
    expect(plan.planets[0].x - plan.planets[0].column / 2).toBeGreaterThanOrEqual(0);
    expect(last.x + last.column / 2).toBeLessThanOrEqual(1440);
  });

  test("leaves room for the words under them", () => {
    const tallest = Math.max(...plan.planets.map((p) => p.reach.y));
    expect(plan.textTop).toBeGreaterThan(plan.y + tallest * plan.scale);
    expect(plan.textTop + 150).toBeLessThanOrEqual(900);
  });

  test("is wider than a phone's screen, to scroll across, rather than squeezing the words", () => {
    const phone = layout(LINEUP, 390, 844);
    expect(phone.width).toBeGreaterThan(390);
    for (const p of phone.planets) expect(p.column).toBeGreaterThanOrEqual(96);
  });

  test("on a short, wide page, is held back so the tallest still fits", () => {
    const short = layout(LINEUP, 3000, 500);
    const tallest = Math.max(...short.planets.map((p) => p.reach.y));
    expect(2 * tallest * short.scale).toBeLessThanOrEqual(500 - 96 - 150 - 32 + 1e-6);
  });
});

describe("the logarithmic scale", () => {
  const plan = layout(LINEUP, 1440, 900, { log: 1 });
  const drawn = (id) => {
    const p = plan.planets.find((q) => q.id === id);
    return p.equatorKm * p.pxPerKm;
  };

  test("draws each radius as its logarithm", () => {
    const log = (id) => Math.log(byId(id).equatorKm / LOG_FROM_KM);
    expect(drawn("jupiter") / drawn("pluto")).toBeCloseTo(log("jupiter") / log("pluto"), 6);
    expect(drawn("earth") / drawn("mars")).toBeCloseTo(log("earth") / log("mars"), 6);
  });

  test("keeps them in the same order of size, but much closer together", () => {
    const bySize = (sizes) => [...LINEUP].sort((a, b) => sizes(a) - sizes(b)).map((p) => p.id);
    expect(bySize((p) => drawn(p.id))).toEqual(bySize((p) => p.equatorKm));
    expect(drawn("jupiter") / drawn("pluto")).toBeLessThan(4);
    expect(byId("jupiter").equatorKm / byId("pluto").equatorKm).toBeGreaterThan(50);
  });

  test("is the true sizes at 0, and moves evenly between the two", () => {
    expect(sizeWeight(byId("jupiter"), 0)).toBe(1);
    const half = sizeWeight(byId("jupiter"), 0.5);
    expect(half * half).toBeCloseTo(sizeWeight(byId("jupiter"), 1), 9);
  });

  test("still fits the page, with Saturn's rings in proportion to it", () => {
    const last = plan.planets.at(-1);
    expect(last.x + last.column / 2).toBeLessThanOrEqual(1440);
    const saturn = plan.planets.find((p) => p.id === "saturn");
    expect(saturn.reach.x / sizeWeight(saturn, 1)).toBeCloseTo(reach(saturn).x, 6);
  });
});

describe("words", () => {
  test("durations read naturally", () => {
    expect(duration(0.99727)).toBe("23 h 56 min");
    expect(duration(87.969)).toBe("88 days");
    expect(duration(58.646)).toBe("58.6 days");
    expect(duration(4332.59)).toBe("11.9 years");
    expect(duration(30688.5)).toBe("84 years");
    expect(duration(90560)).toBe("248 years");
  });

  test("distances read naturally", () => {
    expect(distance(149.6e6)).toBe("150 million km");
    expect(distance(4.498e9)).toBe("4.5 billion km");
  });

  test("the Earth's facts", () => {
    expect(Object.fromEntries(facts(byId("earth")))).toEqual({
      Across: "12,740 km",
      Size: "1 Earth",
      "From the Sun": "150 million km",
      Year: "365 days",
      "Turns in": "23 h 56 min",
    });
  });

  test("at this scale, the Sun is about 109 Earths across", () => {
    const { sunPx } = atThisScale(1 / EARTH_RADIUS_KM / 2);
    expect(sunPx).toBeCloseTo(109.2, 0);
  });
});

describe("the distance scale", () => {
  const [left, right] = [100, 1100];
  const km = (id) => byId(id).au * 149597870.7;

  test("on the true scale, is in proportion, from the Sun at the left", () => {
    expect(distanceX(0, left, right)).toBe(left);
    expect(distanceX(DISTANCE_TRUE_KM, left, right)).toBe(right);
    const from = (id) => distanceX(km(id), left, right) - left;
    expect(from("neptune") / from("earth")).toBeCloseTo(30.07, 6);
  });

  test("on the logarithmic one, each tenfold further out is the same step along", () => {
    const x = (k) => distanceX(k, left, right, 1);
    expect(x(1e9) - x(1e8)).toBeCloseTo(x(1e10) - x(1e9), 6);
    expect(x(DISTANCE_LOG_KM[1])).toBeCloseTo(right, 6);
    // (Closer in than it starts, at the Sun.)
    expect(x(0)).toBe(left);
  });

  test("keeps the planets in order on both, all within it", () => {
    for (const log of [0, 0.5, 1]) {
      const xs = LINEUP.map((p) => distanceX(km(p.id), left, right, log));
      for (let i = 1; i < xs.length; i++) expect(xs[i]).toBeGreaterThan(xs[i - 1]);
      expect(xs[0]).toBeGreaterThan(left);
      expect(xs.at(-1)).toBeLessThanOrEqual(right);
    }
  });

  test("gives the inner planets far more room on the logarithmic scale", () => {
    const span = (log) => distanceX(km("mars"), left, right, log) - distanceX(km("mercury"), left, right, log);
    expect(span(1)).toBeGreaterThan(5 * span(0));
    expect(innerShare()).toBeCloseTo(1.524 / 39.48, 6);
  });

  test("its marks are in order and on the scale", () => {
    for (const kind of ["true", "log"]) {
      const kms = DISTANCE_TICKS[kind].map((t) => t.km);
      expect(kms).toEqual(kms.toSorted((a, b) => a - b));
      for (const k of kms) {
        const x = distanceX(k, left, right, kind === "log" ? 1 : 0);
        expect(x).toBeGreaterThan(left);
        expect(x).toBeLessThanOrEqual(right);
      }
    }
  });
});

describe("the Sun in the row", () => {
  const all = [SUN, ...LINEUP];

  test("off, the row is just as it is without it", () => {
    const off = layout(all, 1440, 900, { presence: { sun: 0 } });
    const without = layout(LINEUP, 1440, 900);
    expect(off.scale).toBeCloseTo(without.scale, 9);
    off.planets.slice(1).forEach((p, i) => expect(p.x).toBeCloseTo(without.planets[i].x, 6));
    expect(off.planets[0].column).toBe(0);
  });

  test("on, at true sizes, everything shrinks so it fits, 109 Earths across", () => {
    const on = layout(all, 1440, 900, { presence: { sun: 1 } });
    const [sun, , , earth] = on.planets;
    expect(on.scale).toBeLessThan(layout(LINEUP, 1440, 900).scale);
    expect(sun.reach.x / earth.reach.x).toBeCloseTo(SUN.equatorKm / EARTH_RADIUS_KM, 6);
    expect(sun.x).toBeLessThan(on.planets[1].x);
  });

  test("on, at true sizes, still fits the page across, with narrower columns", () => {
    const on = layout(all, 1280, 800, { presence: { sun: 1 } });
    expect(on.width).toBe(1280);
    for (const p of on.planets) expect(p.column).toBeGreaterThanOrEqual(96);
  });

  test("has its own facts", () => {
    expect(Object.fromEntries(facts(SUN))).toMatchObject({ Across: "1,391,400 km", Size: "109 Earths" });
  });
});

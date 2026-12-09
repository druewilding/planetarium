import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { A, altAz, horizonFrame } from "../src/astro.js";
import { sunOverhead } from "../src/places.js";
import {
  alongGreatCircle,
  enlargedBesideSun,
  enlargesAnything,
  globeRadiusKm,
  hasAir,
  isPlanetWorld,
  isWorld,
  landFall,
  latLonOf,
  litPartInView,
  moonAxes,
  nextHeight,
  placeUnder,
  positionOn,
  risenPart,
  risenSun,
  slerp,
  surfaceDirection,
  surfaceFrame,
  trueSizeFrom,
  WORLDS,
} from "../src/worlds.js";

const MS = Date.parse("2026-11-28T20:00:00Z");
const angle = (a, b) => new Vector3(a.x, a.y, a.z).angleTo(new Vector3(b.x, b.y, b.z)) * (180 / Math.PI);

describe("surfaceDirection and latLonOf", () => {
  const MIDSUMMER_NOON = Date.parse("2026-06-21T12:00Z");

  it("puts a place on the Earth where astronomy-engine does (allowing for the Earth not being quite round)", () => {
    for (const [lat, lon] of [
      [59.91, 10.75],
      [-26.2, 28.04],
      [35.69, 139.75],
    ]) {
      const o = A.ObserverVector(new Date(MIDSUMMER_NOON), new A.Observer(lat, lon, 0), false);
      expect(angle(surfaceDirection("earth", lat, lon, MIDSUMMER_NOON), o)).toBeLessThan(0.2);
    }
  });

  it("has the Sun overhead on the Tropic of Cancer, near Greenwich, at noon on the June solstice", () => {
    const sun = A.GeoVector(A.Body.Sun, new Date(MIDSUMMER_NOON), true);
    expect(angle(surfaceDirection("earth", 23.44, 0.4, MIDSUMMER_NOON), sun)).toBeLessThan(0.3);
  });

  it("turns the Earth once a sidereal day, about 4 minutes short of 24 hours", () => {
    const start = surfaceDirection("earth", 0, 0, MIDSUMMER_NOON);
    expect(angle(start, surfaceDirection("earth", 0, 0, MIDSUMMER_NOON + 86164091))).toBeLessThan(0.01);
    expect(angle(start, surfaceDirection("earth", 0, 0, MIDSUMMER_NOON + 86400000))).toBeCloseTo(0.99, 1);
  });

  it("goes there and back, on both worlds", () => {
    for (const world of ["earth", "moon"]) {
      for (const [lat, lon] of [
        [0, 0],
        [43.3, -11.4],
        [-33.87, 151.21],
        [0, -179.5],
        [-89, 120],
      ]) {
        const back = latLonOf(world, surfaceDirection(world, lat, lon, MS), MS);
        expect(back.lat).toBeCloseTo(lat, 6);
        expect(back.lon).toBeCloseTo(lon, 6);
      }
    }
  });
});

describe("the Moon's axes", () => {
  it("are at right angles, with z its north pole", () => {
    const { x, y, z } = moonAxes(MS);
    const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    expect(dot(x, y)).toBeCloseTo(0, 9);
    expect(dot(y, z)).toBeCloseTo(0, 9);
    expect(dot(x, x)).toBeCloseTo(1, 9);
    // Its pole is within a few degrees of the ecliptic's (RA 18h, Dec 66.6°).
    const pole = { x: 0, y: -Math.sin((23.44 * Math.PI) / 180), z: Math.cos((23.44 * Math.PI) / 180) };
    expect(angle(z, pole)).toBeLessThan(7);
  });

  it("keep its near side facing the Earth, give or take its wobble", () => {
    // Over a month, the place with the Earth overhead stays within the libration's
    // reach of 0° N 0° E (about 8° east–west and 7° north–south).
    for (let d = 0; d < 30; d += 3) {
      const ms = MS + d * 86400000;
      const under = placeUnder("moon", { x: 0, y: 0, z: 0 }, ms);
      expect(Math.abs(under.lat)).toBeLessThan(7.5);
      expect(Math.abs(under.lon)).toBeLessThan(8.5);
    }
  });
});

describe("surfaceFrame", () => {
  it("matches astronomy-engine's horizon on the Earth", () => {
    const loc = { lat: 69.65, lon: 18.96 };
    const ours = surfaceFrame("earth", loc.lat, loc.lon, MS);
    const theirs = horizonFrame(MS, loc);
    for (const v of [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0.3, -0.5, 0.8).normalize()]) {
      const a = v.clone().applyMatrix4(ours);
      const b = v.clone().applyMatrix4(theirs);
      expect(a.angleTo(b) * (180 / Math.PI)).toBeLessThan(0.01);
    }
  });

  it("puts the Moon's north pole due north, and its middle straight up at 0° N 0° E", () => {
    const frame = surfaceFrame("moon", 20, 30, MS);
    const pole = new Vector3().copy(moonAxes(MS).z).applyMatrix4(frame);
    const { az } = altAz(pole);
    expect(Math.cos((az * Math.PI) / 180)).toBeCloseTo(1, 9);
    const up = new Vector3().copy(surfaceDirection("moon", 0, 0, MS)).applyMatrix4(surfaceFrame("moon", 0, 0, MS));
    expect(up.y).toBeCloseTo(1, 9);
  });
});

describe("isPlanetWorld", () => {
  it("is true for a planet you can stand on, not the Earth or the Moon", () => {
    expect(isPlanetWorld("mercury")).toBe(true);
    expect(isPlanetWorld("moon")).toBe(false);
    expect(isPlanetWorld("earth")).toBe(false);
  });
});

describe("positionOn", () => {
  it("is the Moon's centre plus its radius, out through the place", () => {
    const c = WORLDS.moon.centre(MS);
    const p = positionOn("moon", 0, 0, MS);
    const km = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * 149597870.7;
    expect(km).toBeCloseTo(1737.4, 3);
    // And the Moon's about 360,000 to 410,000 km from the Earth.
    const d = Math.hypot(c.x, c.y, c.z) * 149597870.7;
    expect(d).toBeGreaterThan(356000);
    expect(d).toBeLessThan(407000);
  });
});

describe("alongGreatCircle", () => {
  it("goes the short way, through the pole if that's shortest", () => {
    const mid = alongGreatCircle({ lat: 80, lon: 0 }, { lat: 80, lon: 180 }, 0.5);
    expect(mid.lat).toBeCloseTo(90, 5);
    const end = alongGreatCircle({ lat: 10, lon: 170 }, { lat: 10, lon: -170 }, 1);
    expect(end.lon).toBeCloseTo(-170, 6);
    const half = alongGreatCircle({ lat: 0, lon: 170 }, { lat: 0, lon: -170 }, 0.5);
    expect(Math.abs(half.lon)).toBeCloseTo(180, 5);
  });
});

describe("going round to the exact opposite place", () => {
  const D2R = Math.PI / 180;
  const v = (p) =>
    new Vector3(
      Math.cos(p.lat * D2R) * Math.cos(p.lon * D2R),
      Math.cos(p.lat * D2R) * Math.sin(p.lon * D2R),
      Math.sin(p.lat * D2R)
    );
  // (Mercury's sites include 0° N 0° E and the hot pole at 180°: exactly opposite.)
  const pairs = [
    [
      { lat: 0, lon: 0 },
      { lat: 0, lon: 180 },
    ],
    [
      { lat: 90, lon: 0 },
      { lat: -90, lon: 0 },
    ],
    [
      { lat: 30, lon: 40 },
      { lat: -30, lon: -140 },
    ],
  ];

  it("glides there evenly, a step at a time, instead of jumping about", () => {
    for (const [from, to] of pairs) {
      let last = v(from);
      for (let i = 1; i <= 20; i++) {
        const p = v(alongGreatCircle(from, to, i / 20));
        expect(p.angleTo(last) / D2R, `${JSON.stringify(from)} at ${i / 20}`).toBeCloseTo(9, 3);
        last = p;
      }
      expect(last.angleTo(v(to)) / D2R).toBeLessThan(1e-4);
    }
  });

  it("slerp does too, for any direction", () => {
    const a = { x: 0.6, y: 0, z: 0.8 };
    const b = { x: -0.6, y: 0, z: -0.8 };
    const half = slerp(a, b, 0.5);
    expect(Math.hypot(half.x, half.y, half.z)).toBeCloseTo(1, 9);
    expect(half.x * a.x + half.y * a.y + half.z * a.z).toBeCloseTo(0, 9);
  });
});

describe("isWorld", () => {
  it("knows the worlds, and only them: not anything else a link might say", () => {
    for (const id of ["earth", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"])
      expect(isWorld(id)).toBe(true);
    for (const id of ["eris", "nereid", "constructor", "__proto__", "toString", "", undefined, null]) {
      expect(isWorld(id)).toBe(false);
      expect(isPlanetWorld(id)).toBe(false);
    }
  });
});

describe("litPartInView", () => {
  const D = Math.PI / 180;
  // How big the Earth looks from a height (its angular radius).
  const looks = (km) => Math.asin(6371 / (6371 + km));

  it("from the ISS, all of it over day and none over night (you only see 20° round)", () => {
    const iss = looks(420);
    expect(litPartInView(iss, 30 * D)).toBe(1); // the Sun 60° up below you
    expect(litPartInView(iss, 120 * D)).toBe(0); // 30° below the horizon there
    // Over the line between day and night, about half.
    expect(litPartInView(iss, 90 * D)).toBeCloseTo(0.5, 6);
  });

  it("from far off, about half, whichever half, as the Moon's phases go", () => {
    const moon = looks(384000);
    expect(litPartInView(moon, 0)).toBeCloseTo(1, 1); // full Earth
    expect(litPartInView(moon, 180 * D)).toBeCloseTo(0, 1); // new Earth
    expect(litPartInView(moon, 90 * D)).toBeCloseTo(0.5, 6);
  });
});

describe("risenSun", () => {
  const sin = (deg) => Math.sin((deg * Math.PI) / 180);

  it("is sin(altitude) once the Sun's wholly up, and nothing once it's wholly down", () => {
    expect(risenSun(30, 0.8)).toBeCloseTo(sin(30), 12);
    expect(risenSun(-0.8, 0.8)).toBe(0);
    expect(risenSun(-5, 0.8)).toBe(0);
  });

  it("lights the ground while only part of the Sun is up, more and more as it rises", () => {
    // Half up: half the light, from a third of a radius or so up (4/3π of it).
    expect(risenSun(0, 0.8) / sin(0.8)).toBeCloseTo(2 / (3 * Math.PI), 3);
    let last = 0;
    for (let alt = -0.79; alt <= 0.8; alt += 0.01) {
      const now = risenSun(alt, 0.8);
      expect(now).toBeGreaterThan(last);
      last = now;
    }
    // (And it meets sin(altitude) where the Sun's wholly up.)
    expect(risenSun(0.7999, 0.8)).toBeCloseTo(sin(0.8), 5);
  });
});

describe("risenPart", () => {
  it("is how much of the disc is above the horizon: all, half, none", () => {
    expect(risenPart(1, 0.8)).toBe(1);
    expect(risenPart(0, 0.8)).toBeCloseTo(0.5, 12);
    expect(risenPart(-0.8, 0.8)).toBe(0);
    expect(risenPart(-2, 0.8)).toBe(0);
    // (Up to its middle, then, and a sliver at the top: the same either way.)
    expect(risenPart(0.4, 0.8) + risenPart(-0.4, 0.8)).toBeCloseTo(1, 12);
    expect(risenPart(-0.7, 0.8)).toBeLessThan(0.05);
  });
});

describe("each world's settings", () => {
  it("knows which have air: the Earth, Venus and Mars", () => {
    expect(hasAir("earth")).toBe(true);
    expect(hasAir("venus")).toBe(true);
    expect(hasAir("mars")).toBe(true);
    expect(hasAir("moon")).toBe(false);
    expect(hasAir("mercury")).toBe(false);
    expect(hasAir("constructor")).toBe(false);
  });

  it("gives every world how bright it is from above and how high you go over it", () => {
    for (const w of Object.values(WORLDS)) {
      if (w.star) continue; // (the Sun: see below)
      expect(w.albedo).toBeGreaterThan(0);
      expect(w.albedo).toBeLessThan(1);
      const { rise, highest, glideEnd, leave, arrive } = w.heights;
      expect(leave).toBeLessThan(highest);
      expect(rise).toBeLessThan(highest);
      expect(glideEnd).toBeLessThan(highest);
      // (Off a world wrapped in cloud, from above them, and to it, down to just above them.)
      if (w.clouds) {
        expect(leave).toBeGreaterThan(w.clouds.top);
        expect(rise).toBeGreaterThan(w.clouds.top);
        expect(arrive).toBeGreaterThan(w.clouds.top);
        expect(arrive).toBeLessThan(glideEnd);
      } else expect(leave).toBeLessThan(rise);
    }
  });

  it("draws Venus from above as the top of its clouds", () => {
    expect(globeRadiusKm("venus")).toBeCloseTo(6051.8 + 70, 1);
    expect(globeRadiusKm("mercury")).toBe(WORLDS.mercury.radiusKm);
  });

  it("keeps you well within each world's own pull, at the highest", () => {
    // (Over the Moon, the Earth's pull wins beyond about 60,000 km.)
    expect(WORLDS.moon.heights.highest).toBeLessThan(60000);
    expect(WORLDS.earth.heights.highest).toBeLessThan(384400);
  });

  it("gives a day's length off the Earth, for the Sun's path through one", () => {
    expect(WORLDS.earth.day).toBeUndefined();
    expect(WORLDS.moon.day.days).toBeCloseTo(29.53, 2);
    expect(WORLDS.mercury.day.days).toBeCloseTo(175.94, 2);
    expect(WORLDS.venus.day.days).toBeCloseTo(116.75, 2);
    expect(WORLDS.mars.day.days * 24).toBeCloseTo(24.66, 2);
  });
});

describe("Mars", () => {
  it("turns once in 24 hours 37 minutes", () => {
    const { x } = WORLDS.mars.axes(MS);
    expect(angle(WORLDS.mars.axes(MS + 1.025957 * 86400000).x, x)).toBeLessThan(0.01);
    expect(angle(WORLDS.mars.axes(MS + 86400000).x, x)).toBeGreaterThan(8);
  });

  it("is tilted 25° to its orbit, its north pole on the same side as the Earth's", () => {
    // (Its pole, against the pole of its orbit, which is near enough the ecliptic's.)
    const z = WORLDS.mars.axes(MS).z;
    const ecliptic = { x: 0, y: -Math.sin(23.44 * (Math.PI / 180)), z: Math.cos(23.44 * (Math.PI / 180)) };
    expect(angle(z, ecliptic)).toBeGreaterThan(24);
    expect(angle(z, ecliptic)).toBeLessThan(28);
  });

  it("brings the Sun back overhead after a sol, 40 minutes longer than a day at home", () => {
    const at = (ms) => sunOverhead("mars", ms).lon;
    const turned = ((((at(MS + WORLDS.mars.day.days * 86400000) - at(MS)) % 360) + 540) % 360) - 180;
    expect(Math.abs(turned)).toBeLessThan(0.2);
    // (East to west across the ground, as at home: it rises in the east.)
    const step = ((((at(MS + 3600000) - at(MS)) % 360) + 540) % 360) - 180;
    expect(step).toBeLessThan(-14);
  });

  it("puts the Sun where the rovers saw it", () => {
    // Opportunity landed at 04:54 UTC on 25 January 2004 (as it happened there, not as
    // the news reached the Earth), at about 1:15 in the afternoon by the Sun there.
    const sun = sunOverhead("mars", Date.parse("2004-01-25T04:54:00Z"));
    const hours = 12 + (((((-5.5266 - sun.lon) % 360) + 540) % 360) - 180) / 15;
    expect(hours).toBeGreaterThan(13.25 - 0.4);
    expect(hours).toBeLessThan(13.25 + 0.4);
    // When Curiosity landed, in Mars's northern summer, the Sun was overhead 12° north.
    expect(sunOverhead("mars", Date.parse("2012-08-06T05:18:00Z")).lat).toBeCloseTo(12, 0);
  });
});

describe("Venus", () => {
  it("turns backwards, once in 243 days", () => {
    const { x, y } = WORLDS.venus.axes(MS);
    const later = WORLDS.venus.axes(MS + 86400000).x;
    // (0° longitude moves west: towards −y, the way to 90° W.)
    const moved = { x: later.x - x.x, y: later.y - x.y, z: later.z - x.z };
    expect(moved.x * y.x + moved.y * y.y + moved.z * y.z).toBeLessThan(0);
    expect(angle(WORLDS.venus.axes(MS + 243.0185 * 86400000).x, x)).toBeLessThan(0.1);
  });

  it("has its north pole on the same side as the Earth's", () => {
    expect(WORLDS.venus.axes(MS).z.z).toBeGreaterThan(0.8);
  });

  it("brings the Sun back overhead after a day of 117 Earth days", () => {
    const at = (ms) => sunOverhead("venus", ms).lon;
    const turned = ((((at(MS + WORLDS.venus.day.days * 86400000) - at(MS)) % 360) + 540) % 360) - 180;
    expect(Math.abs(turned)).toBeLessThan(2);
    // (And it moves west to east across the ground, the opposite of the Earth: it rises in the west.)
    const step = ((((at(MS + 86400000) - at(MS)) % 360) + 540) % 360) - 180;
    expect(step).toBeGreaterThan(2);
  });
});

describe("nextHeight", () => {
  it("goes three times as high or low, between the lowest and the highest", () => {
    expect(nextHeight("earth", 20000, true)).toBe(60000);
    expect(nextHeight("earth", 300, false)).toBe(100);
    expect(nextHeight("earth", 2, false)).toBe(1);
    expect(nextHeight("moon", 40000, true)).toBe(WORLDS.moon.heights.highest);
  });

  it("stops at each of Venus's heights through its clouds, and goes on by threes above them", () => {
    const down = [];
    for (let km = 675; km > 1;) down.push((km = nextHeight("venus", km, false)));
    expect(down).toEqual([225, 75, 66, 60, 52, 40, 20, 5, 1]);
    const up = [];
    for (let km = 1; km < 600;) up.push((km = nextHeight("venus", km, true)));
    expect(up).toEqual([5, 20, 40, 52, 60, 66, 75, 225, 675]);
    // (From a height between them, a link's say, on to the next.)
    expect(nextHeight("venus", 100, false)).toBe(75);
    expect(nextHeight("venus", 30, true)).toBe(40);
    expect(nextHeight("venus", 30, false)).toBe(20);
  });
});

describe("the land below, rising", () => {
  it("fades into the globe between 3 and 15 km up, over a world with no clouds", () => {
    for (const w of ["earth", "moon", "mercury"]) {
      expect(landFall(w, 0)).toBe(0);
      expect(landFall(w, 3)).toBe(0);
      expect(landFall(w, 9)).toBeCloseTo(0.5, 5);
      expect(landFall(w, 15)).toBe(1);
    }
  });

  it("stays, solid, all the way up through Venus's clouds, and goes once you're out over them", () => {
    const top = WORLDS.venus.clouds.top;
    // (At every stop below their top, it's there to hide what's below the horizon.)
    for (const km of WORLDS.venus.heights.stops.filter((s) => s <= top))
      expect(landFall("venus", km), `${km} km`).toBe(0);
    expect(landFall("venus", top + 1)).toBeCloseTo(0.5, 5);
    expect(landFall("venus", top + 2)).toBe(1);
    expect(landFall("venus", WORLDS.venus.heights.arrive)).toBe(1);
  });
});

describe("what Enlarge makes bigger", () => {
  it("names what hangs in your sky besides the Sun, never one drawn at true size", () => {
    expect(enlargedBesideSun("earth")).toBe("Moon");
    expect(enlargedBesideSun("moon")).toBe("Earth");
    expect(enlargedBesideSun("mercury")).toBeNull();
    expect(enlargedBesideSun("mars")).toBe("moons");
    expect(enlargedBesideSun("phobos")).toBe("other moons");
    expect(enlargedBesideSun("io")).toBe("other moons");
    // (Charon hangs still, 4° across, drawn as its own globe; Pluto has no other moon to stand on.)
    expect(enlargedBesideSun("pluto")).toBeNull();
    expect(enlargedBesideSun("charon")).toBeNull();
  });

  it("does nothing from Pluto or Charon, where the Sun's a point about a minute of arc across at most", () => {
    for (const w of ["earth", "mercury", "venus", "mars", "phobos", "io", "titan", "uranus", "neptune"]) {
      expect(enlargesAnything(w)).toBe(true);
    }
    // (Whenever: near Pluto's perihelion, in 1989, the Sun's a touch over a minute across.)
    expect(enlargesAnything("pluto")).toBe(false);
    expect(enlargesAnything("charon")).toBe(false);
  });

  it("leaves a moon's planet and a moon drawn as a globe at true size, so flying to them they never jump", () => {
    expect(trueSizeFrom("mars", "phobos")).toBe(true);
    expect(trueSizeFrom("pluto", "charon")).toBe(true);
    expect(trueSizeFrom("charon", "pluto")).toBe(true);
    expect(trueSizeFrom("phobos", "mars")).toBe(false);
    expect(trueSizeFrom("charon", "earth")).toBe(false);
    expect(trueSizeFrom("io", "europa")).toBe(false);
  });
});

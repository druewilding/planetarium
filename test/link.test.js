import { describe, expect, test } from "vitest";

import { DEFAULT_BODY, readLink, writeLink } from "../src/link.js";

const oslo = { lat: 59.91, lon: 10.75, tz: "Europe/Oslo" };

describe("writeLink", () => {
  test("holds the place, moment, view and selection", () => {
    const hash = writeLink({
      place: oslo,
      time: Date.parse("2026-12-04T19:22:12.400Z"),
      view: { az: 182.34, alt: 21.16, fov: 80 },
      selection: { type: "star", id: "Sirius" },
    });
    expect(hash).toBe(
      "body=earth&lat=59.91&lon=10.75&tz=Europe/Oslo&t=2026-12-04T19:22:12Z&az=182.3&alt=21.2&fov=80.0&sel=star:Sirius"
    );
  });

  test("gives the place to about a metre, so it shows the same hills", () => {
    const summit = { lat: 69.836417, lon: 19.2049123 };
    expect(writeLink({ place: summit })).toBe("body=earth&lat=69.83642&lon=19.20491");
    expect(readLink("#lat=69.83642&lon=19.20491").place).toMatchObject({ lat: 69.83642, lon: 19.20491 });
  });

  test("leaves the time out when there isn't one (the clock is on now)", () => {
    expect(writeLink({ place: oslo, time: null })).not.toMatch(/(^|&)t=/);
  });

  test("keeps more decimals for a narrow field of view", () => {
    expect(writeLink({ view: { az: 0, alt: 0, fov: 1.234 } })).toContain("fov=1.23");
  });

  test("writes a selection with no id on its own", () => {
    expect(writeLink({ selection: { type: "moon" } })).toBe("body=earth&sel=moon");
  });

  test("names the body you're standing on", () => {
    expect(writeLink({})).toBe(`body=${DEFAULT_BODY}`);
    expect(writeLink({ body: "moon" })).toBe("body=moon");
  });
});

describe("risen up above the Earth", () => {
  const up = { km: 60000, from: Date.parse("2027-12-02T15:40:00Z") };

  test("says how high, when you took off, and how the view is turned", () => {
    const hash = writeLink({ place: oslo, view: { az: 258.3, alt: -40, fov: 80, roll: 12.34 }, up });
    expect(hash).toBe(
      "body=earth&lat=59.91&lon=10.75&tz=Europe/Oslo&az=258.3&alt=-40.0&fov=80.0&roll=12.3&up=60000&from=2027-12-02T15:40:00Z"
    );
    expect(readLink(`#${hash}`)).toMatchObject({ up, view: { az: 258.3, alt: -40, fov: 80, roll: 12.3 } });
  });

  test("once you've turned the Earth by hand, says where you are over it", () => {
    const hash = writeLink({ up: { ...up, over: { lat: -33.926, lon: 18.42 }, spin: -41.27 } });
    expect(hash).toBe("body=earth&up=60000&from=2027-12-02T15:40:00Z&over=-33.93,18.42&spin=-41.3");
    expect(readLink(`#${hash}`).up).toEqual({ ...up, over: { lat: -33.93, lon: 18.42 }, spin: -41.3 });
  });

  test("leaves the roll out on the ground, or when the view is upright", () => {
    expect(writeLink({ view: { az: 0, alt: 0, fov: 80, roll: 30 } })).not.toContain("roll");
    expect(writeLink({ view: { az: 0, alt: 0, fov: 80, roll: 0.01 }, up })).not.toContain("roll");
  });

  test("ignores a height without a take-off time, or a height that isn't up", () => {
    expect(readLink("#body=earth&up=60000").up).toBeUndefined();
    expect(readLink("#body=earth&up=-5&from=2027-12-02T15:40:00Z").up).toBeUndefined();
  });
});

describe("riding a spacecraft", () => {
  test("names it, and how the view is turned, without a height or take-off time", () => {
    const hash = writeLink({ place: oslo, view: { az: 10, alt: -20, fov: 90, roll: 5 }, ride: "iss" });
    expect(hash).toBe("body=earth&lat=59.91&lon=10.75&tz=Europe/Oslo&az=10.0&alt=-20.0&fov=90.0&roll=5.0&ride=iss");
    expect(readLink(`#${hash}`)).toMatchObject({ ride: "iss", view: { roll: 5 } });
    expect(readLink(`#${hash}`).up).toBeUndefined();
  });

  test("ignores a ride that couldn't be an id", () => {
    expect(readLink("#body=earth&ride=<b>").ride).toBeUndefined();
    expect(readLink("#body=earth&ride=JWST").ride).toBe("jwst");
  });
});

describe("readLink", () => {
  test("reads back what writeLink wrote", () => {
    const time = Date.parse("2026-12-04T19:22:12Z");
    const link = readLink(
      `#${writeLink({ place: oslo, time, view: { az: 90, alt: 10, fov: 60 }, selection: { type: "planet", id: "Mars" } })}`
    );
    expect(link).toEqual({
      body: "earth",
      place: { lat: 59.91, lon: 10.75, tz: "Europe/Oslo" },
      time,
      view: { az: 90, alt: 10, fov: 60 },
      selection: { type: "planet", id: "Mars" },
    });
  });

  test("accepts a link with only some parts", () => {
    expect(readLink("#sel=con:Ori")).toEqual({ body: null, selection: { type: "con", id: "Ori" } });
    expect(readLink("#fov=20")).toEqual({ body: null, view: { fov: 20 } });
  });

  test("returns null for a fragment that isn't a link", () => {
    expect(readLink("")).toBeNull();
    expect(readLink("#top")).toBeNull();
  });

  test("ignores a place off the globe, a bad time and junk numbers", () => {
    const link = readLink("#body=earth&lat=95&lon=10&t=yesterday&az=abc");
    expect(link).toEqual({ body: "earth" });
  });

  test("keeps the view's altitude between straight down and straight up", () => {
    expect(readLink("#alt=120").view.alt).toBe(90);
    expect(readLink("#alt=-120").view.alt).toBe(-90);
  });

  test("lower-cases the body", () => {
    expect(readLink("#body=Moon").body).toBe("moon");
  });

  test("is precise enough to land on what you were looking at, zoomed right in", () => {
    const link = writeLink({ view: { az: 251.30912, alt: 35.45318, fov: 0.1 } });
    expect(link).toContain("az=251.3091&alt=35.4532&fov=0.10");
    expect(writeLink({ view: { az: 251.30912, alt: 35.45318, fov: 5 } })).toContain("az=251.31&alt=35.45");
  });

  test("on the Moon, keeps your place on the Earth as home, with its time zone", () => {
    const hash = writeLink({
      body: "moon",
      place: { lat: 0.6741, lon: 23.473 },
      home: { lat: 59.9139, lon: 10.7522, tz: "Europe/Oslo" },
    });
    expect(hash).toContain("body=moon&lat=0.6741&lon=23.473&home=59.9139,10.7522&tz=Europe/Oslo");
    const link = readLink(`#${hash}`);
    expect(link.body).toBe("moon");
    expect(link.place).toEqual({ lat: 0.6741, lon: 23.473, tz: "Europe/Oslo" });
    expect(link.home).toEqual({ lat: 59.9139, lon: 10.7522, tz: "Europe/Oslo" });
  });

  test("ignores a home off the globe", () => {
    expect(readLink("#body=moon&home=100,10").home).toBeUndefined();
  });
});

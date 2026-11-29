import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { orbitsFrom, pathOrbit, SPACECRAFT } from "../src/spacecraft.js";
import { formatYearDate } from "../src/timezone.js";
import {
  cantRideWhy,
  cloudsHide,
  daySpans,
  lightLeftNote,
  linkMentions,
  phaseName,
  starDistance,
} from "../src/ui/info.js";

const { stars } = JSON.parse(readFileSync(new URL("../data/stars.json", import.meta.url), "utf8"));
const star = (hip) => {
  const [, ra, dec, , , plx, ePlx] = stars.find((row) => row[0] === hip);
  return { ra, dec, plx, ePlx };
};
const fromEarth = { standingOn: "earth", ms: Date.parse("2026-01-01T00:00Z") };

// The rows as plain text: "Distance: 81 trillion km | Light travel time: …"
const rows = (html) =>
  [...html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)].map(([, term, value]) => `${term}: ${value}`).join(" | ");

describe("starDistance", () => {
  test("gives a well-measured star's distance, light travel time and when its light left", () => {
    const sirius = starDistance(fromEarth, star(32349));
    expect(rows(sirius.rows)).toBe(
      "Distance: 81 trillion km | Light travel time: 8.6 years | Light you see left: in 2017"
    );
    expect(sirius.short).toBe("8.6 ly");
  });

  test("says “about” when the distance is a little uncertain", () => {
    const betelgeuse = starDistance(fromEarth, star(27989));
    expect(rows(betelgeuse.rows)).toBe(
      "Distance: about 4,700 trillion km | Light travel time: about 500 years | Light you see left: around 1528"
    );
    expect(betelgeuse.short).toBe("~500 ly");
  });

  test("gives a range when the distance is very uncertain", () => {
    const alnilam = starDistance(fromEarth, star(26311));
    expect(rows(alnilam.rows)).toBe(
      "Distance: between 15,000 and 26,000 trillion km (hard to measure) | Light travel time: between 1,600 and 2,700 years"
    );
    expect(alnilam.short).toBe("");
  });

  test("gives no upper limit when the parallax could be zero", () => {
    const { rows: html } = starDistance(fromEarth, { ra: 0, dec: 0, plx: 1, ePlx: 1.5 });
    expect(rows(html)).toContain("Light travel time: more than 1,300 years");
  });

  test("counts years before year 1 as BCE", () => {
    expect(rows(starDistance(fromEarth, star(42570)).rows)).toContain("Light you see left: around 2843 BCE");
    // There's no year 0: the year before 1 is 1 BCE.
    const leftYearsAgo = (lightYears) =>
      rows(starDistance(fromEarth, { ra: 0, dec: 90, plx: 3261.56 / lightYears, ePlx: 0 }).rows);
    expect(leftYearsAgo(2025)).toContain("Light you see left: in 1");
    expect(leftYearsAgo(2026)).toContain("Light you see left: in 1 BCE");
  });

  test("explains when there's no distance", () => {
    expect(rows(starDistance(fromEarth, { ...star(32349), plx: -1 }).rows)).toBe("Distance: Too far to measure");
    expect(rows(starDistance(fromEarth, { ...star(32349), plx: null }).rows)).toBe("Distance: Not measured");
  });
});

describe("phaseName", () => {
  test.each([
    [0, "New Moon"],
    [45, "Waxing crescent"],
    [90, "First quarter"],
    [180, "Full Moon"],
    [270, "Last quarter"],
    [350, "New Moon"],
    [-90, "Last quarter"],
  ])("%i° is %s", (angle, name) => {
    expect(phaseName(angle)).toBe(name);
  });
});

describe("lightLeftNote", () => {
  test("sets a star's light against the nearest thing in history", () => {
    expect(lightLeftNote(1478, false)).toBe(
      "The light you’re seeing set off 14 years before Columbus sailed to America."
    );
    expect(lightLeftNote(2018, false)).toBe(
      "The light you’re seeing set off 3 years before the James Webb Space Telescope was launched."
    );
    expect(lightLeftNote(1969, false)).toBe(
      "The light you’re seeing set off the year people first walked on the Moon."
    );
  });

  test("says 'about' for a distance that isn't known so well, and copes with long ago", () => {
    expect(lightLeftNote(-20000, true)).toBe(
      "The light you’re seeing set off about 10,000 years before the end of the last ice age."
    );
  });
});

describe("linkMentions", () => {
  const targets = [
    { name: "Jupiter", type: "planet", id: "Jupiter" },
    { name: "Io", type: "satellite", id: "Io" },
    { name: "Ursa Major", type: "constellation", id: "UMa" },
    { name: "Orion", type: "constellation", id: "Ori" },
    { name: "Vega", type: "star", id: 91262 },
  ];
  const link = (html, self) => linkMentions(html, targets, self);

  test("links planets, moons, constellations and stars, keeping a possessive outside", () => {
    const out = link("Io’s eclipses, near Jupiter, by Orion’s belt, in Ursa Major, and Vega.");
    expect(out).toMatch(/data-select="satellite" data-id="Io" title="Look at Io">Io<\/button>’s/);
    expect(out).toMatch(/data-select="planet" data-id="Jupiter"/);
    expect(out).toMatch(/data-select="constellation" data-id="Ori"/);
    expect(out).toMatch(/data-select="constellation" data-id="UMa" title="Look at Ursa Major">Ursa Major</);
    expect(out).toMatch(/data-select="star" data-id="91262"/);
  });

  test("links each thing only once, keeping its ’s on the same line", () => {
    const out = link("Jupiter’s moon goes against Jupiter’s spin, found just after Jupiter.");
    expect(out.match(/<button/g)).toHaveLength(1);
    expect(out).toMatch(
      /^<span class="nowrap"><button [^>]*>Jupiter<\/button>’s<\/span> moon goes against Jupiter’s spin/
    );
  });

  test("doesn't link a name inside a longer word, or the thing the card is about", () => {
    expect(link("Before the Titans, Iota and Jupiterian things")).not.toContain("<button");
    expect(link("Vega shines", { type: "star", id: 91262 })).toBe("Vega shines");
  });

  test("leaves a place on a world alone, when its name starts with something in the sky, or is it", () => {
    const withPlaces = [{ name: "Vega 2", type: null }, { name: "Copernicus", type: null }, ...targets];
    const out = linkMentions("Like Vega 2, it dropped a balloon, long after Copernicus. Vega shines.", withPlaces);
    expect(out).toMatch(/^Like Vega 2, it dropped a balloon, long after Copernicus\. /);
    // (The star itself, said on its own, still links.)
    expect(out).toMatch(/data-select="star" data-id="91262"/);
  });

  test("leaves years and other numbers alone", () => {
    for (const text of [
      "Found in 1610",
      "around 2100",
      "about 1500",
      "2800 BCE",
      "150 CE",
      "13,800 CE",
      "1,400 years",
      "2,000 years ago",
      "within 1250 km",
      "248: last",
      "mag 1.25",
    ])
      expect(link(text), text).not.toContain("<button");
  });

  test("leaves buttons already there as they are", () => {
    const html = `<button class="jump" data-when="${1}">Jupiter in 2027</button>`;
    expect(link(html)).toBe(html);
  });
});

describe("over the mountains: when something is in sight during the day", () => {
  const h = (hours) => Date.parse("2026-11-28T00:00Z") + hours * 3600000;
  const [start, end] = [h(0), h(24)];

  test("in sight past both ends of the day: one stretch over midnight, from this evening to this morning", () => {
    // The Moon near Reykjavík: until 14.17, and from 20.41.
    expect(
      daySpans(
        [
          [start, h(14.28)],
          [h(20.68), end],
        ],
        start,
        end
      )
    ).toEqual([{ from: h(20.68), to: h(14.28) }]);
  });

  test("other stretches in the day stay as they are, before the one over midnight", () => {
    expect(
      daySpans(
        [
          [start, h(2)],
          [h(5), h(9)],
          [h(20), end],
        ],
        start,
        end
      )
    ).toEqual([
      { from: h(5), to: h(9) },
      { from: h(20), to: h(2) },
    ]);
  });

  test("a stretch in the middle of the day, and ones running past only one end", () => {
    expect(daySpans([[h(10.87), h(15.95)]], start, end)).toEqual([{ from: h(10.87), to: h(15.95) }]); // the Sun
    expect(daySpans([[start, h(3)]], start, end)).toEqual([{ from: null, to: h(3) }]); // "until 03.00"
    expect(daySpans([[h(21), end]], start, end)).toEqual([{ from: h(21), to: null }]); // "from 21.00"
    expect(daySpans([[start, end]], start, end)).toEqual([{ from: null, to: null }]); // all day
    expect(daySpans([], start, end)).toEqual([]); // hidden all day
  });
});

describe("cantRideWhy", () => {
  // As CelesTrak sent it on 28 November 2026.
  const iss = orbitsFrom(`ISS (ZARYA)
1 25544U 98067A   26332.04031741  .00004674  00000+0  90938-4 0  9999
2 25544  51.6312 209.2135 0007395  72.8625 287.3173 15.49639368597158
`).iss;
  const def = (id) => SPACECRAFT.find((d) => d.id === id);
  const copenhagen = { lat: 55.68, lon: 12.56, tz: "Europe/Copenhagen" };
  const at = (iso) => Date.parse(iso);

  test("nothing's in the way while its orbit is trusted", () => {
    expect(cantRideWhy(def("iss"), iss, at("2026-12-07T12:00Z"), copenhagen)).toBeNull();
  });

  test("too long after its orbit was measured: not known yet", () => {
    const why = cantRideWhy(def("iss"), iss, at("2026-12-10T08:53Z"), copenhagen);
    // (Dates in the browser's own language.)
    const date = (iso) => formatYearDate(at(iso), copenhagen);
    expect(why).toBe(
      `Where the International Space Station is on ${date("2026-12-10T12:00Z")} isn’t known yet: its orbit was measured on ${date("2026-11-28T12:00Z")}.`
    );
  });

  test("too long before: only trusted for so many days either side", () => {
    expect(cantRideWhy(def("iss"), iss, at("2026-10-01T12:00Z"), copenhagen)).toMatch(/only trusted for 10 days/);
  });

  test("before it was launched, or before its orbit has come in", () => {
    expect(cantRideWhy(def("tiangong"), null, at("2020-01-01T00:00Z"), copenhagen)).toMatch(
      /^Tiangong wasn’t launched/
    );
    expect(cantRideWhy(def("iss"), null, at("2026-12-01T00:00Z"), copenhagen)).toMatch(/hasn’t come in yet/);
  });

  test("Webb: past the end of its planned path", () => {
    const path = pathOrbit({ segments: [{ start: at("2022-01-25T00:00Z"), step: 86400000, km: [1, 2, 3, 4, 5, 6] }] });
    expect(cantRideWhy(def("jwst"), path, at("2032-01-01T00:00Z"), copenhagen)).toMatch(
      /^Its planned path only runs to/
    );
    expect(cantRideWhy(def("jwst"), path, at("2022-01-25T12:00Z"), copenhagen)).toBeNull();
    // (Launched at 12:20, but Horizons' path only starts at 13:10.)
    const webb = pathOrbit({ segments: [{ start: at("2021-12-25T13:10Z"), step: 600000, km: [1, 2, 3, 4, 5, 6] }] });
    expect(cantRideWhy(def("jwst"), webb, at("2021-12-25T12:40Z"), copenhagen)).toMatch(
      /isn’t known until .*just after its launch/
    );
    expect(cantRideWhy(def("jwst"), webb, at("2021-12-25T12:00Z"), copenhagen)).toMatch(/wasn’t launched until/);
  });
});

describe("Venus's clouds, on the cards", () => {
  test("hide the sky in and under them, not above them or off Venus", () => {
    expect(cloudsHide("in")).toBe(true);
    expect(cloudsHide("below")).toBe(true);
    expect(cloudsHide("above")).toBe(false);
    expect(cloudsHide(null)).toBe(false);
  });

  test("hide nothing with Atmosphere turned off, which clears them away", () => {
    expect(cloudsHide("in", false)).toBe(false);
    expect(cloudsHide("below", false)).toBe(false);
  });
});

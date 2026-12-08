import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { buildDeepSky } from "../src/deepsky.js";
import { SPACECRAFT } from "../src/spacecraft.js";
import { fold, LAYER_GROUPS, searchMatches, searchRecords } from "../src/ui/panels.js";

// The deep-sky objects and the spacecraft as the search box has them (see main.js).
const objects = buildDeepSky(
  JSON.parse(readFileSync(new URL("../data/deepsky.json", import.meta.url), "utf8")),
  () => null
);
const records = searchRecords([
  { name: "Saturn" },
  { name: "Mars" },
  { name: "Meissa" },
  ...SPACECRAFT.map((d) => ({ name: d.name, aka: d.aka })),
  ...objects.map((o) => ({ name: o.name, aka: o.numbers })),
]);
const find = (typed) => searchMatches(records, fold(typed)).map((r) => r.name);

describe("the search box", () => {
  test("finds a name with a curly apostrophe typed with a straight one, or a curly one", () => {
    const named = searchRecords([{ name: "Becklin’s Star" }, { name: "St. John’s" }]);
    expect(searchMatches(named, fold("becklin's"))[0].name).toBe("Becklin’s Star");
    expect(searchMatches(named, fold("St. John’s"))[0].name).toBe("St. John’s");
  });

  test("a Messier number finds its own object first, not the others that start the same", () => {
    expect(find("M1")[0]).toBe("Crab Nebula");
    expect(find("m4")[0]).toBe("M4");
    expect(find("M13")[0]).toBe("Hercules Cluster");
    expect(find("M31")[0]).toBe("Andromeda Galaxy");
  });

  test("names, catalogue numbers and parts of names", () => {
    expect(find("ngc 224")[0]).toBe("Andromeda Galaxy");
    expect(find("pleia")).toEqual(["Pleiades", "Southern Pleiades"]);
    expect(find("sat")[0]).toBe("Saturn");
    expect(find("magellanic")).toEqual(["Large Magellanic Cloud", "Small Magellanic Cloud"]);
  });

  test("the spacecraft, by their full names and the short ones people use", () => {
    expect(find("ISS")[0]).toBe("International Space Station");
    expect(find("international space station")[0]).toBe("International Space Station");
    expect(find("space station")).toEqual(expect.arrayContaining(["International Space Station"]));
    expect(find("Hubble")[0]).toBe("Hubble Space Telescope");
    expect(find("HST")[0]).toBe("Hubble Space Telescope");
    expect(find("Tiangong")[0]).toBe("Tiangong");
    expect(find("CSS")[0]).toBe("Tiangong");
    expect(find("chinese space station")[0]).toBe("Tiangong");
    expect(find("JWST")[0]).toBe("James Webb Space Telescope");
    expect(find("Webb")[0]).toBe("James Webb Space Telescope");
  });

  test("at most eight", () => {
    expect(find("m").length).toBe(8);
  });
});

describe("the Atmosphere layer's hint", () => {
  const atmosphere = LAYER_GROUPS.flatMap((g) => g.items).find((i) => i.key === "atmosphere");

  test("on a world with clouds, says turning it off clears them too", () => {
    expect(atmosphere.hint("Earth", "Venus’s clouds")).toMatch(/Venus’s clouds/);
    expect(atmosphere.hint("Earth", "Titan’s haze")).toMatch(/Titan’s haze/);
  });

  test("elsewhere, just the black sky", () => {
    expect(atmosphere.hint("Moon", false)).toBe("Turn off to see a Moon-like black sky");
    expect(atmosphere.hint("Moon")).not.toMatch(/clouds/);
  });
});

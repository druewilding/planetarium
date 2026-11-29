import { describe, expect, it } from "vitest";

import { MERCURY_SITES, mercuryPlaceName, mercurySiteAt } from "../src/mercury.js";

describe("places on Mercury", () => {
  it("names a spot after the place it's at, near or in", () => {
    expect(mercuryPlaceName(-11.3363, -31.3203)).toBe("Kuiper");
    expect(mercuryPlaceName(54.4398, -149.8795)).toBe("MESSENGER");
    expect(mercuryPlaceName(31.65, 161.98)).toBe("In the Caloris Basin");
    expect(mercuryPlaceName(-54.7, -37.24)).toBe("Near Discovery Rupes");
    expect(mercuryPlaceName(0, 0)).toBe("0° N 0° E");
    expect(mercuryPlaceName(-40, -100)).toBe("40.00°S 100.00°W");
    expect(mercurySiteAt(-89.99, 0).site.id).toBe("south");
  });

  it("puts Hun Kal at 20° W, which sets where 0° is", () => {
    const hunKal = MERCURY_SITES.find((s) => s.id === "hunkal");
    expect(hunKal.lon).toBeCloseTo(-20, 1);
  });

  it("has a note for every site, and a longitude in range", () => {
    for (const s of MERCURY_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
    }
  });
});

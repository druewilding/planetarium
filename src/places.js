// The places on each world you can stand on besides the Earth, for its map and
// for naming where you are: its sites, its photo map, and the points where the
// Sun and the Earth are overhead.

import { A } from "./astro.js";
import { MOON_SITES, moonPlaceName, moonSiteAt, subEarthPoint, subSolarPoint } from "./lunar.js";
import { MERCURY_SITES, mercuryPlaceName, mercurySiteAt } from "./mercury.js";
import { latLonOf, WORLDS } from "./worlds.js";

/** Where the Sun is overhead on a world at an instant (from its centre), for day and night on its map. */
export function sunOverhead(world, ms) {
  if (world === "moon") return subSolarPoint(ms);
  const e = A.HelioVector(A.Body.Earth, A.MakeTime(new Date(ms)));
  const c = WORLDS[world].centre(ms);
  return latLonOf(world, { x: -(e.x + c.x), y: -(e.y + c.y), z: -(e.z + c.z) }, ms);
}

/** Where the Earth is overhead on a world (from its centre). */
export function earthOverhead(world, ms) {
  if (world === "moon") return subEarthPoint(ms);
  const c = WORLDS[world].centre(ms);
  return latLonOf(world, { x: -c.x, y: -c.y, z: -c.z }, ms);
}

const KINDS = {
  landing: "Landing",
  crater: "Crater",
  sea: "Sea",
  basin: "Basin",
  plain: "Plain",
  scarp: "Cliff",
  point: "",
};

/**
 * Per world: `sites`, `siteAt(lat, lon)` and `placeName(lat, lon)` (see
 * sites.js), its `map` (a photo map, 0° in the middle as the globe's), the
 * search box's hint, how to describe each site in the map's list, and the
 * points worth a dot of their own that move (where the Sun or Earth is
 * overhead).
 */
export const PLACES = {
  moon: {
    sites: MOON_SITES,
    siteAt: moonSiteAt,
    placeName: moonPlaceName,
    map: "textures/moon.jpg",
    search: "Search the Moon: Apollo 11, Tycho…",
    describe: (s) => (s.kind === "landing" ? `Landing · ${s.year}` : KINDS[s.kind]),
    overhead: [{ name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => subEarthPoint(ms) }],
  },
  mercury: {
    sites: MERCURY_SITES,
    siteAt: mercurySiteAt,
    placeName: mercuryPlaceName,
    map: "textures/mercury.jpg",
    search: "Search Mercury: Caloris, Kuiper…",
    describe: (s) => (s.kind === "landing" ? `Crashed · ${s.year}` : KINDS[s.kind]),
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("mercury", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("mercury", ms) },
    ],
  },
};

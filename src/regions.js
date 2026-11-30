// What's below a point on the Earth: which country (and continent), or which
// ocean or sea. From Natural Earth's outlines (data/regions.json, from
// tools/convert-regions.mjs): coarse, good to a few tens of kilometres, which
// is plenty for a spacecraft going over at 8 km a second.

let regions = null;
let loading = null;

/** Fetch the outlines once, the first time they're wanted. Resolves to them (or null, offline). */
export function loadRegions(url = "data/regions.json") {
  loading ??= fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => (regions = data))
    .catch(() => {
      loading = null; // (try again next time)
      return null;
    });
  return loading;
}

/** The outlines, once loaded (null until then: ask `loadRegions` for them). */
export const loadedRegions = () => regions;

/** Is (lon, lat) inside an odd number of `rings` (flat lists of longitudes and latitudes)? */
function inside(rings, lon, lat) {
  let odd = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const [xi, yi, xj, yj] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) odd = !odd;
    }
  }
  return odd;
}

/**
 * What's below latitude `lat`, longitude `lon` (degrees): { name, continent } for a
 * country ("France", "Europe"), { name, sea: true } for water ("the Pacific Ocean"),
 * or null if nothing's known (Natural Earth's seas leave a few gaps far out).
 */
export function regionAt(data, lat, lon) {
  if (!data) return null;
  lon = ((((lon + 180) % 360) + 360) % 360) - 180;
  for (const [name, continent, rings] of data.countries) {
    if (inside(rings, lon, lat)) return { name, continent };
  }
  for (const [name, rings] of data.seas) if (inside(rings, lon, lat)) return { name, sea: true };
  return null;
}

/** "France, in Europe", "Antarctica", "the Pacific Ocean": where `region` is, in a few words. */
export function regionText(region) {
  if (!region) return null;
  if (region.sea || !region.continent || region.continent === region.name) return capitalise(region.name);
  return `${capitalise(region.name)}, in ${region.continent}`;
}

const capitalise = (s) => s[0].toUpperCase() + s.slice(1);

const HEADINGS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
/** A compass bearing (degrees) as one of the eight ways: "north-east". */
export const headingWord = (deg) => HEADINGS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

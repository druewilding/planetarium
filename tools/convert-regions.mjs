// Converts Natural Earth's countries and seas into data/regions.json, for saying
// what a spacecraft is flying over.
// Usage: node tools/convert-regions.mjs <folder with ne_110m_admin_0_countries.geojson,
//   ne_50m_geography_marine_polys.geojson> data
// (from https://github.com/nvkelso/natural-earth-vector/tree/master/geojson)
//
// regions.json is { countries: [[name, continent, rings]], seas: [[name, rings]] },
// each ring a flat list of longitudes and latitudes (degrees, to 0.1°). A country's
// rings are its islands and its holes (Lesotho in South Africa) together: a point is
// in it when it's inside an odd number of them.

import fs from "node:fs";

const [, , src, out] = process.argv;
const rd = (f) => JSON.parse(fs.readFileSync(`${src}/${f}`, "utf8"));
const r = (v) => Math.round(v * 10) / 10;

/** Douglas–Peucker: drop points less than `tol` degrees off the line through their neighbours. */
function simplify(pts, tol) {
  if (pts.length < 5) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const len = Math.hypot(bx - ax, by - ay);
    let far = -1;
    let at = 0;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      // (From the line, or from the point when the ends meet, as a closed ring's do.)
      const d = len ? Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len : Math.hypot(px - ax, py - ay);
      if (d > far) [far, at] = [d, i];
    }
    if (far > tol) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

function rings(geometry, tol) {
  const polys = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polys
    .flat()
    .map((ring) => {
      const flat = [];
      let last = "";
      for (const [x, y] of simplify(ring, tol)) {
        const key = `${r(x)},${r(y)}`;
        if (key !== last) flat.push(r(x), r(y));
        last = key;
      }
      return flat;
    })
    .filter((ring) => ring.length >= 6);
}

// Short forms where Natural Earth's English name is a mouthful, or not the one people use.
const COUNTRY_NAMES = {
  "People's Republic of China": "China",
  "United States of America": "the United States",
  "Democratic Republic of the Congo": "the Democratic Republic of the Congo",
  "Republic of the Congo": "the Republic of the Congo",
  "The Gambia": "the Gambia",
  "The Bahamas": "the Bahamas",
  "French Southern and Antarctic Lands": "the French Southern and Antarctic Lands",
  "Falkland Islands": "the Falkland Islands",
  "Solomon Islands": "the Solomon Islands",
  "Turkish Republic of Northern Cyprus": "Northern Cyprus",
};
const THE = new Set([
  "United Kingdom",
  "Netherlands",
  "Philippines",
  "Central African Republic",
  "Czech Republic",
  "Dominican Republic",
  "United Arab Emirates",
  "Western Sahara",
]);
const curl = (s) => s.replace(/(\p{L})'(\p{L})/gu, "$1’$2");
const countryName = (p) => {
  const n = p.NAME_EN || p.NAME;
  return curl(COUNTRY_NAMES[n] ?? (THE.has(n) ? `the ${n}` : n));
};

const countries = rd("ne_110m_admin_0_countries.geojson").features.map((f) => [
  countryName(f.properties),
  f.properties.CONTINENT === "Seven seas (open ocean)" ? "" : f.properties.CONTINENT,
  rings(f.geometry, 0),
]);

// Seas: the oceans, and the seas, gulfs and bays in them (not rivers or reefs),
// simplified to about 20 km. They spill over onto the land, so the countries come
// first; and they overlap (the Ionian Sea is in the Mediterranean), so the smallest
// come first.
const KINDS = new Set(["ocean", "sea", "gulf", "bay", "channel", "strait", "sound"]);
const title = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : s);
const SEA_NAMES = { "Tikahtnu Inlet": "Cook Inlet" };
// (No "the" for a bay named after something: Hudson Bay, but the Bay of Bengal.)
const seaName = (n) => {
  const name = curl(title(SEA_NAMES[n] ?? n));
  return /^Río\b|\w Bay$/.test(name) ? name : `the ${name}`;
};
/** The area inside rings (square degrees: good enough to put them in order). */
const area = (list) =>
  list.reduce((sum, ring) => {
    let a = 0;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
      a += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
    return sum + Math.abs(a / 2);
  }, 0);
const seas = rd("ne_50m_geography_marine_polys.geojson")
  .features.filter((f) => KINDS.has(f.properties.featurecla) && f.properties.name !== "Inner Seas")
  .map((f) => [seaName(f.properties.name_en || f.properties.name), rings(f.geometry, 0.2)])
  .sort((a, b) => area(a[1]) - area(b[1]));

fs.writeFileSync(`${out}/regions.json`, JSON.stringify({ countries, seas }));
const points = (list) => list.reduce((n, x) => n + x.at(-1).reduce((m, ring) => m + ring.length / 2, 0), 0);
console.log(countries.length, "countries,", points(countries), "points;", seas.length, "seas,", points(seas), "points");

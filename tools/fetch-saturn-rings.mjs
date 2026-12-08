// Fetches the profile of Saturn's rings into data/saturn-rings.json: how thick they are
// (their normal optical depth) every 10 km out from Saturn's middle, from the inner edge
// of the C ring to just past the F ring.
//
// It's from the Cassini spacecraft's radio occultation of 3 May 2005 (Rev 7, egress, the
// X band at 3.6 cm, at 10 km resolution: Marouf and others, on NASA's Planetary Data
// System Ring-Moon Systems Node), when Cassini sent its radio signal through the rings
// to the Earth and the rings dimmed it. Where they're too thick for any of it to get
// through (much of the B ring) it's set to 5: opaque. The F ring, narrow and wandering,
// isn't in this profile: it's added as a strand 40 km wide.
//
// Usage: node tools/fetch-saturn-rings.mjs data
import { writeFileSync } from "node:fs";

const URL =
  "https://pds-rings.seti.org/holdings/volumes/CORSS_8xxx/CORSS_8001/data/Rev007/Rev007E/Rev007E_RSS_2005_123_X43_E/RSS_2005_123_X43_E_TAU_10KM.TAB";
const FROM = 74000;
const TO = 141000;
const STEP = 10;
const out = process.argv[2] ?? "data";

const text = await (await fetch(URL)).text();
// (Columns: radius, …, normal optical depth (7th), phase shift, the most it could measure (9th), ….)
const rows = text
  .trim()
  .split("\n")
  .map((l) => l.split(",").map(Number));
const n = Math.round((TO - FROM) / STEP);
const sum = new Float64Array(n);
const count = new Float64Array(n);
for (const r of rows) {
  const i = Math.floor((r[0] - FROM) / STEP);
  if (i < 0 || i >= n) continue;
  const tau = r[6] >= 0.98 * r[8] ? 5 : Math.max(0, r[6]);
  sum[i] += Math.min(tau, 5);
  count[i]++;
}
const F_RING_KM = 140221;
const tau = Array.from({ length: n }, (_, i) => {
  const r = FROM + (i + 0.5) * STEP;
  let t = count[i] ? sum[i] / count[i] : 0;
  t += 0.5 * Math.exp(-(((r - F_RING_KM) / 20) ** 2));
  return t < 0.003 ? 0 : Math.round(t * 1000);
});
writeFileSync(`${out}/saturn-rings.json`, JSON.stringify({ fromKm: FROM, stepKm: STEP, tauThousandths: tau }) + "\n");
console.log(`Wrote ${out}/saturn-rings.json (${n} samples)`);

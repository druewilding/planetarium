// Fetches where the James Webb Space Telescope is (and will be) from JPL's
// Horizons into data/jwst.json: its position from the Earth's centre (J2000, km,
// rounded to the km) at even steps, from launch to the end of its planned path.
// It flew past the Moon's distance in its first few days, so those are sampled
// more often; out at L2 it drifts so smoothly that a day apart is plenty.
// Horizons' path after the last tracking is a forecast: run this again now and
// then (a year or so) to swap the forecast for what it really did.
// Usage: node tools/fetch-jwst.mjs data

import fs from "node:fs";

const [, , out = "data"] = process.argv;

// [start, end, step]: Horizons' times (UT), and its step sizes.
const SEGMENTS = [
  ["2021-12-25 13:10", "2021-12-28 00:00", "10 m"],
  ["2021-12-28 00:00", "2022-01-25 00:00", "1 h"],
  ["2022-01-25 00:00", "2031-11-15 00:00", "1 d"],
];
const STEP_MS = { m: 60000, h: 3600000, d: 86400000 };

async function vectors(start, stop, step) {
  const params = new URLSearchParams({
    format: "text",
    COMMAND: "'-170'",
    OBJ_DATA: "NO",
    MAKE_EPHEM: "YES",
    EPHEM_TYPE: "VECTORS",
    CENTER: "'500@399'",
    REF_PLANE: "FRAME",
    TIME_TYPE: "UT",
    START_TIME: `'${start}'`,
    STOP_TIME: `'${stop}'`,
    STEP_SIZE: `'${step}'`,
    VEC_TABLE: "1",
    OUT_UNITS: "KM-S",
    CSV_FORMAT: "YES",
  });
  const text = await (await fetch(`https://ssd.jpl.nasa.gov/api/horizons.api?${params}`)).text();
  const body = text.split("$$SOE")[1]?.split("$$EOE")[0];
  if (!body) throw new Error(`No vectors from Horizons:\n${text.slice(-600)}`);
  return body
    .trim()
    .split("\n")
    .map((line) => line.split(",").map((s) => s.trim()))
    .map(([, , x, y, z]) => [x, y, z].map((v) => Math.round(Number(v))));
}

const segments = [];
for (const [start, stop, step] of SEGMENTS) {
  const rows = await vectors(start, stop, step);
  const [n, unit] = step.split(" ");
  segments.push({
    start: Date.parse(`${start.replace(" ", "T")}:00Z`),
    step: Number(n) * STEP_MS[unit],
    km: rows.flat(),
  });
  console.log(`${start} → ${stop}: ${rows.length} positions`);
}
const data = {
  source: "JPL Horizons, James Webb Space Telescope (-170): geocentric ICRF positions in km",
  fetched: new Date().toISOString().slice(0, 10),
  segments,
};
fs.writeFileSync(`${out}/jwst.json`, JSON.stringify(data));
console.log(`Wrote ${out}/jwst.json (${fs.statSync(`${out}/jwst.json`).size} bytes)`);

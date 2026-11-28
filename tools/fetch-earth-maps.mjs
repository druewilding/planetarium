// Fetches the whole-Earth maps, by day and by night, from NASA GIBS into
// textures/: 4096 × 2048, longitude and latitude evenly spaced (180° W at the
// left, the North Pole at the top), as the Earth's shader reads them. They're
// the same pictures as the sharp tiles shown close up (src/earthpatch.js), so
// the two blend: Blue Marble: Next Generation by day, and Black Marble (2016)
// by night.
// Usage: node tools/fetch-earth-maps.mjs textures

import fs from "node:fs";

const [, , out = "textures"] = process.argv;
const WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";
const MAPS = [
  ["earth-day.jpg", "BlueMarble_NextGeneration", null],
  ["earth-night.jpg", "VIIRS_Black_Marble", "2016-01-01"],
];

for (const [file, layer, time] of MAPS) {
  const params = new URLSearchParams({
    SERVICE: "WMS",
    REQUEST: "GetMap",
    VERSION: "1.3.0",
    LAYERS: layer,
    STYLES: "",
    CRS: "EPSG:4326",
    BBOX: "-90,-180,90,180", // (latitude first, in WMS 1.3.0's EPSG:4326)
    WIDTH: "4096",
    HEIGHT: "2048",
    FORMAT: "image/jpeg",
  });
  if (time) params.set("TIME", time);
  const res = await fetch(`${WMS}?${params}`);
  const type = res.headers.get("content-type");
  if (!res.ok || type !== "image/jpeg") throw new Error(`${layer}: ${res.status} ${type}\n${await res.text()}`);
  fs.writeFileSync(`${out}/${file}`, Buffer.from(await res.arrayBuffer()));
  console.log(`Wrote ${out}/${file} (${fs.statSync(`${out}/${file}`).size} bytes)`);
}

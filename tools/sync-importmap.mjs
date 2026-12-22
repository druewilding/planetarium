// The page loads three and astronomy-engine straight from a CDN, through the
// import map in index.html (and planets.html). They're also dev dependencies, so the tests run
// against the same code. This writes the versions in package.json into the
// import map, and into the service worker's list of files to keep offline, so
// they all stay in step after an update.
// Usage: npm run importmap

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** The import map in a page, as { name: url }. */
export function importMap(html) {
  const [, json] = html.match(/<script type="importmap">([\s\S]*?)<\/script>/) ?? [];
  if (!json) throw new Error("No import map in the page");
  return JSON.parse(json).imports;
}

/** The page with each CDN url pointing at the version in `versions`. */
export function syncImportMap(html, versions) {
  let synced = html;
  for (const [name, url] of Object.entries(importMap(html))) {
    if (!versions[name]) continue;
    const pinned = url.replace(new RegExp(`/${name}@[^/]+/`), `/${name}@${versions[name]}/`);
    synced = synced.replace(url, pinned);
  }
  return synced;
}

/** `text` with every CDN url for one of `names` pointing at the version in `versions`. */
export function syncVersions(text, names, versions) {
  let synced = text;
  for (const name of names) {
    if (versions[name])
      synced = synced.replaceAll(new RegExp(`/npm/${name}@[^/]+/`, "g"), `/npm/${name}@${versions[name]}/`);
  }
  return synced;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const worker = new URL("../sw.js", import.meta.url);
  const { devDependencies } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  let names = [];
  for (const file of ["index.html", "planets.html"]) {
    const page = new URL(`../${file}`, import.meta.url);
    const html = readFileSync(page, "utf8");
    const synced = syncImportMap(html, devDependencies);
    if (file === "index.html") names = Object.keys(importMap(synced));
    if (synced === html) {
      console.log(`The import map in ${file} already matches package.json`);
    } else {
      writeFileSync(page, synced);
      console.log(`Updated the import map in ${file}:`, importMap(synced));
    }
  }
  const sw = readFileSync(worker, "utf8");
  const swSynced = syncVersions(sw, names, devDependencies);
  if (swSynced !== sw) {
    writeFileSync(worker, swSynced);
    console.log("Updated the service worker's libraries");
  }
}

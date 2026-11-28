// The sharp patch of map under your view (see ../earthpatch.js), as textures:
// one by day and one by night, each 8 × 8 tiles drawn into a canvas. Where a
// tile hasn't come yet, the canvas is see-through and the shader shows the
// whole-Earth map there instead.

import * as THREE from "three";

import { nextPatch, PATCH_LAYERS, PATCH_TILES, patchTiles } from "../earthpatch.js";

const TILE = 256;
const AT_ONCE = 6; // tiles loading at the same time
const KEEP = 600; // tiles kept loaded
const RETRY_MS = 60_000; // before trying a tile that didn't come again
const UPLOAD_MS = 250; // the textures go to the graphics card at most this often

export function createEarthPatch(renderer) {
  const layers = Object.keys(PATCH_LAYERS).map((name) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TILE * PATCH_TILES;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.NoColorSpace;
    // (Where a tile hasn't come the canvas is see-through: premultiplied, so its
    // edges blend without a dark fringe. The shader divides it back out.)
    texture.premultiplyAlpha = true;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return { name, url: PATCH_LAYERS[name], ctx: canvas.getContext("2d"), texture };
  });
  let patch = null; // { z, x0, y0, n }: what the canvases hold
  let dirty = false;
  let uploadedAt = 0;
  const tiles = new Map(); // "layer/z/x/y" → { img, ok, failedAt }
  const queue = []; // keys waiting to load, most wanted first
  let loading = 0;

  const keyOf = (layer, z, x, y) => `${layer.name}/${z}/${x}/${y}`;

  function draw(layer, t, img) {
    layer.ctx.drawImage(img, t.col * TILE, t.row * TILE, TILE, TILE);
    dirty = true;
  }

  /** Is this tile part of the patch now? Then where. */
  function slotOf(z, x, y) {
    if (!patch || patch.z !== z) return null;
    const size = 2 ** z;
    const col = (((x - patch.x0) % size) + size) % size;
    const row = y - patch.y0;
    return col < patch.n && row >= 0 && row < patch.n ? { col, row } : null;
  }

  function pump() {
    while (loading < AT_ONCE && queue.length) {
      const { key, layer, z, x, y } = queue.shift();
      if (!slotOf(z, x, y) || tiles.get(key)?.ok) continue; // (not wanted any more, or already here)
      loading++;
      const img = new Image();
      img.crossOrigin = "anonymous";
      const entry = { img, ok: false, failedAt: 0 };
      tiles.set(key, entry);
      img.onload = () => {
        loading--;
        entry.ok = true;
        const at = slotOf(z, x, y);
        if (at) draw(layer, at, img);
        pump();
      };
      img.onerror = () => {
        loading--;
        entry.failedAt = performance.now();
        pump();
      };
      img.src = layer.url(z, x, y);
    }
    // (Forget the ones furthest back once there are too many.)
    if (tiles.size > KEEP)
      for (const [key, t] of tiles) {
        if (tiles.size <= KEEP * 0.8) break;
        const [, z, x, y] = key.split("/").map(Number);
        // (Ones that didn't come too: they'd only be asked for again anyway.)
        if ((t.ok || t.failedAt) && !slotOf(z, x, y)) tiles.delete(key);
      }
  }

  /** Show `next` (a patch, or null): redraw the canvases from the tiles there are, and ask for the rest. */
  function show(next) {
    patch = next;
    queue.length = 0;
    for (const layer of layers) layer.ctx.clearRect(0, 0, TILE * PATCH_TILES, TILE * PATCH_TILES);
    dirty = true;
    uploadedAt = 0; // (straight away: the shader's told where the patch is now, this frame)
    if (!patch) return;
    for (const layer of layers) fill(layer);
    pump();
  }

  /** Draw what there is of `layer` for the patch, and (if it's needed) ask for the rest. */
  function fill(layer) {
    const now = performance.now();
    for (const t of patchTiles(patch)) {
      const key = keyOf(layer, patch.z, t.x, t.y);
      const have = tiles.get(key);
      if (have?.ok) draw(layer, t, have.img);
      else if (need[layer.name] && (!have || (have.failedAt && now - have.failedAt > RETRY_MS)))
        queue.push({ key, layer, z: patch.z, x: t.x, y: t.y });
    }
  }
  // Which of the pictures the patch needs (see patchLayers): by day, not the city lights.
  let need = { day: true, night: true };

  return {
    day: layers[0].texture,
    night: layers[1].texture,
    /** The patch the textures hold (or null). */
    get current() {
      return patch;
    },
    /**
     * Follow the patch wanted now (see patchFor), fetching only the pictures
     * `needs` ({ day, night }, see patchLayers). True while the textures hold one.
     */
    update(want, needs = { day: true, night: true }) {
      const was = need;
      need = needs;
      const next = nextPatch(patch, want);
      if (next !== patch) show(next);
      else if (patch)
        for (const layer of layers)
          if (need[layer.name] && !was[layer.name]) {
            // (The line between day and night has come onto it: now the other one too.)
            fill(layer);
            pump();
          }
      const now = performance.now();
      if (dirty && now - uploadedAt > UPLOAD_MS) {
        for (const layer of layers) layer.texture.needsUpdate = true;
        dirty = false;
        uploadedAt = now;
      }
      return !!patch;
    },
  };
}

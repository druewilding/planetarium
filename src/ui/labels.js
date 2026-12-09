// DOM labels positioned over the canvas. Each frame the app submits a list of
// candidate labels; higher-priority labels claim screen space first and
// overlapping lower-priority ones are hidden, or, for the Sun's, the Moon's and the
// planets', moved round their point to make room (see placeLabels).
//
// Overlap is tested on the labels' real boxes (a coarse grid only finds the
// neighbours), so panning, which moves labels together, doesn't change which
// ones fit. Labels already showing get a small head start, so near-ties don't
// flicker as you turn.
//
// A label can carry `pick`, what tapping it chooses: `at()` finds the label under
// a point on its real box, so you can only tap the names you can see.

const CELL_W = 40;
const CELL_H = 16;
const LABEL_H = 14;
const STICKY = 3; // priority bonus for a label that was shown last frame

export function createLabels(container) {
  const elements = new Map(); // key → { el, text, cls }
  let width = 0;
  let height = 0;

  function resize(w, h) {
    width = w;
    height = h;
  }

  /**
   * items: [{ key, text, dir (world Vector3 unit), cls, priority, offset: [dx, dy], always, crowd, pick, opacity (0…1, 1 if left out) }]
   */
  /** project(dir) → normalised device coords {x, y}, or null when not drawn. */
  let shown = new Set();

  let corner = new Map(); // key → which of its places it took last frame

  function render(items, project) {
    const placed = placeLabels(items, project, width, height, shown, corner);
    const used = new Set();
    corner = new Map();
    for (const { it, x, y, at } of placed) {
      corner.set(it.key, at);
      let rec = elements.get(it.key);
      if (!rec) {
        const el = document.createElement("div");
        container.appendChild(el);
        rec = { el, text: null, cls: null, pick: null, opacity: 1 };
        elements.set(it.key, rec);
      }
      if (rec.text !== it.text) {
        rec.el.textContent = it.text;
        rec.text = it.text;
      }
      const cls = `label ${it.cls || ""}`;
      if (rec.cls !== cls) {
        rec.el.className = cls;
        rec.cls = cls;
      }
      const opacity = it.opacity ?? 1;
      if (rec.opacity !== opacity) {
        rec.el.style.opacity = opacity < 1 ? opacity.toFixed(2) : "";
        rec.opacity = opacity;
      }
      rec.el.style.transform = `translate(${x.toFixed(1)}px, ${(y - 7).toFixed(1)}px)`;
      rec.el.style.display = "";
      rec.pick = it.pick ?? null;
      used.add(it.key);
    }
    for (const [key, rec] of elements) {
      if (!used.has(key) && rec.el.style.display !== "none") rec.el.style.display = "none";
    }
    shown = used;
  }

  /**
   * What tapping (x, y) on the canvas chooses: the `pick` of the shown label whose
   * box (with `pad` px to spare, for fingers) holds that point, the nearest if
   * several do. Null if none.
   */
  function at(x, y, pad = 4) {
    const origin = container.getBoundingClientRect();
    let best = null;
    let bestD = Infinity;
    for (const key of shown) {
      const rec = elements.get(key);
      if (!rec?.pick) continue;
      const r = rec.el.getBoundingClientRect();
      const [l, t] = [r.left - origin.left, r.top - origin.top];
      if (x < l - pad || x > l + r.width + pad || y < t - pad || y > t + r.height + pad) continue;
      const d = Math.hypot(x - (l + r.width / 2), y - (t + r.height / 2));
      if (d < bestD) [bestD, best] = [d, rec.pick];
    }
    return best;
  }

  return { render, resize, at };
}

/**
 * Where each label goes, highest priority first, as [{ it, x, y (its left and middle, in
 * px), at (which of its places) }]. One that would overlap a name already placed is left
 * out, except: a `crowd` one (the Sun, the Moon, the planets) tries the other corners round
 * its point, then a row or two further out above and below, and is left out only with
 * none free (from Pluto, every planet from Mercury to Jupiter is within 9° of the Sun),
 * till you zoom in; and an `always` one (the Sun, the compass, you, home, the place
 * you've chosen) is drawn at its own place anyway if there's nowhere free. `shown` (keys
 * shown last frame) gives a small head start, and `last` (key → place taken last frame) is
 * tried first, so names don't hop about as you turn.
 */
export function placeLabels(items, project, width, height, shown = new Set(), last = new Map()) {
  const rank = (it) => it.priority + (shown.has(it.key) ? STICKY : 0);
  const sorted = [...items].sort((a, b) => rank(b) - rank(a));
  const occupied = new Map(); // cell → boxes touching it
  const out = [];
  const cellsOf = (box) => {
    const cells = [];
    for (let cx = Math.floor(box[0] / CELL_W); cx <= Math.floor(box[2] / CELL_W); cx++) {
      for (let cy = Math.floor(box[1] / CELL_H); cy <= Math.floor(box[3] / CELL_H); cy++) cells.push(`${cx},${cy}`);
    }
    return cells;
  };
  const blocked = (box, cells) => {
    const hits = (b) => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3];
    return cells.some((k) => occupied.get(k)?.some(hits));
  };
  for (const it of sorted) {
    if (it.opacity === 0) continue; // (faded right out: not there to tap either)
    const p = project(it.dir);
    if (!p) continue;
    const px = (p.x * 0.5 + 0.5) * width;
    const py = (-p.y * 0.5 + 0.5) * height;
    const [dx, dy] = it.offset ?? [8, -8];
    const w = it.width ?? it.text.length * 7 + 4;
    // (Its own place; the other corners, mirrored; then further out, a row at a time.)
    const left = -dx - w;
    const places = [[dx, dy]];
    if (it.crowd) {
      places.push([dx, -dy], [left, dy], [left, -dy]);
      for (let k = 1; k <= 2; k++) {
        const out = Math.abs(dy) + k * LABEL_H;
        places.push([dx, -out], [dx, out], [left, -out], [left, out]);
      }
    }
    const order = last.has(it.key) && last.get(it.key) < places.length ? [last.get(it.key)] : [];
    for (let i = 0; i < places.length; i++) if (i !== order[0]) order.push(i);
    let chosen = null;
    for (const i of order) {
      const x = px + places[i][0];
      const y = py + places[i][1];
      if (x < -50 || x > width + 10 || y < -10 || y > height + 10) continue;
      const box = [x, y - LABEL_H / 2, x + w, y + LABEL_H / 2];
      const cells = cellsOf(box);
      if (!blocked(box, cells)) {
        chosen = { x, y, at: i, box, cells };
        break;
      }
    }
    // (An `always` one with nowhere free goes at its own place anyway, over whatever's there.)
    if (!chosen && it.always) {
      const [x, y] = [px + dx, py + dy];
      if (x < -50 || x > width + 10 || y < -10 || y > height + 10) continue;
      const box = [x, y - LABEL_H / 2, x + w, y + LABEL_H / 2];
      chosen = { x, y, at: 0, box, cells: cellsOf(box) };
    }
    if (!chosen) continue;
    if (!it.noCollide) {
      for (const k of chosen.cells) {
        if (occupied.has(k)) occupied.get(k).push(chosen.box);
        else occupied.set(k, [chosen.box]);
      }
    }
    out.push({ it, x: chosen.x, y: chosen.y, at: chosen.at });
  }
  return out;
}

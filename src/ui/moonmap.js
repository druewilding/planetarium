// The map of the Moon: where you choose a place to stand while you're there.
// The near side (always facing the Earth) is in the middle, the far side at the
// edges, with day and night as they are right now, where the Earth is straight
// overhead, and the places worth knowing: the landings, the big craters, the
// dark seas and the poles.

import { D2R } from "../astro.js";
import { MOON_SITES, moonPlaceName, subEarthPoint, subSolarPoint } from "../lunar.js";

const GROUPS = [
  ["Landings", "landing"],
  ["Craters", "crater"],
  ["Seas", "sea"],
  ["Basins", "basin"],
  ["The middle and the poles", "point"],
];

export function createMoonMap({ getTime, getSpot, onChoose, onHome }) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("moon-dialog");
  const canvas = $("moon-map");
  const ctx = canvas.getContext("2d");
  const shade = document.createElement("canvas");
  shade.width = 360;
  shade.height = 180;
  const shadeCtx = shade.getContext("2d");
  const image = new Image();
  image.src = "textures/moon.jpg";
  image.onload = () => draw();
  let W = 0;
  let H = 0;
  let dpr = 1;
  let pointer = null;

  const toX = (lon) => ((lon + 180) / 360) * W;
  const toY = (lat) => ((90 - lat) / 180) * H;
  // (Poles a touch off 90°, where east and west would be lost.)
  const at = (s) => ({ lat: Math.max(-89.99, Math.min(89.99, s.lat)), lon: s.lon, name: s.name });

  /** Night, where the Sun's below the horizon: with no air, there's no twilight, just a soft edge. */
  function drawShade(ms) {
    const sub = subSolarPoint(ms);
    const sl = sub.lat * D2R;
    const img = shadeCtx.createImageData(shade.width, shade.height);
    for (let y = 0; y < shade.height; y++) {
      const lat = (90 - (y + 0.5)) * D2R;
      for (let x = 0; x < shade.width; x++) {
        const lon = (x + 0.5 - 180) * D2R;
        const sinAlt = Math.sin(lat) * Math.sin(sl) + Math.cos(lat) * Math.cos(sl) * Math.cos(lon - sub.lon * D2R);
        const alt = Math.asin(sinAlt) / D2R;
        const night = Math.min(1, Math.max(0, (0.5 - alt) / 1.5));
        const i = (y * shade.width + x) * 4;
        img.data[i] = 0;
        img.data[i + 1] = 2;
        img.data[i + 2] = 10;
        img.data[i + 3] = night * 185;
      }
    }
    shadeCtx.putImageData(img, 0, 0);
  }

  /** Each place's marker on the map, and whether there's room for its name. */
  function markers() {
    return MOON_SITES.map((s) => ({ s, x: toX(s.lon), y: toY(s.lat) }));
  }

  function nearest(x, y, reach) {
    let best = null;
    let bd = reach * reach;
    for (const m of markers()) {
      if (m.s.kind === "sea" || m.s.kind === "basin") continue; // (those are areas: tap anywhere in them)
      const d = (m.x - x) ** 2 + (m.y - y) ** 2;
      if (d < bd) [bd, best] = [d, m];
    }
    return best;
  }

  function draw() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, W, H);
    if (image.complete && image.naturalWidth) ctx.drawImage(image, 0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(shade, 0, 0, W, H);

    // The edge of the side you can see from the Earth (90° from its middle).
    ctx.strokeStyle = "rgba(140, 190, 255, 0.35)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    for (const lon of [-90, 90]) {
      ctx.beginPath();
      ctx.moveTo(toX(lon), 0);
      ctx.lineTo(toX(lon), H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    const taken = [];
    const fits = (x, y, w, h) => {
      if (x < 0 || x + w > W || y < 0 || y + h > H) return false;
      if (taken.some((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y)) return false;
      taken.push({ x, y, w, h });
      return true;
    };
    const label = (text, x, y, font, colour) => {
      ctx.font = font;
      const w = ctx.measureText(text).width;
      if (!fits(x - 1, y - 7, w + 2, 14)) return;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = colour;
      ctx.fillText(text, x, y);
    };
    ctx.textBaseline = "middle";
    const order = { point: 0, landing: 1, crater: 2, sea: 3, basin: 4 };
    const list = markers().sort((a, b) => order[a.s.kind] - order[b.s.kind]);
    const small = W < 500;
    const hovered = pointer && nearest(pointer.x, pointer.y, 14);

    // Where you are, and where the Earth is overhead.
    const spot = getSpot();
    const earth = subEarthPoint(getTime());
    const ex = toX(earth.lon);
    const ey = toY(earth.lat);
    ctx.fillStyle = "#6fb4ff";
    ctx.beginPath();
    ctx.arc(ex, ey, 5, 0, Math.PI * 2);
    ctx.fill();
    label("Earth overhead", ex + 8, ey + 1, "11px system-ui, sans-serif", "#9fd0ff");
    if (spot) {
      const x = toX(spot.lon);
      const y = toY(spot.lat);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ff6b5a";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      taken.push({ x: x - 10, y: y - 10, w: 20, h: 20 });
    }

    for (const m of list) {
      const { s, x, y } = m;
      const hot = hovered === m;
      if (s.kind === "landing") {
        ctx.fillStyle = hot ? "#fff" : "#ffd27a";
        ctx.beginPath();
        ctx.arc(x, y, hot ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();
        if (!small || hot) label(s.name, x + 6, y, "11px system-ui, sans-serif", "#ffe2a8");
      } else if (s.kind === "crater") {
        const r = Math.max(3, ((s.km / 10917) * W) / 2); // (the Moon is 10,917 km round)
        ctx.strokeStyle = hot ? "#fff" : "rgba(255,255,255,0.7)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
        if (!small || hot) label(s.name, x + r + 4, y, "11px system-ui, sans-serif", "#e8e8e8");
      } else if (s.kind === "point") {
        ctx.strokeStyle = "#9fd0ff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const yy = Math.max(5, Math.min(H - 5, y));
        ctx.moveTo(x - 5, yy);
        ctx.lineTo(x + 5, yy);
        ctx.moveTo(x, yy - 5);
        ctx.lineTo(x, yy + 5);
        ctx.stroke();
        if (s.id === "middle") label("0° N 0° E", x + 7, yy + 9, "11px system-ui, sans-serif", "#cfe6ff");
      } else if (!small) {
        ctx.font = "italic 12px Georgia, serif";
        const w = ctx.measureText(s.name).width;
        label(s.name, x - w / 2, y, "italic 12px Georgia, serif", "rgba(255, 240, 220, 0.8)");
      }
    }
  }

  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = canvas.clientWidth;
    H = W / 2;
    if (!W) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    draw();
  }
  new ResizeObserver(resize).observe(canvas);

  // The places as buttons too, by kind: easier to hit on a phone, and to find by name.
  const list = $("moon-places");
  for (const [title, kind] of GROUPS) {
    const sites = MOON_SITES.filter((s) => s.kind === kind);
    const group = document.createElement("section");
    const h = document.createElement("h3");
    h.textContent = title;
    const row = document.createElement("div");
    for (const s of sites) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip small";
      b.textContent = s.name;
      b.dataset.id = s.id;
      if (s.note) b.title = s.note;
      b.addEventListener("click", () => choose(at(s)));
      row.append(b);
    }
    group.append(h, row);
    list.append(group);
  }

  function choose(place) {
    onChoose(place);
    dialog.close();
  }

  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  canvas.addEventListener("click", (e) => {
    const p = local(e);
    const m = nearest(p.x, p.y, 16);
    if (m) return choose(at(m.s));
    const lat = 90 - (p.y / H) * 180;
    const lon = (p.x / W) * 360 - 180;
    choose(at({ lat, lon, name: moonPlaceName(lat, lon) }));
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointer = local(e);
    draw();
  });
  canvas.addEventListener("pointerleave", () => {
    pointer = null;
    draw();
  });

  $("moon-home").addEventListener("click", () => {
    dialog.close();
    onHome();
  });

  function open() {
    drawShade(getTime());
    const spot = getSpot();
    for (const b of list.querySelectorAll("button"))
      b.setAttribute("aria-current", String(spot && moonPlaceName(spot.lat, spot.lon) === b.textContent));
    dialog.showModal();
    resize();
  }

  return { open };
}

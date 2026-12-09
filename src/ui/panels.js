// Layers panel (toggles, remembered per browser) and the object search box.

import { ORBIT_COLORS } from "../scene/orbits.js";
import { OVERLAY_COLORS } from "../scene/overlays.js";
import { VERSION } from "../version.js";

// Some layers only make sense standing on the ground, and some only up in space
// (`where`); the panel shows the ones for where you are.

export const LAYER_GROUPS = [
  {
    title: "Sky",
    items: [
      { key: "milkyWay", label: "Milky Way", hint: "Shows up on dark, moonless nights, or with the Sun dimmed" },
      {
        key: "deepSky",
        label: "Clusters, nebulae & galaxies",
        hint: "Faint smudges that show on dark nights, and more of them zoomed in, as through binoculars or a telescope",
      },
      {
        key: "spacecraft",
        label: "Satellites",
        hint: "The International Space Station, Tiangong and the Hubble and Webb telescopes. The orbits need a connection the first time",
      },
      // (None on the Moon: there's nothing to turn off. On Venus and Jupiter, it's the clouds too.)
      {
        key: "atmosphere",
        where: ["ground", "space", "air"],
        label: "Atmosphere",
        hint: (_other, clouded) =>
          clouded
            ? `Turn off to clear away the air and ${clouded}: a Moon-like black sky, and the stars`
            : "Turn off to see a Moon-like black sky",
      },
      {
        key: "ground",
        where: ["ground", "moon"],
        label: "Solid ground",
        hint: "Turn off to see through the earth: the sky below is always dark, with the hills outlined",
      },
      {
        key: "terrain",
        where: "ground",
        label: "Hills & mountains",
        hint: "The real skyline around you, from elevation maps (Terrain Tiles: SRTM, EU-DEM, Kartverket and others). Needs a connection",
      },
      {
        key: "lightPollution",
        where: "ground",
        label: "Light pollution",
        hint: "The glow of towns and cities on the night sky, from NASA’s Black Marble map of the Earth at night. Turn off for the sky as it would be with no lights. Needs a connection",
      },
      { key: "refraction", where: "ground", label: "Refraction near horizon" },
      // (Named for what hangs big in your sky, besides the Sun: the Moon on the Earth,
      // the Earth on the Moon, nothing on Mercury, Phobos and Deimos on Mars, and on a
      // moon, its planet's other moons. See `companion`, `moons` and `orbits` in worlds.js.)
      {
        key: "bigBodies",
        label: (other) => (other ? `Enlarge Sun & ${other}` : "Enlarge the Sun"),
        // (From Phobos or Io, its planet stays true to size: `huge`. Enlarged as much as the
        // Sun, from Phobos Mars would fill the sky, a blur, hiding the Sun and stars beside it.)
        hint: (other, clouded, huge) => {
          const many = other?.endsWith("moons");
          const enlarged = other
            ? `Zoomed out, ${many ? "true-size moons are specks" : `a true-size ${other} is a speck`} on a screen. Zoom in to see ${many ? "their" : "its"} real size. Enlarged, ${many ? "they" : "it"} can look as if ${many ? "they’re" : "it’s"} covering the Sun when ${many ? "they" : "it"} only pass${many ? "" : "es"} close by`
            : "Zoomed out, a true-size Sun looks smaller on a screen than it feels in the sky. Zoom in to see its real size";
          return huge
            ? `${enlarged}. ${huge} stays true to size: it feels even bigger than it looks here, but enlarged it would fill the sky and hide the Sun and stars beside it. Zoom in until the view is about 25° tall to feel its size: then it overflows the screen, as it would fill your sight`
            : enlarged;
        },
      },
    ],
  },
  {
    title: "Labels",
    items: [
      { key: "planetLabels", label: "Sun, Moon & planets" },
      { key: "starNames", label: "Star names" },
      { key: "deepSkyNames", label: "Clusters, nebulae & galaxies", color: "#f4bfd0" },
      { key: "constellationNames", label: "Constellation names" },
      {
        key: "peakNames",
        where: "ground",
        label: "Mountain names",
        color: "#8fe39a",
        hint: "Named peaks you can see from here. Names © OpenStreetMap contributors",
      },
      {
        key: "placeNames",
        where: "ground",
        label: "Places & landmarks",
        color: "#dcc2ff",
        hint: "Towns, villages, lighthouses, observatories, towers and masts you can see from here. © OpenStreetMap contributors",
      },
      { key: "compass", where: ["ground", "moon"], label: "Horizon & compass", color: OVERLAY_COLORS.horizon },
      {
        key: "spot",
        where: ["space", "moon"],
        label: "Where you came from",
        color: "var(--accent)",
        hint: "Your place on the world below you, and from the Moon, your place back home on the Earth",
      },
      { key: "monthMarks", where: "space", label: "Months along the Earth’s orbit", color: ORBIT_COLORS.earth },
    ],
  },
  {
    title: "Lines",
    items: [
      { key: "constellations", label: "Constellation figures", color: OVERLAY_COLORS.constellations },
      {
        key: "sunPath",
        where: ["ground", "moon"],
        // (Off the Earth, a day lasts weeks or months: the path covers a whole one, with dates.)
        label: (other, place) => (place === "moon" ? "Sun’s path through a day here" : "Sun’s path today"),
        color: OVERLAY_COLORS.sunPath,
      },
      { key: "seasonPaths", where: "ground", label: "Solstice & equinox paths", color: OVERLAY_COLORS.juneSolstice },
      { key: "moonPath", where: "ground", label: "Moon’s path (±12 h)", color: OVERLAY_COLORS.moonPath },
      {
        key: "planetOrbits",
        where: "space",
        label: "Planets’ orbits round the Sun",
        color: ORBIT_COLORS.Mars,
        hint: "The Earth’s too",
      },
      {
        key: "moonOrbits",
        label: "Moons’ orbits round their planets",
        color: ORBIT_COLORS.Jupiter,
        hint: "Zoom in close to a planet to see them, or go up above it or one of its moons. Up in space, the Moon’s round the Earth too",
      },
      { key: "ecliptic", label: "Ecliptic (planets’ highway)", color: OVERLAY_COLORS.ecliptic },
      { key: "equator", label: "Celestial equator", color: OVERLAY_COLORS.equator },
      {
        key: "altAzGrid",
        where: ["ground", "moon"],
        label: "Altitude / azimuth grid",
        color: OVERLAY_COLORS.altAzGrid,
      },
      { key: "eqGrid", label: "RA / Dec grid", color: OVERLAY_COLORS.eqGrid },
    ],
  },
];

export const DEFAULT_LAYERS = {
  milkyWay: true,
  deepSky: true,
  spacecraft: true,
  atmosphere: true,
  ground: true,
  terrain: true,
  lightPollution: true,
  refraction: true,
  bigBodies: true,
  planetLabels: true,
  starNames: true,
  deepSkyNames: true,
  constellationNames: true,
  peakNames: true,
  placeNames: true,
  compass: true,
  constellations: true,
  sunPath: true,
  seasonPaths: false,
  moonPath: false,
  spot: true,
  monthMarks: true,
  planetOrbits: true,
  moonOrbits: true,
  ecliptic: false,
  equator: false,
  altAzGrid: false,
  eqGrid: false,
};

const STORAGE_KEY = "planetarium.layers.v1";

function loadLayers() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...DEFAULT_LAYERS, ...saved };
  } catch {
    return { ...DEFAULT_LAYERS };
  }
}

export function createLayersPanel({ onChange }) {
  const layers = loadLayers();
  const panel = document.getElementById("layers");
  const content = document.getElementById("layers-content");
  const rows = []; // { where, el }, to show the ones for where you are
  for (const group of LAYER_GROUPS) {
    const h = document.createElement("h3");
    h.textContent = group.title;
    content.appendChild(h);
    for (const item of group.items) {
      const label = document.createElement("label");
      label.className = "toggle";
      rows.push({ where: item.where, el: label, item });
      if (item.hint) label.title = typeof item.hint === "function" ? item.hint("Moon") : item.hint;
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = layers[item.key];
      input.addEventListener("change", () => {
        layers[item.key] = input.checked;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(layers));
        } catch {
          /* storage unavailable */
        }
        onChange(layers);
      });
      const span = document.createElement("span");
      span.textContent = typeof item.label === "function" ? item.label("Moon", "ground") : item.label;
      label.append(input, span);
      if (item.color) {
        const sw = document.createElement("i");
        sw.className = "swatch";
        sw.style.background = item.color;
        label.appendChild(sw);
      }
      content.appendChild(label);
    }
  }

  // Which version this is, linking to what's new in it.
  const version = document.createElement("p");
  version.className = "version";
  const notes = document.createElement("a");
  notes.href = `https://github.com/druewilding/planetarium/releases/tag/v${VERSION}`;
  notes.target = "_blank";
  notes.rel = "noopener";
  notes.title = "What’s new in this version";
  notes.textContent = `Planetarium ${VERSION}`;
  version.appendChild(notes);
  document.getElementById("layers-foot").appendChild(version);

  const btn = document.getElementById("layers-btn");
  const toggle = (open = panel.hidden) => {
    panel.hidden = !open;
    btn.setAttribute("aria-pressed", String(open));
  };
  btn.addEventListener("click", () => toggle());
  panel.querySelector("[data-close]").addEventListener("click", () => toggle(false));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) toggle(false);
  });

  /** Show the layers for standing on the ground ("ground") or being up in space ("space"). */
  /**
   * Which layers apply where you are: "ground" (on the Earth), "moon" (standing on the
   * Moon, or another world with no air) or "space". `other` is what hangs big in your sky
   * besides the Sun (the Moon, or the Earth; none on Mercury), or false with nothing worth
   * enlarging, not even the Sun (Pluto, Charon): the switch is hidden.
   */
  /**
   * `air`: on a world with air ("air" rows show there, on the ground too); `clouded`:
   * on one wrapped in clouds, what they are (“Venus’s clouds”, “Titan’s haze”), for the hints that say what turning a layer off clears.
   */
  /** `huge`: a body huge in the sky that's never enlarged (Mars, from Phobos), or null. */
  function setPlace(place, other = "Moon", air = place === "ground", clouded = false, huge = null) {
    const here = air ? [place, "air"] : [place];
    for (const r of rows) {
      r.el.hidden =
        (!!r.where && ![r.where].flat().some((w) => here.includes(w))) ||
        (r.item.key === "bigBodies" && other === false);
      if (typeof r.item.label === "function")
        r.el.querySelector("span").textContent = r.item.label(other || null, place);
      if (typeof r.item.hint === "function") r.el.title = r.item.hint(other || null, clouded, huge);
    }
    panel.querySelector("h2").textContent = place === "space" ? "Layers in space" : "Layers";
  }
  setPlace("ground");

  onChange(layers);
  return { layers, setPlace };
}

// (Accents off, and either apostrophe: "st john's" finds St. John’s.)
export const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/’/g, "'").toLowerCase();

/** What the search box looks through: each item, with the names it can be found by folded for matching. */
export function searchRecords(items) {
  return items.map((it) => ({
    ...it,
    key: fold([it.name, ...(it.aka ?? [])].join(" ")),
    names: [it.name, ...(it.aka ?? [])].map(fold), // each of them whole, for an exact match
  }));
}

/**
 * The best few matches for what's typed (q, already folded): exactly what you typed first
 * ("M1" is the Crab Nebula, not M10 to M19), then names starting with it, then any with it
 * somewhere inside.
 */
export function searchMatches(records, q, limit = 8) {
  const exact = records.filter((r) => r.names.includes(q));
  const starts = records.filter(
    (r) => !exact.includes(r) && (r.key.startsWith(q) || r.key.split(/\s+/).some((w) => w.startsWith(q)))
  );
  const contains = records.filter((r) => !exact.includes(r) && !starts.includes(r) && r.key.includes(q));
  return [...exact, ...starts, ...contains].slice(0, limit);
}

/** items: [{ name, aka (other names it can be found by), kind, select() }] */
export function createSearch(items) {
  const input = document.getElementById("search");
  const list = document.getElementById("search-results");
  const records = searchRecords(items);
  let matches = [];
  let active = 0;

  function render() {
    list.replaceChildren(
      ...matches.map((m, i) => {
        const li = document.createElement("li");
        li.setAttribute("aria-selected", String(i === active));
        const a = document.createElement("span");
        a.textContent = m.name;
        const b = document.createElement("small");
        b.textContent = m.kind;
        li.append(a, b);
        li.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          choose(m);
        });
        return li;
      })
    );
    list.hidden = matches.length === 0;
  }

  function choose(m) {
    m.select();
    input.value = "";
    matches = [];
    render();
    input.blur();
  }

  input.addEventListener("input", () => {
    const q = fold(input.value.trim());
    if (!q) matches = [];
    else {
      matches = searchMatches(
        records.filter((r) => !r.shown || r.shown()),
        q
      );
    }
    active = 0;
    render();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!matches.length) return;
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
      render();
    } else if (e.key === "Enter" && matches[active]) {
      e.preventDefault();
      choose(matches[active]);
    } else if (e.key === "Escape") {
      input.value = "";
      matches = [];
      render();
      input.blur();
    }
  });
  // Cmd-K, from anywhere: straight to the box. (Ctrl-K off a Mac, but not while typing
  // somewhere else; and never on a Mac, where Ctrl-K deletes to the end of the line.)
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  window.addEventListener("keydown", (e) => {
    const typing = e.target !== input && e.target.closest?.("input, textarea, select, [contenteditable]");
    const command = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey && !typing;
    if (command && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      input.focus();
      input.select();
    }
  });
  input.addEventListener("blur", () => setTimeout(() => (list.hidden = true), 150));
  input.addEventListener("focus", () => render());
}

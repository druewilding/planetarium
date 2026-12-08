// Standing on Enceladus, the second of Saturn's seven big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names, as
// east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side that always
// faces Saturn. `km` is how big a place is across.
//
// Enceladus is a ball of ice 500 km across, the whitest thing in the Solar System, over
// an ocean that sprays out of cracks round its south pole. Its craters, grooved bands
// (sulci), smooth plains (planitiae) and cracks (fossae) are named after people and
// places in the Thousand and One Nights.

import { ENCELADUS_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Saturn's middle it goes round (km), its pull
 * at the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const ENCELADUS_FACTS = { size: [504], orbitKm: 237950, gravity: 0.0115, escapeMs: 239 };

/**
 * `kind`: crater, sulcus (a band of ridges and grooves), stripe (one of the four "tiger
 * stripes" round the south pole that the jets come out of: long and narrow, like a chain
 * of craters, see siteAt), plain, or point.
 */
export const ENCELADUS_SITES = [
  {
    id: "subsaturn",
    name: "Under Saturn",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Saturn, where Saturn hangs straight overhead, 29° across: nearly sixty times as wide as the full Moon from home. It never moves from there. Its rings are edge on, a thin bright line across it, and their shadow lies across its clouds.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Saturn: from here Saturn is never seen, and it never covers the Sun.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Enceladus’s north pole, in old ground crowded with craters, softened by the snow that falls on it. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Enceladus’s south pole, among the tiger stripes, the youngest ground on Enceladus, with hardly a crater on it. Here the ice is only a few kilometres thick over the ocean, and warm: Cassini found heat pouring out of the stripes. Saturn sits on the horizon here, half of it hidden, and never sets. Look towards the Sun, and the jets glow above you, lit from behind; with the Sun at your back, they all but vanish.",
  },
  {
    id: "baghdad",
    name: "Baghdad Sulcus",
    kind: "stripe",
    lat: -86.91,
    lon: 129.46,
    km: 176,
    note: "One of the four “tiger stripes”, cracks 130 to 180 km long and half a kilometre deep, lined with ridges. Along them, about a hundred jets of water vapour and grains of ice spray out from the ocean under the ice, hundreds of kilometres up into space: some falls back as snow, and the rest makes Saturn’s faint, wide E ring. Cassini found them in 2005, and in 2008 and 2015 flew through them, tasting salt, sand-like grains of rock and hydrogen: signs of warm water working on rock on the ocean’s floor, as at the hot springs on the Earth’s sea floor, where life thrives. The stripes are named after cities in the Thousand and One Nights.",
  },
  {
    id: "damascus",
    name: "Damascus Sulcus",
    kind: "stripe",
    lat: -80.59,
    lon: 74.13,
    km: 125,
    note: "One of the four tiger stripes, cracks in the ice round the south pole that spray jets of water vapour and ice out from the ocean below. The jets are strongest when Enceladus is furthest from Saturn, as Saturn’s pull squeezes it less and the cracks open wider.",
  },
  {
    id: "cairo",
    name: "Cairo Sulcus",
    kind: "stripe",
    lat: -81.62,
    lon: -154.48,
    km: 165,
    note: "One of the four tiger stripes, cracks in the ice round the south pole that spray jets of water vapour and ice out from the ocean below. Snow from the jets lies tens of metres deep around them.",
  },
  {
    id: "alexandria",
    name: "Alexandria Sulcus",
    kind: "stripe",
    lat: -75.63,
    lon: -137.56,
    km: 111,
    note: "The outermost of the four tiger stripes, cracks in the ice round the south pole that spray jets of water vapour and ice out from the ocean below.",
  },
  {
    id: "samarkand",
    name: "Samarkand Sulci",
    kind: "sulcus",
    lat: 30,
    lon: 32.5,
    km: 360,
    note: "A broad band of ridges and grooves, where the ice was pulled and pushed about long after the craters round it were made: Enceladus has been squeezed and warmed by Saturn’s pull for a long time.",
  },
  {
    id: "sarandib",
    name: "Sarandib Planitia",
    kind: "plain",
    lat: 10.23,
    lon: 48.18,
    km: 165,
    note: "A smooth plain with few craters: younger ground, made over again from below. It’s named after the island Sindbad visited on his sixth voyage, now Sri Lanka.",
  },
  {
    id: "diyar",
    name: "Diyar Planitia",
    kind: "plain",
    lat: -13.4,
    lon: 108.05,
    km: 325,
    note: "A broad smooth plain on the side Enceladus trails behind it, with few craters.",
  },
  {
    id: "alibaba",
    name: "Ali Baba",
    kind: "crater",
    lat: 56.84,
    lon: -17.51,
    km: 34,
    note: "A crater 34 km across, in the old, cratered ground of the north, beside its neighbour Aladdin: the first two craters named on Enceladus, from Voyager’s pictures.",
  },
  {
    id: "aladdin",
    name: "Aladdin",
    kind: "crater",
    lat: 62.69,
    lon: -22.14,
    km: 31,
    note: "A crater 31 km across, next to Ali Baba, in the old, cratered ground of the north. Its floor has bulged up, as the ice under it slowly flowed.",
  },
];

export const enceladusSiteAt = (lat, lon) => siteAt(ENCELADUS_SITES, ENCELADUS_RADIUS_KM, lat, lon);
export const enceladusPlaceName = (lat, lon) => placeNameFrom(ENCELADUS_SITES, ENCELADUS_RADIUS_KM, lat, lon);

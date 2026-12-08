// Standing on Iapetus, the outermost of Saturn's seven big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names, as
// east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side that always
// faces Saturn. `km` is how big a place is across.
//
// Iapetus is 1,470 km across, the side it leads with as dark as coal (Cassini Regio)
// and the rest as bright as snow, with a ridge round its equator up to 20 km high. Its
// names are from the Song of Roland, the French epic of Charlemagne's wars in Spain.

import { IAPETUS_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Saturn's middle it goes round (km), its pull
 * at the ground (times the Earth's), and how fast you'd need to go to leave it (m/s).
 */
export const IAPETUS_FACTS = { size: [1492, 1492, 1424], orbitKm: 3560820, gravity: 0.0228, escapeMs: 573 };

/** `kind`: region, highland (terra), basin, ridge, or point. */
export const IAPETUS_SITES = [
  {
    id: "subsaturn",
    name: "Under Saturn",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Saturn, where Saturn hangs straight overhead, a little under 2° across: nearly four times as wide as the full Moon from home. It never moves from there. Iapetus’s orbit is tipped 15° to the rings, so from here you see them open, as a narrow ellipse round Saturn, from above for half of each time round, then from below.",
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
    note: "Iapetus’s north pole, on bright ice. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Iapetus’s south pole, on bright ice. Saturn sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "cassini",
    name: "Cassini Regio",
    kind: "region",
    lat: -28.1,
    lon: -92.6,
    km: 2000,
    note: "The dark side: nearly all of the side Iapetus leads with, as dark as coal, sending back only a twentieth of the sunlight. Dust from Saturn’s little outer moons, spread in a vast, faint ring, sweeps onto it as Iapetus goes round. Darkened, the ice there warms in the sunshine and slowly boils off, to freeze again on the colder, brighter side, so the dark side gets darker still, and the bright side brighter. It’s named after Giovanni Cassini, who found Iapetus in 1671 and saw it only ever west of Saturn, rightly guessing that its other side was dark.",
  },
  {
    id: "roncevaux",
    name: "Roncevaux Terra",
    kind: "highland",
    lat: 37,
    lon: 120.5,
    km: 1284,
    note: "Bright, icy ground in the north of the side Iapetus trails behind it, as white as snow. It’s named after Roncevaux, the pass in the Pyrenees where Roland and his men were ambushed.",
  },
  {
    id: "saragossa",
    name: "Saragossa Terra",
    kind: "highland",
    lat: -45,
    lon: 180,
    km: 1600,
    note: "Bright, icy ground in the south of the far side from Saturn. It’s named after Saragossa, the Spanish city King Marsile held against Charlemagne.",
  },
  {
    id: "toledo",
    name: "Toledo Montes",
    kind: "ridge",
    lat: 0,
    lon: -136,
    km: 1100,
    note: "Part of the ridge that runs along Iapetus’s equator, through the dark side, up to 20 km high, more than twice the height of Everest, and 1,300 km long: it gives Iapetus the look of a walnut. Nobody knows for sure how it formed: perhaps as Iapetus slowed from a fast spin, or from a ring of debris that once went round it and fell onto it.",
  },
  {
    id: "turgis",
    name: "Turgis",
    kind: "basin",
    lat: 16.9,
    lon: -28.4,
    km: 580,
    note: "A huge old basin 580 km across, on the edge of the dark side: one of the biggest on Iapetus. Landslides have slumped down its high walls, sliding far across its floor. It’s named after Turgis, a Saracen count killed by Oliver.",
  },
  {
    id: "engelier",
    name: "Engelier",
    kind: "basin",
    lat: -40.5,
    lon: 95.3,
    km: 504,
    note: "A basin 504 km across in the bright south of the side Iapetus trails behind it, named after Engelier, one of Charlemagne’s twelve peers, killed at Roncevaux.",
  },
];

export const iapetusSiteAt = (lat, lon) => siteAt(IAPETUS_SITES, IAPETUS_RADIUS_KM, lat, lon);
export const iapetusPlaceName = (lat, lon) => placeNameFrom(IAPETUS_SITES, IAPETUS_RADIUS_KM, lat, lon);

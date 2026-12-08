// Standing on Uranus's five big moons, Miranda, Ariel, Umbriel, Titania and Oberon: the
// places on each worth knowing. Latitudes and longitudes are from the IAU's gazetteer of
// planetary names, as east longitudes, from −180° to 180°; 0° N 0° E is the middle of the
// side that always faces Uranus, and the side each leads with is at 90° E. `km` is how
// big a place is across.
//
// Only one spacecraft has been here: Voyager 2, which flew past in January 1986, when
// the south poles faced the Sun. It saw only their southern halves, so every named place
// is in the south. Uranus and its moons lie on their sides, so for decades at a time
// one pole faces the Sun: since about 2007 it's been the north, and the south, with all
// the places Voyager saw, is in a night that lasts until about 2050.
//
// Miranda's places are named after the settings of Shakespeare's plays, and its craters
// after people in The Tempest; Ariel's after kindly spirits, Umbriel's after dark ones;
// Titania's after Shakespeare's women, and Oberon's after his heroes.

import {
  ARIEL_RADIUS_KM,
  MIRANDA_RADIUS_KM,
  OBERON_RADIUS_KM,
  TITANIA_RADIUS_KM,
  UMBRIEL_RADIUS_KM,
} from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Each moon's size (km across: Miranda's three axes), how far out from Uranus's middle it
 * goes round (km), its pull at the ground (times the Earth's), and how fast you'd need to
 * go to leave it (m/s).
 */
export const URANUS_MOON_FACTS = {
  miranda: { size: [480, 468, 466], orbitKm: 129900, gravity: 0.0081, escapeMs: 193 },
  ariel: { size: [1158], orbitKm: 190900, gravity: 0.0274, escapeMs: 559 },
  umbriel: { size: [1169], orbitKm: 266000, gravity: 0.0239, escapeMs: 520 },
  titania: { size: [1578], orbitKm: 435900, gravity: 0.0386, escapeMs: 773 },
  oberon: { size: [1523], orbitKm: 583500, gravity: 0.0353, escapeMs: 727 },
};

/** The four points every moon has: under Uranus, the far side, and the poles. */
function points(name, across) {
  return [
    {
      id: "suburanus",
      name: "Under Uranus",
      kind: "point",
      lat: 0,
      lon: 0,
      note: `The middle of the side that always faces Uranus, where Uranus hangs straight overhead, ${across}. It never moves from there.`,
    },
    {
      id: "farside",
      name: "Far side",
      kind: "point",
      lat: 0,
      lon: 180,
      note: `The middle of the side of ${name} that always faces away from Uranus: from here Uranus is never seen, and it never covers the Sun.`,
    },
    {
      id: "north",
      name: "North pole",
      kind: "point",
      lat: 90,
      lon: 0,
      note: `${name}’s north pole. Uranus sits on the horizon here, half of it hidden, and never sets. ${name} lies on its side, as Uranus does, so this pole faces the Sun for half of Uranus’s 84-year year: the Sun rose here around 2007, and won’t set until around 2050. In between, it circles round the sky, highest in 2030, 82° up.`,
    },
    {
      id: "south",
      name: "South pole",
      kind: "point",
      lat: -90,
      lon: 0,
      note: `${name}’s south pole. Uranus sits on the horizon here, half of it hidden, and never sets. ${name} lies on its side, as Uranus does, so this pole is turned away from the Sun for half of Uranus’s 84-year year: the Sun set here around 2007, and won’t rise until around 2050. Voyager 2 saw it in 1986, in the middle of its long summer day.`,
    },
  ];
}

/** `kind`: crater, corona (a patch of grooves and ridges), scarp (a cliff), region, or point. */
export const MIRANDA_SITES = [
  ...points("Miranda", "nearly 23° across: 44 times as wide as the full Moon from home"),
  {
    id: "verona",
    name: "Verona Rupes",
    kind: "scarp",
    lat: -18.3,
    lon: -12.2,
    km: 116,
    note: "The tallest cliff known anywhere in the Solar System, perhaps 10 km high, on the edge of Inverness Corona. In Miranda’s feeble pull, a stone dropped from its top would take about eight minutes to reach the bottom. Voyager 2 saw it side on, a bright wall of ice near Miranda’s edge. It’s named after Verona, where Romeo and Juliet lived.",
  },
  {
    id: "inverness",
    name: "Inverness Corona",
    kind: "corona",
    lat: -66.9,
    lon: -34.3,
    km: 234,
    note: "A squarish patch of ridges and grooves near the south pole, with a bright V of ice in the middle, the “chevron”. Miranda’s three coronae may be where warmer ice welled up from below, long ago. It’s named after Macbeth’s castle.",
  },
  {
    id: "arden",
    name: "Arden Corona",
    kind: "corona",
    lat: -29.1,
    lon: 73.7,
    km: 318,
    note: "On the side Miranda leads with, a great oval of ridges and grooves, running round it like a racetrack. It’s named after the Forest of Arden in As You Like It.",
  },
  {
    id: "elsinore",
    name: "Elsinore Corona",
    kind: "corona",
    lat: -24.8,
    lon: -102.9,
    km: 323,
    note: "On the side Miranda trails with, a belt of parallel ridges and grooves round a smoother middle, as at Arden on the other side. It’s named after Hamlet’s castle, Elsinore, Kronborg in Helsingør.",
  },
  {
    id: "argier",
    name: "Argier Rupes",
    kind: "scarp",
    lat: -43.2,
    lon: -37.2,
    km: 141,
    note: "A cliff on the edge of Inverness Corona, where its grooved ground meets the old, cratered ground round it. It’s named after Algiers, where the witch Sycorax came from, in The Tempest.",
  },
  {
    id: "mantua",
    name: "Mantua Regio",
    kind: "region",
    lat: -39.6,
    lon: -179.8,
    km: 399,
    note: "Old, rolling ground, pitted with craters, on the far side from Uranus: older than the coronae on either side of it. It’s named after Mantua, in The Two Gentlemen of Verona.",
  },
  {
    id: "alonso",
    name: "Alonso",
    kind: "crater",
    lat: -44,
    lon: -7.4,
    km: 25,
    note: "Miranda’s biggest named crater, 25 km across. It’s named after Alonso, the King of Naples in The Tempest, whose son Ferdinand falls in love with Miranda.",
  },
];

/** `kind`: crater, chasma (a rift valley), or point. */
export const ARIEL_SITES = [
  ...points("Ariel", "15° across: 30 times as wide as the full Moon from home"),
  {
    id: "kachina",
    name: "Kachina Chasmata",
    kind: "chasma",
    lat: -33.7,
    lon: -114,
    km: 622,
    note: "The longest of Ariel’s rift valleys, over 600 km, on the side it trails with. Like the others, it’s where the ice split as Ariel swelled, long ago, and its floor was later smoothed over, perhaps by icy slush welling up from inside. It’s named after the kachinas, spirits of the Pueblo peoples who bring rain.",
  },
  {
    id: "korrigan",
    name: "Korrigan Chasma",
    kind: "chasma",
    lat: -27.6,
    lon: -12.5,
    km: 365,
    note: "One of the rift valleys that run across the side of Ariel facing Uranus, with a smooth floor. It’s named after the korrigans, French spirits of the wind who cure diseases.",
  },
  {
    id: "brownie",
    name: "Brownie Chasma",
    kind: "chasma",
    lat: -16,
    lon: -22.4,
    km: 343,
    note: "A rift valley crossing the side facing Uranus, north of Korrigan. It’s named after the brownies, good spirits who live in the woods.",
  },
  {
    id: "pixie",
    name: "Pixie Chasma",
    kind: "chasma",
    lat: -20.4,
    lon: 5.1,
    km: 278,
    note: "A rift valley just south of the point under Uranus. It’s named after the pixies, British spirits who live in rocks.",
  },
  {
    id: "yangoor",
    name: "Yangoor",
    kind: "crater",
    lat: -68.7,
    lon: -80.3,
    km: 78,
    note: "Ariel’s biggest named crater, 78 km across, near the south pole, since bent out of shape as the ground round it moved. It’s named after a spirit of the Aboriginal people of Australia who brings the day: here, until around 2050, it’s night.",
  },
  {
    id: "domovoy",
    name: "Domovoy",
    kind: "crater",
    lat: -71.5,
    lon: -20.3,
    km: 71,
    note: "A crater 71 km across near the south pole, named after the domovoy, the Slavic spirit that guards a home.",
  },
  {
    id: "mab",
    name: "Mab",
    kind: "crater",
    lat: -38.8,
    lon: -7.8,
    km: 34,
    note: "A crater 34 km across, named after Mab, the queen of the fairies who took Titania’s throne.",
  },
];

/** `kind`: crater, or point. */
export const UMBRIEL_SITES = [
  ...points("Umbriel", "11° across: 21 times as wide as the full Moon from home"),
  {
    id: "wunda",
    name: "Wunda",
    kind: "crater",
    lat: -7.9,
    lon: -86.4,
    km: 131,
    note: "A crater 131 km across on the equator, with a bright ring on its floor: the brightest thing on all of dark Umbriel, perhaps frost of carbon dioxide. It sits in the middle of the side Umbriel trails with, where Uranus’s moons have most of their carbon dioxide ice. It’s named after Wunda, a dark spirit of the Aboriginal people of Australia.",
  },
  {
    id: "wokolo",
    name: "Wokolo",
    kind: "crater",
    lat: -30,
    lon: 1.8,
    km: 208,
    note: "Umbriel’s biggest named crater, 208 km across, on the side facing Uranus: old and worn, like most of Umbriel. It’s named after a devil spirit of West Africa.",
  },
  {
    id: "vuver",
    name: "Vuver",
    kind: "crater",
    lat: -4.7,
    lon: -48.4,
    km: 98,
    note: "A crater 98 km across, with a bright peak in its middle, one of the few bright spots on Umbriel. It’s named after an evil spirit of the Volga Finns.",
  },
  {
    id: "skynd",
    name: "Skynd",
    kind: "crater",
    lat: -1.8,
    lon: -28.3,
    km: 72,
    note: "A crater 72 km across on the equator, with a bright peak in its middle. It’s named after a troll of Danish tales, who stole a farmer’s three wives in Englerup, on Zealand.",
  },
  {
    id: "malingee",
    name: "Malingee",
    kind: "crater",
    lat: -22.9,
    lon: 13.9,
    km: 164,
    note: "A crater 164 km across on the side facing Uranus. It’s named after a spirit of the Aboriginal people of Australia who travels by night.",
  },
  {
    id: "alberich",
    name: "Alberich",
    kind: "crater",
    lat: -33.6,
    lon: 42.2,
    km: 52,
    note: "A crater 52 km across, named after Alberich, the dwarf who guarded the Nibelungs’ gold, with a cloak that made him invisible.",
  },
];

/** `kind`: crater, chasma (a rift valley), scarp (a cliff), or point. */
export const TITANIA_SITES = [
  ...points("Titania", "nearly 7° across: 13 times as wide as the full Moon from home"),
  {
    id: "messina",
    name: "Messina Chasmata",
    kind: "chasma",
    lat: -33.3,
    lon: -25,
    km: 1492,
    note: "A system of rift valleys nearly 1,500 km long, nearly as long as Titania is wide, where the ice split apart as Titania’s insides froze and swelled. It’s named after Messina, in Sicily, where Much Ado About Nothing is set.",
  },
  {
    id: "rousillon",
    name: "Rousillon Rupes",
    kind: "scarp",
    lat: -14.7,
    lon: 26.5,
    km: 402,
    note: "A cliff 400 km long, where the ground on one side of a crack in the ice dropped down. It’s named after Roussillon, in France, where All’s Well That Ends Well begins.",
  },
  {
    id: "belmont",
    name: "Belmont Chasma",
    kind: "chasma",
    lat: -8.5,
    lon: 32.6,
    km: 258,
    note: "A rift valley near the equator, on the side facing Uranus. It’s named after Belmont, Portia’s house in The Merchant of Venice.",
  },
  {
    id: "gertrude",
    name: "Gertrude",
    kind: "crater",
    lat: -15.8,
    lon: -72.9,
    km: 326,
    note: "Titania’s biggest crater, 326 km across, on the side it trails with. It’s named after Gertrude, Hamlet’s mother.",
  },
  {
    id: "ursula",
    name: "Ursula",
    kind: "crater",
    lat: -12.4,
    lon: 45.2,
    km: 135,
    note: "A crater 135 km across, cut through by one of the rift valleys, which must be younger than it. It’s named after Ursula, Hero’s maid in Much Ado About Nothing.",
  },
  {
    id: "calphurnia",
    name: "Calphurnia",
    kind: "crater",
    lat: -42.4,
    lon: -68.6,
    km: 100,
    note: "A crater 100 km across, named after Calpurnia, Julius Caesar’s wife, who dreamt of his death.",
  },
];

/** `kind`: crater, chasma (a rift valley), or point. */
export const OBERON_SITES = [
  ...points("Oberon", "5° across: nearly ten times as wide as the full Moon from home"),
  {
    id: "hamlet",
    name: "Hamlet",
    kind: "crater",
    lat: -46.1,
    lon: 44.4,
    km: 206,
    note: "Oberon’s biggest named crater, 206 km across, with dark patches on its floor, perhaps dark slush that welled up from below, and a peak in its middle. It’s named after Hamlet, the Prince of Denmark.",
  },
  {
    id: "othello",
    name: "Othello",
    kind: "crater",
    lat: -66,
    lon: 42.9,
    km: 114,
    note: "A crater 114 km across near the south pole, with a dark floor, as Hamlet’s. It’s named after Othello, the Moor of Venice.",
  },
  {
    id: "macbeth",
    name: "Macbeth",
    kind: "crater",
    lat: -58.4,
    lon: 112.5,
    km: 203,
    note: "A crater 203 km across, with a dark floor, on the side Oberon leads with. It’s named after Macbeth, the King of Scotland.",
  },
  {
    id: "mommur",
    name: "Mommur Chasma",
    kind: "chasma",
    lat: -16.3,
    lon: -36.5,
    km: 537,
    note: "A rift valley over 500 km long, where Oberon’s ice cracked as it swelled, long ago. It’s named after Mommur, the forest home of Oberon, King of the Fairies.",
  },
  {
    id: "falstaff",
    name: "Falstaff",
    kind: "crater",
    lat: -22.1,
    lon: 19,
    km: 124,
    note: "A crater 124 km across on the side facing Uranus. It’s named after Sir John Falstaff, the fat old knight in Henry IV and The Merry Wives of Windsor.",
  },
  {
    id: "lear",
    name: "Lear",
    kind: "crater",
    lat: -5.4,
    lon: 31.5,
    km: 126,
    note: "A crater 126 km across, near the equator, named after King Lear.",
  },
  {
    id: "romeo",
    name: "Romeo",
    kind: "crater",
    lat: -28.7,
    lon: 89.4,
    km: 159,
    note: "A crater 159 km across, in the middle of the side Oberon leads with, named after Romeo, of Romeo and Juliet.",
  },
];

const KM = {
  miranda: MIRANDA_RADIUS_KM,
  ariel: ARIEL_RADIUS_KM,
  umbriel: UMBRIEL_RADIUS_KM,
  titania: TITANIA_RADIUS_KM,
  oberon: OBERON_RADIUS_KM,
};
/** Each moon's places, by its world. */
export const URANUS_MOON_SITES = {
  miranda: MIRANDA_SITES,
  ariel: ARIEL_SITES,
  umbriel: UMBRIEL_SITES,
  titania: TITANIA_SITES,
  oberon: OBERON_SITES,
};
/** The place you're at on one of them (see siteAt). */
export const uranusMoonSiteAt = (world) => (lat, lon) => siteAt(URANUS_MOON_SITES[world], KM[world], lat, lon);
/** Its name, or "Near …" (see placeNameFrom). */
export const uranusMoonPlaceName = (world) => (lat, lon) =>
  placeNameFrom(URANUS_MOON_SITES[world], KM[world], lat, lon);

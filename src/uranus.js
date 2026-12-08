// Over Uranus (and in it): the places in its clouds worth knowing, its regions, and the
// numbers for its days and years.
//
// Uranus has no ground, and hardly any marks on its clouds: Voyager 2 saw an almost
// blank, pale blue-green ball in 1986. Hubble and the big telescopes on the Earth have
// since found faint bands, now and then a storm, and a cap of haze over whichever pole
// is in summer. Its map (Hubble's, from 2025: see tools/fetch-uranus-map.sh) is of the
// north, which faces the Sun now; the south, in a night decades long, is filled in from
// the north's bands. Its longitudes are the IAU's (see uranusAxes in worlds.js): east,
// from −180° to 180°. It turns backwards, as Venus does, so the Sun rises in the west.
// Latitudes are planetocentric (seen from its middle), as worlds.js places things
// everywhere: the astronomers' planetographic latitudes, square to its squashed
// surface, are a little further from the equator, by up to 1.3°. `km` is how big a place
// is across.

import { URANUS_RADIUS_KM } from "./constants.js";
import { kmText } from "./jupiter.js";
import { siteAt } from "./sites.js";
import { URANUS_CLOUDS } from "./uranusair.js";

/** How long Uranus takes to go round the Sun, in Earth days (84 years). */
export const URANUS_YEAR_DAYS = 30688.5;
/** How long it takes to turn once (backwards: the IAU's, from Voyager 2's radio measurements), 17 hours 14 minutes. */
export const URANUS_SPIN_DAYS = 0.71833;
/** Sunrise to sunrise. */
export { URANUS_DAY_DAYS } from "./constants.js";
/** Nearest the Sun, and furthest from it (million km). */
export const URANUS_PERIHELION_MKM = 2741.3;
export const URANUS_APHELION_MKM = 3003.6;
/** How far its axis is tilted (degrees), and its pull at the top of the clouds (times the Earth's). */
export const URANUS_FACTS = { tilt: 97.8, gravity: 0.9 };

/** (1 − f)², f being how squashed it is: for turning planetographic latitudes into planetocentric. */
const SQUASH = (24973 / 25559) ** 2;
/** A planetographic latitude (degrees), as the astronomers give them, as a planetocentric one. */
export const centric = (lat) => (Math.atan(SQUASH * Math.tan((lat * Math.PI) / 180)) * 180) / Math.PI;

/**
 * Its regions, from north to south, each running all the way round: `to`, their
 * southern edge (planetographic degrees, roughly: Uranus's bands are faint, and change
 * with its seasons).
 */
const BANDS = [
  { name: "North Polar Region", to: 60 },
  { name: "Northern Mid-latitudes", to: 20 },
  { name: "Equatorial Region", to: -20 },
  { name: "Southern Mid-latitudes", to: -60 },
  { name: "South Polar Region", to: -90 },
];

/** The region of cloud at a (planetocentric) latitude. */
export function uranusBand(lat) {
  return BANDS.find((b) => lat >= centric(b.to)) ?? BANDS[BANDS.length - 1];
}

/**
 * `kind`: cap (of haze, round a pole, `km` across), track (a latitude a storm kept to: its
 * dot is anywhere along it, with the `year` it was last seen), drift (the same, for a
 * bright cloud), jet (a jet stream all the way round, `km` wide), zone (a band all the way
 * round) or point.
 */
export const URANUS_SITES = [
  {
    id: "cap",
    name: "Polar cap",
    kind: "cap",
    lat: 90,
    lon: 0,
    km: 26500,
    note: "A cap of bright haze over the north pole, out to about 60° N, that has grown thicker and brighter since 2014 as summer has come to the north: Hubble watches it every year. The south pole had one when Voyager 2 flew past in 1986, in the south’s summer. Its edge is a dark band, and along it small, bright clouds of methane ice come and go.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Uranus lies on its side, tipped over by 98°, so each pole has about 42 years of daylight, then 42 of night. Around 2030 the Sun is nearly overhead here, circling the sky once every 17 hours without setting. Radio telescopes found a cyclone sitting on the pole in 2023: warm, dry air sinking in the middle of a whirl of wind.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "When Voyager 2 flew past in January 1986, the only spacecraft ever to visit Uranus, this pole was pointing nearly at the Sun. Its radio measurements hinted at a cyclone over it, as there is over the north pole. Since 2007 it has been in the dark, and it will be until about 2050.",
  },
  {
    id: "jet",
    name: "Northern jet stream",
    kind: "jet",
    lat: centric(60),
    lon: 60,
    km: 1500,
    note: "The fastest wind on Uranus blows round here, at up to 900 km an hour, the way Uranus turns. Over the equator, the wind blows the other way, at a few hundred km an hour, as on Neptune: why the two ice giants’ winds are so alike, and so unlike Jupiter’s and Saturn’s, is still argued.",
  },
  {
    id: "darkspot",
    name: "Dark Spot of 2006",
    kind: "track",
    year: 2006,
    lat: centric(28),
    lon: 0,
    note: "In August 2006 Hubble found a dark storm here, the first ever seen on Uranus, about 1,700 by 3,000 km across, with bright clouds of methane ice beside it, as Neptune’s dark spots have. It drifted round along this latitude for months, carried by the wind.",
  },
  {
    id: "berg",
    name: "Berg",
    kind: "drift",
    year: 2005,
    lat: centric(-34),
    lon: 0,
    note: "A bright cloud that telescopes on the Earth followed from the 1990s, wobbling between 32° and 36° S: perhaps the same one Voyager 2 saw in 1986. In 2004 it began drifting towards the equator, brightened, and broke up in 2005.",
  },
  {
    id: "equator",
    name: "Equator",
    kind: "zone",
    lat: 0,
    lon: -120,
    note: "Here the wind blows against the way Uranus turns, at a few hundred km an hour. Overhead, edge on, run its rings: thirteen narrow bands of dark rubble, as dark as charcoal, the brightest, the epsilon ring, 26,000 km above you. From here, right in their plane, they’re a hairline, hard to see at all: go up, high over the north or the south, to see them open out round Uranus, faint and dark beside its clouds. Its moons go round over the equator too, so from here they pass straight overhead.",
  },
];

/** The site you're at or near (a pole, the polar cap, the jet stream: see sites.js), or null. */
export const uranusSiteAt = (lat, lon) => siteAt(URANUS_SITES, URANUS_RADIUS_KM, lat, lon);

/** A name for a place on Uranus: the pole or cap it's at or near, or else the region it's in. */
export function uranusPlaceName(lat, lon) {
  const at = uranusSiteAt(lat, lon);
  if (at) return at.near ? `Near ${at.site.name}` : at.site.name;
  return uranusBand(lat).name;
}

// What you find at each of the height buttons' stops, going down (see `stops` in
// worlds.js): km down from the top of the clouds (negative above them).
const HEIGHT_NOTES = {
  "-200000":
    "Far out over Uranus, between the orbits of its moons Ariel and Umbriel: Uranus is a pale blue-green ball 13° across below you, with hardly a mark on it but the brighter cap over its sunlit pole.",
  "-30000":
    "Thirty thousand kilometres above the clouds: Uranus is 55° across below you, smooth and blue-green, as Voyager 2 saw it in 1986.",
  "-2000": "Two thousand kilometres above the clouds: Uranus fills most of the sky below you.",
  "-100":
    "Just above the clouds, under a deep blue-green sky: the methane in the air takes the red out of the sunlight. It’s −197 °C at the cloud tops below you, and about −220 °C up here: near the coldest air of any planet, −224 °C, a little higher still.",
  5: "Into the top deck of clouds, of methane ice, at about −195 °C, in air a little thicker than at home: a thin, pale blue-green fog.",
  60: "In the thick deck of hydrogen sulphide ice, at about −155 °C, in air four and a half times as thick as at home: the gas that makes rotten eggs smell, found here in 2018 from the way it takes in sunlight.",
  180: "In a deck of ammonium hydrosulphide, at about −70 °C, in air thirty times as thick as at home: the sunlight is almost gone. No one has seen this deep into Uranus: from here on, it’s all worked out from models.",
  350: "Three hundred and fifty kilometres down, among clouds of water, in the dark: about 35 °C, in air 135 times as thick as at home.",
  2000: "Two thousand kilometres down: the hydrogen glows red-hot, at about 1,000 °C, and is fifteen thousand times as thick as the air at home. There was no surface on the way: the air just got thicker.",
  5000: "Five thousand kilometres down, at about 2,200 °C and 150,000 times the air pressure at home, the hydrogen gives way to the “ices”: a hot, dense fluid of water, ammonia and methane, which makes up most of Uranus. Swirling, it makes its lopsided magnetic field, tipped 59° to its axis and well off its middle.",
  10000:
    "Ten thousand kilometres down, at about 3,700 °C and a million and a half times the air pressure at home. Water this squeezed may be superionic: its oxygen locked into a crystal, its hydrogen flowing through it like a liquid. Experiments suggest methane breaks up here, and its carbon could rain down as diamonds.",
  16000: "Nearing the middle, at about 4,800 °C, under four and a half million times the air pressure at home.",
  [URANUS_CLOUDS.top - 1]:
    "At the core: about 5,200 °C, under eight million times the air pressure at home, rock and iron a little smaller than the Earth, though no one knows how sharp its edge is. Uranus gives out hardly any heat of its own, far less than the other giants: no one is sure why.",
};

/** A few words on what's round you `km` above Uranus's core, at the nearest of the height stops. */
export function uranusHeightNote(km) {
  const d = URANUS_CLOUDS.belowTops(km);
  const stop = Object.keys(HEIGHT_NOTES).reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a));
  return HEIGHT_NOTES[stop];
}

/**
 * A place name from uranusPlaceName, for after "over": "the Polar cap", "the Equatorial
 * Region", "near the North pole", "Berg", "6.50°N 4.50°W".
 */
export function overUranus(name) {
  if (name.startsWith("Near ")) return `near ${overUranus(name.slice(5))}`;
  const the = /^(Polar cap|Dark Spot|Northern jet stream|North pole|South pole|Equator$)|(Region|Mid-latitudes)$/.test(
    name
  );
  return the ? `the ${name}` : name;
}

/** Where you are `km` above Uranus's core, for words on screen: "100 km above the clouds", "60 km below the clouds", "At the core". */
export function uranusDepthText(km) {
  if (km < 10) return "At the core";
  const down = URANUS_CLOUDS.belowTops(km);
  return down > 0 ? `${kmText(down)} below the clouds` : `${kmText(-down)} above the clouds`;
}

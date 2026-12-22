# Planetarium

An accurate, explorable sky in the browser. Stand anywhere on Earth (or on the Moon, Mercury, Venus, Mars, Mars's little moons Phobos and Deimos, in Jupiter's clouds, or on its four big moons, or in Saturn's clouds, under its rings, or on its seven big moons, down through Titan's haze, or in Uranus's clouds, or on its five big moons, or in Neptune's clouds, or on Triton, or on Pluto or Charon, or high over the Sun itself) at any moment and see where the Sun, Moon, planets and
stars are, with a physically based sky and real brightness. Built to help understand the phases of the Moon, the motion
of the planets and how the Sun's daily path changes with the seasons and your latitude.

Pure HTML/CSS/JS with no build step, so it can be hosted directly on GitHub Pages.
You can also install it as an app from the browser. It keeps a copy of everything it needs, so it opens and shows the
sky with no connection (the hills and place names need one the first time you visit a place).

[![A tour of the solar system in the planetarium, on YouTube](https://img.youtube.com/vi/ZSOOjA8sWEE/maxresdefault.jpg)](https://youtu.be/ZSOOjA8sWEE)

Watch [a tour of the solar system](https://youtu.be/ZSOOjA8sWEE) (5 minutes, on YouTube): from the polar night in
Tromsø to the 2027 eclipse, Jupiter over Io, Pluto, and home again.

## What it does

It opens on the sky now, from where you are, with the Sun, Moon and planets placed by
[astronomy-engine](https://github.com/cosinekitty/astronomy), 5,000 naked-eye stars, the 88 constellations, the Milky
Way and the brightest clusters, nebulae and galaxies. The sky is lit by real sunlight and moonlight, scattered through
the air, and your eye adapts to it, so stars, the Milky Way and faint galaxies show only when you really could see them,
light pollution included. Around you are the real hills, sea and lakes, with the names of peaks and places. Tap
anything for a card about it: when it rises and sets, how far away it is, and a few facts. Drag the time and date to
watch days, seasons and eclipses, or point your phone at the sky to find what's there.

Lift off to see the Earth from above, ride the ISS or Hubble, or Go there to fly to the Moon, any planet, the big moons
of Jupiter, Saturn, Uranus and Neptune, Pluto and Charon, or the Sun itself. Each world has its own sky, its own
lighting and a map of places to stand, so you can watch Jupiter hang over Io, look up through Titan's haze, or stand on
the edge of Miranda's cliffs.

Go to `/planets` to see the relative sizes of the nine planets side by side, and how far each is from the Sun.
Sizes and distances can each be shown true to scale or on a logarithmic scale, and you can add the Sun to the row.

## Controls

| Action           | Mouse / touch                | Keyboard        |
| ---------------- | ---------------------------- | --------------- |
| Look around      | Drag the sky, or the compass | Arrow keys      |
| Zoom             | Scroll / pinch / − + buttons | `+` / `-`       |
| Select an object | Click / tap                  |                 |
| Find an object   | The Find box                 | `⌘K` / `Ctrl+K` |
| Point at sky     | Point at sky button (phones) |                 |
| Reset view       | Reset view button            | `0`             |
| Play / pause     | ▶ button                     | Space           |
| Faster / slower  | ⏩ / ⏪                      | `]` / `[`       |
| Back to now      | Now                          | `n`             |

## Link format

```
#body=earth&lat=59.91&lon=10.74&tz=Europe/Oslo&t=2026-12-04T19:22:12Z&az=182.3&alt=21.2&fov=80.0&sel=star:Sirius
```

Every part is optional; whatever a link leaves out stays as it is (here and now, the usual view). `body` is the world
you're standing on: `earth`, `moon`, `mercury`, `venus`, `mars`, `phobos`, `deimos`, `jupiter`, `io`, `europa`, `ganymede`, `callisto`, `saturn`, `mimas`, `enceladus`, `tethys`, `dione`, `rhea`, `titan`, `iapetus`, `uranus`, `miranda`, `ariel`, `umbriel`, `titania`, `oberon`, `neptune`, `triton`, `pluto`, `charon` or `sun`. On another world, `lat` and `lon` are its own, and
`home=59.91,10.74` is your place on the Earth (whose time zone, `tz`, the clock keeps):
`#body=moon&lat=0.6741&lon=23.473&home=59.91,10.74&tz=Europe/Oslo`. Up above any of them, `up` (km) and `from` (when you
took off) say where you're floating; riding a spacecraft, `ride=iss` (or `tiangong`, `hubble`, `jwst`) takes their
place, as the moment alone says where it is and how the view is turned. `sel` is `sun`, `moon`,
`planet:Mars`, `satellite:Io` (a planet's moon), `craft:iss` (or `craft:tiangong`, `craft:hubble`, `craft:jwst`), `star:Sirius` (or a Hipparcos number, `star:32349`), `con:Ori` or
`dso:M31` (a cluster, nebula or galaxy: `dso:NGC5139`, `dso:LMC`). Editing the address in place jumps
there.

From the browser console, `planetarium.clock.set(Date.parse("2027-08-02T10:00Z"))` jumps to any instant.

## Running locally

```bash
npm install
npm start            # live-server on http://localhost:3000
npm run dev          # or serve on http://localhost:8076
# or, with no Node tooling at all:
python3 -m http.server 3000
```

Location access and the motion sensors (Point at sky) need `https://` or `localhost`. To try Point at sky on a
phone before deploying, serve it over HTTPS, for example with a tunnel such as `npx localtunnel --port 3000`.

## Checks

```bash
npm test             # Vitest, once (npm run test:watch to keep watching)
npm run lint:check   # ESLint
npm run format:check # Prettier
```

The same checks run on every pull request. There's no build step, so the tests also check that every file and module
the page loads exists. `three` and `astronomy-engine` are dev dependencies so the tests can use them; the page itself
loads them from a CDN through the import map in `index.html`, and `npm run importmap` keeps that at the versions in
`package.json`.

## Data & credits

- Positions: [astronomy-engine](https://github.com/cosinekitty/astronomy) by Don Cross (MIT)
- 3D: [three.js](https://threejs.org) (MIT)
- Spacecraft orbits: [CelesTrak](https://celestrak.org) (from the US Space Force's tracking), via
  [planetarium-orbits](https://github.com/druewilding/planetarium-orbits), worked forward with
  [satellite.js](https://github.com/shashwatak/satellite-js) (MIT)
- The Webb telescope's path: [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) (from NASA Goddard's flight
  dynamics team)
- Stars (Hipparcos, to mag 6), constellation lines and star names:
  [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD-3-Clause)
- Star distances: parallaxes from the Hipparcos new reduction (van Leeuwen 2007, ESA), via the
  [Gaia archive](https://gea.esac.esa.int/archive/)
- Milky Way: [NASA SVS Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851) (the star-free Milky Way layer,
  public domain), with the blurry glows of clusters and galaxies filled in (`tools/clean-milkyway.py`), since
  they're drawn on their own
- Clusters, nebulae and galaxies: places, brightness and sizes from [d3-celestial](https://github.com/ofrohn/d3-celestial)'s
  Messier and bright deep-sky lists (BSD-3-Clause), with a few more added by hand (`tools/convert-deepsky.mjs`);
  distances are the usual modern estimates
- Moonlit sky (for what's up tonight): Krisciunas & Schaefer, [A model of the brightness of moonlight](https://doi.org/10.1086/132921) (1991)
- Moon texture: [NASA SVS CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) (LRO, public domain)
- Mercury texture: MESSENGER's MDIS enhanced-colour mosaic (NASA/JHU APL/Carnegie Institution of Washington,
  public domain), toned down to about a third of its colour, its gaps filled from the black-and-white mosaic, from the
  [USGS planetary map server](https://planetarymaps.usgs.gov/) (`tools/fetch-mercury-map.sh`)
- Places on Mercury: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/); where
  MESSENGER came down, from NASA. Its orientation (0° set by Hun Kal, at 20° W) is the IAU model, via astronomy-engine.
  The Earth's brightness from there: Mallama and others (2017)
- Venus map: Magellan's colourised radar mosaic (NASA/JPL, public domain), toned down to about two fifths of its
  colour, from the [USGS planetary map server](https://planetarymaps.usgs.gov/) (`tools/fetch-venus-map.sh`)
- Places on Venus: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/); where the
  Venera, Vega and Pioneer Venus landers came down, from NASA's records. Its orientation (0° through the crater Ariadne) is the IAU
  model, via astronomy-engine. Its clouds and the light below them: the Venera 9–14 light measurements and the Venus
  International Reference Atmosphere (temperatures and pressures at each height)
- Mars map: the USGS's colour mosaic of Viking's pictures (MDIM 2.1, NASA/JPL/USGS, public domain), its blue toned
  down for the dust's butterscotch, from the [USGS planetary map server](https://planetarymaps.usgs.gov/)
  (`tools/fetch-mars-map.sh`)
- Places on Mars: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/); where the
  landers came down, from NASA's and the other missions' records. Its orientation (0° through the crater Airy-0) is
  the IAU model, via astronomy-engine. Its dusty air: a typical optical depth of a half, with the dust's colours and
  scattering roughly as the rovers and orbiters have measured them; the shapes of Phobos and Deimos are the IAU's
  ellipsoids
- Phobos map: the USGS's global mosaic of Mars Express's Super Resolution Channel pictures with Viking's (Willner and
  others, 2008; ESA/DLR/FU Berlin, NASA/JPL, USGS), its few gaps near the poles filled from the USGS's shaded relief
  map. Deimos map: Philip Stooke's, from Viking's pictures on Peter Thomas's shape model (2001), from the [USGS
  planetary map server](https://planetarymaps.usgs.gov/) (`tools/fetch-mars-moon-maps.sh`)
- Places on Phobos and Deimos: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/).
  Each is turned with its long end towards Mars (0° N 0° E), as the IAU's longitudes have it
- Jupiter map: Hubble's OPAL global map of 11–12 December 2025 (Simon, Wong and Orton; NASA, ESA, STScI), true
  colour, from [MAST](https://archive.stsci.edu/hlsp/opal), its latitudes turned planetocentric and its poles
  (which Hubble sees edge on) filled in plain (`tools/fetch-jupiter-map.sh`)
- Places on Jupiter: the bands as the British Astronomical Association's guide has them; the Great Red Spot's drift
  from JUPOS's measurements (via [Project Pluto](https://www.projectpluto.com/grs_lon.txt)); the Galileo probe's entry
  from NASA. Its air: the Galileo probe's measurements down to 150 km, and models of Jupiter's insides below that.
  Its pole and System III are the IAU's, via astronomy-engine
- Io map: the USGS's global mosaic of Galileo's and Voyager's pictures with Galileo's colour (NASA/JPL, USGS), its
  colour toned down to about two thirds, from the [USGS planetary map
  server](https://planetarymaps.usgs.gov/) (`tools/fetch-jupiter-moon-maps.sh`)
- Europa map: the USGS's global mosaic of Galileo's and Voyager's pictures (NASA/JPL, USGS), 500 m a pixel, tinted
  the cream of its ice, its blank south pole filled in plain, from the same server (`tools/fetch-jupiter-moon-maps.sh`)
- Ganymede and Callisto maps: the USGS's global mosaics of Galileo's and Voyager's pictures (NASA/JPL, USGS), 1 km a
  pixel, tinted, their blank patches filled in plain, from the same server (`tools/fetch-jupiter-moon-maps.sh`)
- Places on Io, Europa, Ganymede and Callisto: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/),
  as east longitudes. Each is turned with 0° N 0° E towards Jupiter, as the IAU's longitudes have it
- Saturn map: Hubble's OPAL global maps of 2026 and, for the band its rings hid then and the far north, 2022 (Simon,
  Wong and Orton; NASA, ESA, STScI), from [MAST](https://archive.stsci.edu/hlsp/opal), the older one's colours
  matched to the newer's, tinted to Saturn's colour, and its latitudes turned planetocentric
  (`tools/fetch-saturn-map.sh`)
- Saturn's rings: the Cassini radio occultation profile of 3 May 2005 (Rev 7, X band, 10 km resolution; Marouf and
  others), from NASA's Planetary Data System [Ring-Moon Systems Node](https://pds-rings.seti.org/), the F ring added
  as a strand (`tools/fetch-saturn-rings.mjs`); their brightness and colour from Cassini's pictures, lit by the
  classic single-scattering sums for a layer of particles
- Places on Saturn: the hexagon, the polar storms, the Great White Spot of 2010, Storm Alley and Cassini's plunge
  (9.4° N, 53° W, on 15 September 2017) from NASA's Cassini results. Its air: models of Saturn's insides; its core
  from Cassini's ring seismology (Mankovich and Fuller, 2021). Its pole and System III are the IAU's, via
  astronomy-engine
- Maps of Saturn's moons: Cassini's pictures (NASA/JPL/Space Science Institute): Mimas's NASA's global map of June
  2017 ([PIA17214](https://photojournal.jpl.nasa.gov/catalog/PIA17214)); Enceladus's, Tethys's, Dione's, Rhea's and
  Iapetus's the USGS's global mosaics (with Voyager's pictures filling gaps on Dione, Rhea and Iapetus); Titan's the
  USGS's of Cassini's near-infrared map of its ground (938 nm), all in grey and tinted
  (`tools/fetch-saturn-moon-maps.sh`). Places on them: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/), with Huygens's landing place from ESA. Titan's haze: the
  Huygens probe's measurements (Tomasko and others, 2005, 2008)
- Uranus map: Hubble's OPAL global map of 2025 (Simon, Wong and Orton; NASA, ESA, STScI), from
  [MAST](https://archive.stsci.edu/hlsp/opal), its south filled in from the north, its colours softened and tinted to
  Uranus's colour, and its latitudes turned planetocentric (`tools/fetch-uranus-map.sh`)
- Places on Uranus: the polar cap from Hubble's yearly OPAL maps, the north polar cyclone from radio telescopes (the
  VLA, Akins and others, 2023), the dark spot of 2006 from Hubble (Hammel and others, 2009), Berg from Keck and
  Hubble (Sromovsky and others). Its air: hydrogen sulphide above the clouds (Irwin and others, 2018), models of its
  insides below. Its pole and spin are the IAU's, via astronomy-engine
- Uranus's rings: each ring's radius, width and optical depth from Voyager 2's and the Earth's occultations (French
  and others, 1991; Esposito and others, 1991), as NASA's Planetary Rings Node lists them
- Maps of Uranus's moons: the USGS's, from Voyager 2's pictures (NASA/JPL/USGS), as [NASA's 3D
  Resources](https://github.com/nasa/NASA-3D-Resources) publish them, in grey, their unseen north made up from their
  south (`tools/fetch-uranus-moon-maps.sh`). Places on them: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/)
- Neptune map: Hubble's OPAL global map of 2026 (Simon, Wong and Orton; NASA, ESA, STScI), from
  [MAST](https://archive.stsci.edu/hlsp/opal), its far north filled in from the south, its colours softened and tinted
  to Neptune's colour, and its latitudes turned planetocentric (`tools/fetch-neptune-map.sh`)
- Places on Neptune: the Great Dark Spot, the Wizard's Eye and the Scooter from Voyager 2's pictures (Smith and
  others, 1989), the South Polar Feature and its turn from Karkoschka (2011), the warm south pole from the Very Large
  Telescope (Orton and others, 2007), the Northern Dark Spot from Hubble (Simon and others, 2019). Its numbers: NASA's
  Neptune fact sheet; models of its insides below the clouds. Its pole and spin are the IAU's, via astronomy-engine
- Map of Triton: the USGS's colour mosaic from Voyager 2's pictures (Paul Schenk, 2014; NASA/JPL/USGS), from the
  [USGS planetary map server](https://planetarymaps.usgs.gov/), its colours softened and its unseen north made up
  (`tools/fetch-triton-map.sh`). Places on it: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/); its geysers from Soderblom and others (1990)
- Maps of Pluto and Charon: Pluto's is NASA's [colour map](https://science.nasa.gov/resource/pluto-global-color-map/)
  from New Horizons' pictures (NASA/JHUAPL/SwRI); Charon's the USGS's mosaic (July 2017, 300 m a pixel;
  NASA/JHUAPL/SwRI, USGS), from the [USGS planetary map server](https://planetarymaps.usgs.gov/), tinted. Their
  unseen south is made up (`tools/fetch-pluto-maps.sh`). Places on them: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/), and the New Horizons team's names for Vulcan Planitia and the
  nicknames Cthulhu and Mordor. Their poles and Pluto's spin are the IAU's, via astronomy-engine; Charon's orbit is
  fitted to JPL Horizons (PLU060), as the other moons' are
- Mimas's orbit: fitted to JPL Horizons (SAT441), as the other moons' are
- Places on the Moon: craters and seas from the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/), landing sites from NASA and the missions' published positions. Its orientation (where 0° N 0° E is, and its wobble) is the IAU model, via astronomy-engine
- Earth by day and its city lights: NASA's Blue Marble: Next Generation and Black Marble (VIIRS, 2016), public
  domain, from [NASA GIBS](https://www.earthdata.nasa.gov/gibs): the whole-Earth maps (`tools/fetch-earth-maps.mjs`)
  and, close up, its map tiles
- The Earth's seas (for the Sun's reflection): NASA's Blue Marble, as prepared for the
  [three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets)
- Light pollution: NASA's [Black Marble](https://earthobservatory.nasa.gov/features/NightLights) night lights (VIIRS,
  2016, public domain), as tiles from [NASA GIBS](https://www.earthdata.nasa.gov/gibs). The model is fitted to come
  out near the [World Atlas of Artificial Night Sky Brightness](https://doi.org/10.1126/sciadv.1600377) (Falchi et al. 2016)
- Coastlines, countries, seas and cities: [Natural Earth](https://www.naturalearthdata.com) (public domain)
- Mountain, place and landmark names: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL),
  from [planetarium-labels](https://github.com/druewilding/planetarium-labels) (built from
  [Geofabrik](https://download.geofabrik.de)'s extracts)
- Water: [OpenFreeMap](https://openfreemap.org) vector tiles, © [OpenMapTiles](https://www.openmaptiles.org),
  data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL)
- Terrain: [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/), built by Mapzen from SRTM, EU-DEM,
  Kartverket, GMTED, ETOPO1 and others ([attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md))

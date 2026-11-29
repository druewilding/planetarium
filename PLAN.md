# Plan: time, and going to the Sun

Two pieces of work, in this order:

1. **Time:** let time run much faster where it makes sense (off the Earth, and far out in space), and rethink the
   time controls to go with it.
2. **The Sun:** go there, hover over it, and rise far above its north pole to watch the planets go round.

The second needs the first: from above the Sun, at today's top speed of 12 hours a second, Mercury goes round in
3 minutes and the Earth in 12, but Jupiter takes 2½ hours and Neptune nearly a week.

## Part 1: time

### What's there now

- `RATES` in `clock.js`: from −12 to +12 hours a second, in 13 steps, the same everywhere.
- **The cap is a project rule** (`.claude/CLAUDE.md`: "Speeds of time are capped at ±12 hours a second"). It's
  there because anything faster on the Earth felt sickening: the whole sky whirling round, and day and night
  flashing by.
- **The time bar** (`ui/timebar.js`) is built round the Earth: a 24-hour track shaded by the Sun's height where you
  are, a date track for the year, and a clock in your home time zone. Off the Earth it still shows home time.

### The idea: a speed limit that depends on where you are

What made faster time sickening on the Earth is the sky whirling round once a day, so the limit could follow the
length of the day where you are, keeping the sky turning no faster than it does on the Earth at 12 hours a second:

| Where                             | A day there | Fastest speed, if a day takes at least 2 s |
| --------------------------------- | ----------- | ------------------------------------------ |
| On the Earth, or near it          | 1 day       | 12 hours / s (as now)                      |
| On the Moon                       | 29.5 days   | about 2 weeks / s                          |
| On Venus                          | 117 days    | about 2 months / s                         |
| On Mercury                        | 176 days    | about 3 months / s                         |
| Out in space, held still on stars | none        | years / s                                  |

- **New steps** above 12 hours a second: 1 day, 1 week, 1 month, 1 year, perhaps 10 years a second, each offered
  only where it's allowed. Arriving somewhere slower drops the speed to that place's limit, with a toast saying so.
- **Up above a world** the view is held still against the stars, but its globe still spins below you. Does the
  globe spinning fast count, or only the sky? To try out.

### What fast time will break, to check one by one

Much of the code assumes time moves at most half a day each second:

- **Caches and searches** keyed by the day (rise and set times, Tonight, eclipses, the Moon's ring, which is
  re-sampled each day): at a year a second they'd rebuild every frame. They need keying, or skipping, by speed.
- **Spacecraft** orbits are only trusted for `KNOWN_FOR_DAYS` (10) either side of their date: at a week a second
  they'd vanish almost at once. That's right, but the card should say why.
- **Orbit rings** are re-sampled after 2 years (`orbits.js`): fine at a month a second, not at 10 years.
- **Trails and smoothing:** `trail.js`, the motor drive and the clock's own glide between jumps all assume small
  steps from one frame to the next.
- **How far astronomy-engine stays accurate:** the planets are good for thousands of years, but its limits need
  checking before ten years a second takes you there in minutes. Probably clamp the date to a safe range.

### The time controls

Open questions for you, Drue, before designing anything:

- What bothers you most about time now? The speed steps, the two tracks, the clock showing home time off the
  Earth, or something else?
- Off the Earth, should the clock show UTC, as the blog does for views off the Earth, or keep home time?
- The day track means nothing above the Sun, and little on Mercury, whose day lasts two of its years. Replace it
  there with something else: the planet's own day, or the year?
- Would a "years" track, for watching the outer planets, be useful?

## Part 2: going to the Sun

### What's there already

- **Orbits:** every planet's orbit is worked out from the Sun (`space.js`, `orbits.js`), so from above the Sun they'd
  be the solar system laid out as rings.
- **Flights** between worlds swing round the Sun (`voyage.js`).
- **Up above a world** the view is held still against the stars; heights come from each world's `heights` in
  `worlds.js`, and Venus already arrives hovering (`heights.arrive`).
- **The sky from anywhere:** `computeSky` already works everything out from a planet (`skyFromPlanet`, with
  light-time from where you are).

### The Sun as a world

- **A `WORLDS.sun` entry:** no ground, so you always hover, and Land is greyed out. It needs a radius (696,000 km),
  its axes (tilted 7.25° to the Earth's orbit, its north on the Earth's side), and its spin.
- **It doesn't spin as one:** about 25 days at the equator and 34 at the poles. A day there means little; what you'd
  watch is the planets.
- **Heights:** from a few solar widths up to tens of AU (the Earth–Sun distance), enough to take in Neptune's orbit
  at 30 AU. The height buttons would step through landmarks: just above the surface, past Mercury's distance,
  past the Earth's, past Jupiter's, beyond Neptune.
- **Rising above its north pole:** a button, or a link, to go straight up the axis, so the planets' orbits lie almost
  flat below you, going round anticlockwise, with Pluto's tilted 17° and plainly the odd one out.

### Drawing it

- **The Sun up close:** today it's a disc seen from far off. Close to it, it needs a globe: darker towards its edge
  (limb darkening), and perhaps the grainy look of its surface. Sunspots and flares would be lovely, but they're a
  later project.
- **The glare:** close up the Sun fills the view and the eye adapts to it (`SUN_LUMINANCE`); further out it shrinks
  to a dazzling star and the planets come out. That journey needs care with the exposure.
- **The planets would be specks:** from 30 AU even Jupiter is faint. They'd need enlarging, as the planets' discs
  already are, and their names.
- **Their moons:** too close to their planets to tell apart from that far out. Leave them out, or show them zoomed in.

### The cards and the rest

- **Going there:** a Go there button on the Sun's card, from any world. The flight would head straight in, not
  round the Sun.
- **Its cards:** the overview, and a "Below you" card with the Sun's facts: its size, its spin, its distance from
  you, and how long its light takes to reach each planet.
- **Links:** `body=sun`, with a height.
- **Places:** none, since there's no surface. Perhaps its north and south poles, as points, to rise above.
- **Light-time:** you'd see each planet where it was when its light left it, as already happens from far off. Worth
  saying on the cards: from 30 AU, Neptune is 4 hours of light away from the Sun.

### In order

1. Time: the speed limit by place, and the new speeds, with everything fast time breaks fixed.
2. Time: the time controls, once the open questions above are answered.
3. The Sun's `WORLDS` entry, its sky (`computeSky` from it), hovering, and the heights.
4. Flying there, its cards and links.
5. Drawing it up close: the globe, the glare.
6. Rising above its north pole, and the planets as you'd see them from far out.

Each step ends with the usual checks, the README and `.claude/CLAUDE.md` kept in step (the speed cap rule changes in
step 1), and a look in headless Chrome.

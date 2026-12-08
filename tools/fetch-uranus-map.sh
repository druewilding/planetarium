#!/bin/sh
# Fetches the map of Uranus's clouds into textures/uranus.jpg (1024 × 512): longitude
# and latitude evenly spaced (180° W at the left, 0° in the middle, the north pole at
# the top), as the other worlds' maps are. Uranus has hardly any marks on it, so a
# small map is plenty.
#
# It's the Hubble Space Telescope's map from its OPAL programme (Outer Planet
# Atmospheres Legacy: Simon, Wong and Orton), made from two turns of Uranus in 2025, in
# colour (filters at 467, 547 and 657 nm), with the darkening towards the edge of the
# disc taken out.
#
# Hubble can't see all of Uranus: it lies on its side, with its north pole towards the
# Sun (and the Earth) until about 2030, so the map stops a little south of the equator.
# - South of 6° N, the map is filled in from the north, mirrored, and turned half way
#   round so the two don't match mark for mark. South of 40° S it stays as at 40° N: the
#   bright cap of haze over the north pole is summer's, and the south is in winter.
# - OPAL's maps are stretched to show the faint bands: here the colours are taken back
#   half way towards their average, then the whole map is tinted to the colour Uranus's
#   disc is drawn (`surface` in PLANETS, src/astro.js), keeping its brightness.
# - Its fine streaks (noise, mostly) are softened: three fifths of each row is the
#   row's average.
# - Its latitudes are planetographic (square to the squashed globe's surface); here
#   they're planetocentric (seen from its centre), as worlds.js places things.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-uranus-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
opal="https://archive.stsci.edu/hlsps/opal"
curl -sfL -o "$tmp/2025.tif" "$opal/cycle33/uranus/hlsp_opal_hst_wfc3-uvis_uranus-2025a_f657n-f547m-f467m_v1_globalmap.tif"
# (721 × 361, 2 pixels a degree. Rolled half round: 0° from the left edge to the middle;
# then 4 pixels a degree.)
magick "$tmp/2025.tif" -alpha off -roll +360+0 -resize 1440x721! "$tmp/src.png"

# Filled in, and planetographic to planetocentric: (1 − f)² = 0.95468, f being
# 1 − 24,973 / 25,559.
magick -size 1024x512 xc:black "$tmp/src.png" \
  -fx "cl = (0.5 - (j + 0.5) / h) * pi; gl = atan(tan(cl) / 0.95468) * 180 / pi; sl = gl >= 6 ? gl : (gl > -6 ? 6 : min(-gl, 40)); ii = gl >= 6 ? i : (i + w / 2) % w; v.p{ii * 1440 / w, (90 - sl) * 4}" \
  "$tmp/filled.png"
magick "$tmp/filled.png" -scale 1x512! -scale 1024x512! "$tmp/rows.png"
magick "$tmp/rows.png" "$tmp/filled.png" -compose blend -define compose:args=40,60 -composite -blur 0x1.5 \
  -fx "u.mean + 0.5 * (u - u.mean)" "$tmp/soft.png"

# Tinted: each channel scaled so the map's mean colour is Uranus's `surface`, [0.68, 0.88,
# 0.92] (as light: the map's values are squared to get that, so their square roots here).
set -- $(magick "$tmp/soft.png" -resize 1x1! -format "%[fx:r] %[fx:g] %[fx:b]" info:)
luma="$(echo "0.2126 * $1 + 0.7152 * $2 + 0.0722 * $3" | bc -l)"
tr="$(echo "sqrt(0.68)" | bc -l)"
tg="$(echo "sqrt(0.88)" | bc -l)"
tb="$(echo "sqrt(0.92)" | bc -l)"
tluma="$(echo "0.2126 * $tr + 0.7152 * $tg + 0.0722 * $tb" | bc -l)"
magick "$tmp/soft.png" -channel R -evaluate multiply "$(echo "$tr / $1 * $luma / $tluma" | bc -l)" \
  -channel G -evaluate multiply "$(echo "$tg / $2 * $luma / $tluma" | bc -l)" \
  -channel B -evaluate multiply "$(echo "$tb / $3 * $luma / $tluma" | bc -l)" +channel \
  -quality 88 "$out/uranus.jpg"
echo "Wrote $out/uranus.jpg ($(wc -c < "$out/uranus.jpg") bytes)"

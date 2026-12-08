#!/bin/sh
# Fetches the map of Neptune's clouds into textures/neptune.jpg (1024 × 512): longitude
# and latitude evenly spaced (180° W at the left, 0° in the middle, the north pole at
# the top), as the other worlds' maps are. Neptune has few marks on it, so a small map
# is plenty.
#
# It's the Hubble Space Telescope's map from its OPAL programme (Outer Planet
# Atmospheres Legacy: Simon, Wong and Orton), made from two turns of Neptune in August
# and September 2026, in colour (filters at 467, 547 and 657 nm), with the darkening
# towards the edge of the disc taken out.
#
# Hubble can't see all of Neptune: its south pole is tipped towards the Sun (and the
# Earth) until about 2046, so the map smears out north of about 30° N.
# - North of 20° N, the map fades into the south, mirrored, and turned half way round so
#   the two don’t match mark for mark: all of it by 45° N (Hubble’s own map stops at 28° N
#   here). North of 60° N it stays as at 60° S.
# - OPAL's maps are stretched to show the faint bands: here the colours are taken back
#   half way towards their average, then the whole map is tinted to the colour Neptune's
#   disc is drawn (`surface` in PLANETS, src/astro.js), keeping its brightness.
# - Its fine streaks (noise, mostly) are softened: three fifths of each row is the
#   row's average.
# - Its longitudes are west, from 360° at the left edge: rolled half way round, they're
#   east, from −180° at the left. Its latitudes are planetographic (square to the squashed
#   globe's surface); here they're planetocentric (seen from its centre), as worlds.js
#   places things.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-neptune-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
opal="https://archive.stsci.edu/hlsps/opal"
curl -sfL -o "$tmp/2026.tif" "$opal/cycle33/neptune/hlsp_opal_hst_wfc3-uvis_neptune-2026a_f467m-f547m-f657n_v1_globalmap.tif"
# (721 × 361, 2 pixels a degree. Rolled half round: 0° from the left edge to the middle;
# then 4 pixels a degree.)
magick "$tmp/2026.tif" -alpha off -roll +360+0 -resize 1440x721! "$tmp/src.png"

# Filled in, and planetographic to planetocentric: (1 − f)² = 0.96613, f being
# 1 − 24,341 / 24,764.
magick -size 1024x512 xc:black "$tmp/src.png" \
  -fx "cl = (0.5 - (j + 0.5) / h) * pi; gl = atan(tan(cl) / 0.96613) * 180 / pi; kk = min(max((gl - 20) / 25, 0), 1); ff = kk * kk * (3 - 2 * kk); (1 - ff) * v.p{i * 1440 / w, (90 - min(gl, 28)) * 4} + ff * v.p{((i + w / 2) % w) * 1440 / w, (90 + min(gl, 60)) * 4}" \
  "$tmp/filled.png"
magick "$tmp/filled.png" -scale 1x512! -scale 1024x512! "$tmp/rows.png"
magick "$tmp/rows.png" "$tmp/filled.png" -compose blend -define compose:args=40,60 -composite -blur 0x1.5 \
  -fx "u.mean + 0.5 * (u - u.mean)" "$tmp/soft.png"

# Tinted: each channel scaled so the map's mean colour is Neptune's `surface`, [0.42, 0.58,
# 0.95] (as light: the map's values are squared to get that, so their square roots here).
set -- $(magick "$tmp/soft.png" -resize 1x1! -format "%[fx:r] %[fx:g] %[fx:b]" info:)
luma="$(echo "0.2126 * $1 + 0.7152 * $2 + 0.0722 * $3" | bc -l)"
tr="$(echo "sqrt(0.42)" | bc -l)"
tg="$(echo "sqrt(0.58)" | bc -l)"
tb="$(echo "sqrt(0.95)" | bc -l)"
tluma="$(echo "0.2126 * $tr + 0.7152 * $tg + 0.0722 * $tb" | bc -l)"
magick "$tmp/soft.png" -channel R -evaluate multiply "$(echo "$tr / $1 * $luma / $tluma" | bc -l)" \
  -channel G -evaluate multiply "$(echo "$tg / $2 * $luma / $tluma" | bc -l)" \
  -channel B -evaluate multiply "$(echo "$tb / $3 * $luma / $tluma" | bc -l)" +channel \
  -quality 88 "$out/neptune.jpg"
echo "Wrote $out/neptune.jpg ($(wc -c < "$out/neptune.jpg") bytes)"

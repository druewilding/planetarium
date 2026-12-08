#!/bin/sh
# Fetches the maps of Saturn's seven big moons into textures/mimas.jpg, enceladus.jpg,
# tethys.jpg, dione.jpg, rhea.jpg, iapetus.jpg (4096 × 2048) and titan.jpg (2048 ×
# 1024): longitude and latitude evenly spaced (180° W at the left, 0° in the middle,
# facing Saturn, the north pole at the top), as the other worlds' maps are.
#
# All are in grey, from the Cassini spacecraft's pictures (with Voyager's filling a few
# gaps on Dione, Rhea and Iapetus). Enceladus's, Tethys's, Dione's, Rhea's and Iapetus's
# are the USGS's global mosaics; Mimas's is NASA's (PIA17214, June 2017), which the USGS
# doesn't have. They don't all run the same way: Enceladus's, Rhea's and Titan's start
# at 0° at the left edge (rolled half round); the others already have 0° in the middle.
# Where they were never photographed (dark polar nights, mostly) is black: filled with
# the map's average grey. Each is tinted its colour (as satellites.js has it): Mimas,
# Tethys and Dione a plain grey-white, Enceladus a faintly blue white, Rhea a little
# warmer, Iapetus a warm brown on its dark side and white on its bright side (the map's
# own contrast does that: the tint is mild).
#
# Titan's is Cassini's near-infrared map of its ground (at 938 nm, where the haze lets
# some light through), about 4 km a pixel: no eye could see it from above, through the
# haze, but it's what's under you. It's tinted the dull brown of its ground as Huygens
# saw it, under its orange sky.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-saturn-moon-maps.sh textures
# (Set CACHE to a folder to keep the big downloads between runs: Dione's is 265 MB.)
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cache="${CACHE:-$tmp}"
MOSAIC="https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic"

# Fetched into the cache, unless it's there already.
fetch() {
  [ -s "$cache/$1" ] || curl -sfL -o "$cache/$1" "$2"
}

# A grey map ($1, from $2, $3 wide): resized, rolled if $4 is "roll", its gaps filled and
# tinted (red, green and blue multiplied by $5, $6 and $7).
grey() {
  w=$3
  h=$((w / 2))
  roll="+0+0"
  [ "$4" = roll ] && roll="+$((w / 2))+0"
  magick "$cache/$2" -colorspace Gray -resize "${w}x${h}!" -roll "$roll" "$tmp/$1.png"
  mean=$(magick "$tmp/$1.png" -format "%[fx:int(255*mean)]" info:)
  # (The gaps: black, grown a little and softened, so the fill blends in.)
  magick "$tmp/$1.png" -threshold 2% -negate -morphology Dilate Disk:6 -blur 0x6 "$tmp/gaps.png"
  magick "$tmp/$1.png" \( -size "${w}x${h}" "xc:rgb($mean,$mean,$mean)" -colorspace Gray \) "$tmp/gaps.png" \
    -compose over -composite -colorspace sRGB -type TrueColor \
    -channel R -evaluate multiply "$5" -channel G -evaluate multiply "$6" -channel B -evaluate multiply "$7" \
    +channel -quality 72 "$out/$1.jpg"
  echo "Wrote $out/$1.jpg ($(wc -c < "$out/$1.jpg") bytes)"
}

fetch mimas.jpg "https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia17/pia17214/PIA17214.jpg"
grey mimas mimas.jpg 4096 keep 1 1 1

fetch enceladus.tif "$MOSAIC/Enceladus_Cassini_mosaic_global_110m.tif"
grey enceladus enceladus.tif 4096 roll 0.97 0.99 1

fetch tethys.tif "$MOSAIC/Tethys_Cassini_mosaic_global_293m.tif"
grey tethys tethys.tif 4096 keep 1 1 1

fetch dione.tif "$MOSAIC/Dione_Cassini_Voyager_mosaic_global_154m.tif"
grey dione dione.tif 4096 keep 1 0.99 0.98

fetch rhea.tif "$MOSAIC/Rhea_Cassini_Voyager_mosaic_global_417m.tif"
grey rhea rhea.tif 4096 roll 1 0.98 0.95

fetch iapetus.tif "$MOSAIC/Iapetus_Cassini_Voyager_mosaic_global_783m.tif"
grey iapetus iapetus.tif 4096 keep 1 0.93 0.84

fetch titan.tif "$MOSAIC/Titan_ISS_P19658_Mosaic_Global_4km.tif"
grey titan titan.tif 2048 roll 1 0.82 0.6

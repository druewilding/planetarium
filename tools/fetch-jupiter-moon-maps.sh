#!/bin/sh
# Fetches the maps of Jupiter's four big moons into textures/io.jpg, europa.jpg,
# ganymede.jpg and callisto.jpg (4096 × 2048): longitude and latitude evenly spaced
# (180° W at the left, 0° in the middle, facing Jupiter, the north pole at the top), as
# the other worlds' maps are. All are the USGS's global mosaics of Galileo's and
# Voyager's pictures.
#
# Io: about 1 km a pixel, with the colour of Galileo's pictures merged in. Its colour
# is stronger than the eye would see, so it's toned down to about two thirds. Its TIFF
# keeps the three colours apart (planar), which ImageMagick reads as grey: tiffcp puts
# them together first. Near the poles, where the pictures were few, it's blurry.
#
# Europa, Ganymede and Callisto: in grey, from 0° at the left edge: rolled half round.
# Where they were never photographed (Europa's south pole, Callisto's, and the edges
# of Ganymede's poles) is black: filled with the map's average grey. Each is tinted
# its colour (as satellites.js has it): Europa the faint cream of its ice (its cracks
# and ridges are darker and browner than that, but only Galileo's few colour pictures
# show it), Ganymede a brownish grey, Callisto a darker brown.
#
# Needs curl, libtiff's tiffcp and ImageMagick. Usage: sh tools/fetch-jupiter-moon-maps.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
MOSAIC="https://planetarymaps.usgs.gov/mosaic"

# Io.
curl -sfL -o "$tmp/io.tif" "$MOSAIC/Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif"
tiffcp -p contig "$tmp/io.tif" "$tmp/io-contig.tif"
magick "$tmp/io-contig.tif" -resize 4096x2048! -modulate 100,65,100 -quality 88 "$out/io.jpg"
echo "Wrote $out/io.jpg ($(wc -c < "$out/io.jpg") bytes)"

# A grey map: fetched, rolled, its gaps filled and tinted (green and blue multiplied by
# $3 and $4).
grey() {
  curl -sfL -o "$tmp/$1.tif" "$MOSAIC/$2"
  magick "$tmp/$1.tif" -resize 4096x2048! -roll +2048+0 "$tmp/$1.png"
  mean=$(magick "$tmp/$1.png" -format "%[fx:int(255*mean)]" info:)
  # (The gaps: black, grown a little and softened, so the fill blends in.)
  magick "$tmp/$1.png" -threshold 2% -negate -morphology Dilate Disk:6 -blur 0x6 "$tmp/gaps.png"
  magick "$tmp/$1.png" \( -size 4096x2048 "xc:rgb($mean,$mean,$mean)" -colorspace Gray \) "$tmp/gaps.png" \
    -compose over -composite -colorspace sRGB -type TrueColor \
    -channel G -evaluate multiply "$3" -channel B -evaluate multiply "$4" +channel -quality 80 "$out/$1.jpg"
  echo "Wrote $out/$1.jpg ($(wc -c < "$out/$1.jpg") bytes)"
}

grey europa Europa_Voyager_GalileoSSI_global_mosaic_500m.tif 0.97 0.92
grey ganymede Ganymede_Voyager_GalileoSSI_global_mosaic_1km.tif 0.95 0.88
grey callisto Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif 0.93 0.84

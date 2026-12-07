#!/bin/sh
# Fetches the maps of Jupiter's big moons you can stand on into textures/io.jpg and
# textures/europa.jpg (4096 × 2048): longitude and latitude evenly spaced (180° W at
# the left, 0° in the middle, facing Jupiter, the north pole at the top), as the other
# worlds' maps are. Both are the USGS's global mosaics of Galileo's and Voyager's
# pictures.
#
# Io: about 1 km a pixel, with the colour of Galileo's pictures merged in. Its colour
# is stronger than the eye would see, so it's toned down to about two thirds. Its TIFF
# keeps the three colours apart (planar), which ImageMagick reads as grey: tiffcp puts
# them together first. Near the poles, where the pictures were few, it's blurry.
#
# Europa: 500 m a pixel, in grey, from 0° at the left edge: rolled half round. Its
# south pole was never photographed, and is black: filled with its average grey.
# Tinted the faint cream of its ice (as satellites.js has it); its cracks and ridges
# are darker and browner than that, but only Galileo's few colour pictures show it.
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

# Europa.
curl -sfL -o "$tmp/europa.tif" "$MOSAIC/Europa_Voyager_GalileoSSI_global_mosaic_500m.tif"
magick "$tmp/europa.tif" -resize 4096x2048! -roll +2048+0 "$tmp/europa.png"
mean=$(magick "$tmp/europa.png" -format "%[fx:int(255*mean)]" info:)
# (The gaps: black, grown a little and softened, so the fill blends in.)
magick "$tmp/europa.png" -threshold 2% -negate -morphology Dilate Disk:6 -blur 0x6 "$tmp/gaps.png"
magick "$tmp/europa.png" \( -size 4096x2048 "xc:rgb($mean,$mean,$mean)" -colorspace Gray \) "$tmp/gaps.png" \
  -compose over -composite -colorspace sRGB -type TrueColor \
  -channel G -evaluate multiply 0.97 -channel B -evaluate multiply 0.92 +channel -quality 80 "$out/europa.jpg"
echo "Wrote $out/europa.jpg ($(wc -c < "$out/europa.jpg") bytes)"

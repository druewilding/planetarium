#!/bin/sh
# Fetches the map of Io into textures/io.jpg (4096 × 2048): longitude and latitude
# evenly spaced (180° W at the left, 0° in the middle, facing Jupiter, the north pole
# at the top), as the other worlds' maps are.
#
# It's the USGS's global mosaic of Galileo's and Voyager's pictures, about 1 km a
# pixel, with the colour of Galileo's pictures merged in.
# Its colour is stronger than the eye would see, so it's toned down to about two
# thirds. Near the poles, where the pictures were few, it's blurry.
#
# Its TIFF keeps the three colours apart (planar), which ImageMagick reads as grey:
# tiffcp puts them together first.
#
# Needs curl, libtiff's tiffcp and ImageMagick. Usage: sh tools/fetch-io-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -sfL -o "$tmp/io.tif" "https://planetarymaps.usgs.gov/mosaic/Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif"
tiffcp -p contig "$tmp/io.tif" "$tmp/contig.tif"
magick "$tmp/contig.tif" -resize 4096x2048! -modulate 100,65,100 -quality 88 "$out/io.jpg"
echo "Wrote $out/io.jpg ($(wc -c < "$out/io.jpg") bytes)"

#!/bin/sh
# Fetches the map of Triton into textures/triton.jpg (2048 × 1024): longitude and
# latitude evenly spaced (180° W at the left, 0° in the middle, facing Neptune, the north
# pole at the top), as the other worlds' maps are.
#
# It's the USGS's colour mosaic from Voyager 2's pictures (Paul Schenk, 2014: 600 m a
# pixel, 300 MB), already with 0° in the middle and east longitudes. Voyager flew past in
# August 1989, when Triton's south pole faced the Sun, so it saw only the south, and the
# north as far as 45° N in places, at best: the gaps between its sharp pictures are
# filled from blurrier ones, and the rest is black. Here that's filled in, made up: each
# gap from the nearest ground seen south of it, stretched north and softened, with a
# little of the texture of the south, upside down and half way round. Voyager's colours are stretched, greener than Triton is: here they're
# taken a third of the way back to grey, then tinted a pale pinkish grey.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-triton-map.sh textures (with TRITON_TIF=path, from
# a copy of the mosaic already downloaded)
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
if [ -n "$TRITON_TIF" ]; then cp "$TRITON_TIF" "$tmp/triton.tif"; else curl -sfL -o "$tmp/triton.tif" "https://planetarymaps.usgs.gov/mosaic/Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif"; fi
magick "$tmp/triton.tif" -resize "2048x1024!" -modulate 100,35 "$tmp/colour.png"
mean3=$(magick "$tmp/colour.png" -resize 1x1! -format "%[fx:int(255*r)],%[fx:int(255*g)],%[fx:int(255*b)]" info:)
# (What was seen: white, shrunk a little, as the edges of Voyager's pictures are darkened.)
magick "$tmp/colour.png" -colorspace Gray -threshold 2% -morphology Erode Disk:16 "$tmp/seen.png"
magick "$tmp/colour.png" "$tmp/seen.png" -compose multiply -composite "$tmp/base.png"
cp "$tmp/seen.png" "$tmp/known.png"
# (The gaps, filled from the nearest ground seen to the south of them: from further and
# further south, each where nothing nearer was.)
for k in 2 4 8 16 32 64 128 256 512; do
  # (Padded below with black, nothing seen, so nothing wraps round from the top: a gap is
  # filled only from ground really south of it.)
  for f in base known; do
    magick "$tmp/$f.png" -background black -gravity south -splice 0x512 +gravity -roll +0-$k \
      -crop 2048x1024+0+0 +repage "$tmp/from$f.png"
  done
  mv "$tmp/frombase.png" "$tmp/from.png"
  magick "$tmp/fromknown.png" \( "$tmp/known.png" -negate \) -compose multiply -composite "$tmp/mask.png"
  magick "$tmp/base.png" "$tmp/from.png" "$tmp/mask.png" -compose over -composite "$tmp/base.png"
  magick "$tmp/known.png" "$tmp/fromknown.png" -compose lighten -composite "$tmp/known.png"
done
# (Softened, mostly along the rows, so the stretch north doesn’t show as streaks, with a
# little of the ground’s texture from the south, upside down and half
# way round, so it isn't plain.)
magick "$tmp/base.png" -virtual-pixel tile -morphology Convolve Blur:0x48 -blur 0x10 "$tmp/smooth.png"
magick "$tmp/colour.png" -colorspace Gray \( +clone -blur 0x8 \) -fx "u - v + 0.5" -flip -roll +1024+0 "$tmp/detail.png"
magick "$tmp/smooth.png" "$tmp/detail.png" -fx "u + 0.5 * (v - 0.5)" "$tmp/fill.png"
magick "$tmp/seen.png" -morphology Erode Disk:6 -blur 0x10 "$tmp/soft.png"
# (Tinted pale pinkish grey: red, green and blue multiplied so the average is neutral, then
# a little pink.)
set -- $(echo "$mean3" | tr , ' ')
avg="$(echo "($1 + $2 + $3) / 3" | bc -l)"
magick "$tmp/fill.png" "$tmp/colour.png" "$tmp/soft.png" -compose over -composite \
  -channel R -evaluate multiply "$(echo "$avg / $1 * 1.04" | bc -l)" \
  -channel G -evaluate multiply "$(echo "$avg / $2 * 0.99" | bc -l)" \
  -channel B -evaluate multiply "$(echo "$avg / $3 * 0.97" | bc -l)" +channel -quality 72 "$out/triton.jpg"
echo "Wrote $out/triton.jpg ($(wc -c < "$out/triton.jpg") bytes)"

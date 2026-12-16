#!/usr/bin/env bash
# يستبدل أيقونة Capacitor الافتراضية بأيقونة TPSS (يحتاج ImageMagick).
set -euo pipefail
RES="android/app/src/main/res"
SRC="scripts/app-icon.jpg"   # أيقونة تطبيق "صل"
MASTER="$(mktemp --suffix=.png)"
convert "$SRC" -filter Lanczos -resize 512x512! -unsharp 0x1+0.6+0.02 "$MASTER"
SRC="$MASTER"
BG=$(convert "$SRC" -format "#%[hex:p{4,4}]" info: | cut -c1-7)

declare -A LEGACY=( [mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192 )
declare -A FORE=( [mdpi]=108 [hdpi]=162 [xhdpi]=216 [xxhdpi]=324 [xxxhdpi]=432 )

for d in "${!LEGACY[@]}"; do
  dir="$RES/mipmap-$d"; mkdir -p "$dir"
  s=${LEGACY[$d]}; f=${FORE[$d]}
  convert "$SRC" -resize ${s}x${s} "$dir/ic_launcher.png"
  convert "$SRC" -resize ${s}x${s} \( +clone -alpha extract -fill black -colorize 100 \
    -fill white -draw "circle $((s/2)),$((s/2)) $((s/2)),0" \) -alpha off -compose CopyOpacity -composite "$dir/ic_launcher_round.png"
  inner=$((f*72/100))
  m=$((inner/10))
  convert "$SRC" -resize ${inner}x${inner}! \
    \( +clone -alpha extract -fill black -colorize 100 \
       -fill white -draw "rectangle $m,$m $((inner-m)),$((inner-m))" -blur 0x$((m/2+1)) \) \
    -alpha off -compose CopyOpacity -composite \
    -compose Over -background none -gravity center -extent ${f}x${f} "PNG32:$dir/ic_launcher_foreground.png"
done

mkdir -p "$RES/values"
cat > "$RES/values/ic_launcher_background.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">$BG</color>
</resources>
XML
echo "Icons updated (background $BG)"

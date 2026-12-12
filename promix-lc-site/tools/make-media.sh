#!/usr/bin/env bash
# Builds the site's video assets from the original phone clips (not kept in the repo).
#
#   tools/make-media.sh <folder with the original clips> <work folder> [endcard.png]
#
# Each clip is found by the number in its file name (e.g. "23501" matches IMG_23501.mp4).
# Output (public/assets/media):
#   hero-loop.mp4   ~13 s seamless loop, 1280x720, muted (hero background)
#   showreel.mp4    ~40 s montage, 1280x720, muted, Promix LC end card
#   *-poster.jpg    first frames, turned into WebP posters by tools/make-photos.py
# Audio is dropped and all metadata (including the phone's GPS location) is stripped.
set -euo pipefail
SRC=${1:?source folder}; WORK=${2:?work folder}; ENDCARD=${3:-}
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/assets/media"
mkdir -p "$WORK" "$OUT"

clip() { local f; f=$(ls "$SRC"/*"$1"*.mp4 | head -1); [ -n "$f" ] || { echo "missing clip $1" >&2; exit 1; }; echo "$f"; }

# 1) Cut each shot from the 4K originals into a 1080p intermediate (number start duration name).
SHOTS=(
  "23501 1.8 6.2 close"      # close-up: cutting head, sparks
  "23502 3.0 6.5 angle1"     # angled: cutting with spark spray
  "23503 9.6 6.0 angle2"     # angled: sparks under the plate
  "23506 0.0 5.3 exterior"   # outside: exchange table, fume extraction
  "23516 6.6 2.6 front"      # front: G6025X PRO cabin and control station (720p source)
  "23496 1.8 5.5 gantry"     # inside the cabin: gantry moving over the plate
  "23495 3.0 6.5 medium"     # medium: cutting inside the cabin
  "23515 9.0 3.8 exchange"   # exchange table moving in (no people in frame)
)
for s in "${SHOTS[@]}"; do
  set -- $s
  [ -s "$WORK/$4.mp4" ] && continue
  ffmpeg -v error -y -ss "$2" -t "$3" -i "$(clip "$1")" -an -sn -dn -map_metadata -1 \
    -vf "scale=1920:1080:flags=lanczos,fps=30,format=yuv420p" -c:v libx264 -preset veryfast -crf 14 "$WORK/$4.mp4"
done

GRADE="eq=contrast=1.07:saturation=1.12:gamma=0.97,unsharp=5:5:0.35"
ENC=(-an -sn -dn -map_metadata -1 -c:v libx264 -preset slow -profile:v high -level 4.0 -pix_fmt yuv420p -movflags +faststart)
dur() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }

# 2) Hero: close -> angle1 -> angle2, 0.8 s cross-fades, and the end fades back into the start
#    so the loop has no visible jump.
X=0.8
d1=$(dur "$WORK/close.mp4"); d2=$(dur "$WORK/angle1.mp4")
o1=$(echo "$d1 - $X" | bc); o2=$(echo "$d1 + $d2 - 2*$X" | bc)
ffmpeg -v error -y -i "$WORK/close.mp4" -i "$WORK/angle1.mp4" -i "$WORK/angle2.mp4" -filter_complex "
  [0:v]settb=1/30000[a];[1:v]settb=1/30000[b];[2:v]settb=1/30000[c];
  [a][b]xfade=transition=fade:duration=$X:offset=$o1[ab];
  [ab][c]xfade=transition=fade:duration=$X:offset=$o2,$GRADE,scale=1280:720:flags=lanczos[seq]" \
  -map "[seq]" -c:v libx264 -preset veryfast -crf 12 "$WORK/hero-seq.mp4"
L=$(dur "$WORK/hero-seq.mp4")
ffmpeg -v error -y -i "$WORK/hero-seq.mp4" -filter_complex "
  [0:v]split[p][q];
  [p]trim=start=$X,setpts=PTS-STARTPTS[body];
  [q]trim=end=$X,setpts=PTS-STARTPTS[head];
  [body][head]xfade=transition=fade:duration=$X:offset=$(echo "$L - 2*$X" | bc)[out]" \
  -map "[out]" "${ENC[@]}" -crf 29 -g 60 "$OUT/hero-loop.mp4"
ffmpeg -v error -y -ss 0.4 -i "$OUT/hero-loop.mp4" -frames:v 1 -q:v 2 "$WORK/hero-poster.jpg"

# 3) Showreel: outside -> front -> cabin -> cutting close-ups -> exchange table -> end card.
ORDER=(exterior front gantry medium close angle1 angle2 exchange)
XR=0.6
inputs=(); filt=""; off=0; prev=""
for i in "${!ORDER[@]}"; do
  inputs+=(-i "$WORK/${ORDER[$i]}.mp4"); filt+="[$i:v]settb=1/30000,setsar=1,$GRADE[v$i];"
done
n=${#ORDER[@]}
if [ -n "$ENDCARD" ]; then
  inputs+=(-loop 1 -framerate 30 -t 3.2 -i "$ENDCARD")
  filt+="[$n:v]scale=1920:1080,format=yuv420p,settb=1/30000,setsar=1[v$n];"
  n=$((n+1))
fi
prev="v0"; acc=$(dur "$WORK/${ORDER[0]}.mp4")
for ((i=1; i<n; i++)); do
  off=$(echo "$acc - $XR" | bc)
  filt+="[$prev][v$i]xfade=transition=fade:duration=$XR:offset=$off[x$i];"
  prev="x$i"
  if (( i < ${#ORDER[@]} )); then di=$(dur "$WORK/${ORDER[$i]}.mp4"); else di=3.2; fi
  acc=$(echo "$acc + $di - $XR" | bc)
done
filt+="[$prev]fade=t=in:st=0:d=0.5,scale=1280:720:flags=lanczos[out]"
ffmpeg -v error -y "${inputs[@]}" -filter_complex "$filt" -map "[out]" "${ENC[@]}" -crf 25 -g 60 "$OUT/showreel.mp4"
ffmpeg -v error -y -ss 9.2 -i "$OUT/showreel.mp4" -frames:v 1 -q:v 2 "$WORK/showreel-poster.jpg"

ls -la "$OUT"

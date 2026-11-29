#!/bin/bash
set -e
apt-get update -qq || true
apt-get install -y -qq ffmpeg espeak-ng mbrola mbrola-br4 >/dev/null
for d in Faina-Blumenau-v-deos- faina-blumenau-v-deos-; do
  if [ -f "$d/package.json" ]; then
    (cd "$d" && npm ci --no-audit --no-fund --loglevel=error)
  fi
done

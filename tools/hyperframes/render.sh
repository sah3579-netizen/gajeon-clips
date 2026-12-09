#!/usr/bin/env bash
# 클라우드 작업 공간에서 실행(Node 22·FFmpeg·Chrome 있음). 노트북 Windows에는 설치 필요 없음.
# 사용: bash tools/hyperframes/render.sh 출력.mp4
set -e
OUT="$(realpath -m "${1:-opening.mp4}")"
mkdir -p "$(dirname "$OUT")"
cd "$(dirname "$0")/salkka"
npx -y hyperframes@0.10.25 render --output "$OUT"
echo "렌더 끝: $OUT (3.5초, 1080x1920, 30fps)"

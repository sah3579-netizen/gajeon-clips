#!/usr/bin/env bash
# 클라우드 작업 공간에서 실행(Node 22·FFmpeg·Chrome 있음). 노트북 Windows에는 설치 필요 없음.
# hyperframes 0.10.25와 의존성 79개는 package-lock.json으로 고정 — 처음 한 번만 npm ci로 받고(약 126MB, 저장소엔 안 넣음), 그다음부터는 받은 것을 그대로 씀.
# 사용: bash tools/hyperframes/render.sh 출력.mp4
set -e
OUT="$(realpath -m "${1:-opening.mp4}")"
mkdir -p "$(dirname "$OUT")"
HF="$(cd "$(dirname "$0")" && pwd)"
if [ ! -x "$HF/node_modules/.bin/hyperframes" ]; then
  (cd "$HF" && npm ci --omit=dev --no-audit --no-fund)
fi
cd "$HF/salkka"
"$HF/node_modules/.bin/hyperframes" render --output "$OUT"
echo "렌더 끝: $OUT (3.5초, 1080x1920, 30fps)"

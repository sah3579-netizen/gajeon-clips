# 살까말까 오프닝 (HyperFrames) — 트렌드 분석 12/09

실험 B '상황 질문 첫 문장 → 2초 안에 두 후보 나란히 + 색 라벨'을 움직이는 3.5초 오프닝으로. 예시: 예시_오프닝.mp4
HyperFrames = HeyGen 오픈소스(Apache 2.0, 상업 사용·렌더 비용 없음). 글꼴 Noto Sans KR(OFL), GSAP.

## 클라우드에서 만들기 (노트북 설치 없음)
- 버전 고정: hyperframes 0.10.25 + 의존성 79개를 package-lock.json으로 고정. render.sh가 처음 한 번만 `npm ci`로 받아 tools/hyperframes/node_modules/ 에 두고(약 126MB, .gitignore로 저장소엔 안 올림) 그다음부터는 그대로 씀. 버전을 올릴 땐 package.json·package-lock.json을 함께 바꿈.
1. 글자·이미지 넣기:
   python3 tools/hyperframes/set_text.py --q "가습기, <b>거실</b>에<br>둘 거예요?" --a "A 가열식" --b "B 초음파" --img-a 이미지A.png --img-b 이미지B.png
   (강조할 말은 <b>…</b>, 줄바꿈 <br>. 이미지는 지금 쓰는 공식 제품 이미지. '예시' 딱지는 자동으로 지움)
2. 렌더: bash tools/hyperframes/render.sh out/가전-NNN-opening.mp4
3. 본 영상 앞에 붙이기(같은 1080x1920·30fps일 때):
   (오프닝은 소리가 없어 무음을 붙여 이어 붙임)
   ffmpeg -i opening.mp4 -i main.mp4 -filter_complex "[0:v]setsar=1[v0];[1:v]setsar=1[v1];anullsrc=r=44100:cl=stereo,atrim=0:3.5[s];[v0][s][v1][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -preset veryfast -crf 20 -c:a aac out.mp4
   또는 본 영상 첫 3.5초 위에 겹치기(배경 #bg 지우고 --format webm 으로 렌더한 뒤 overlay).
4. 숫자·가격·라벨은 실제 상품 정보만. 남의 영상·이미지 넣지 않음.

## 실험
- 다음 쇼츠 2편에 적용, 2편은 그대로 → 일주일 뒤 '넘긴 비율' 비교, 성과 탭 H '실험: HyperFrames 오프닝'.

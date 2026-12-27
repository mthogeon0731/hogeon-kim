# 스크롤 이미지 시퀀스

앱별 폴더에 배경이 투명한 정사각형 WebP를 넣습니다. 권장 크기는 1200 × 1200px, 용량이 크면 1000 × 1000px입니다. 번호는 1부터 시작하며 중간에 빠진 번호가 없어야 합니다.

SYNC는 `public/sequences/sync/0001.webp`부터 `0090.webp`까지 사용합니다. 한 프레임에 하루 회고와 주간 만족도 화면이 각각 한 대씩 들어갑니다. `npm run build`가 이를 `dist/sequences/sync/`로 복사하므로 웹 주소에서는 `public`을 뺍니다. 첫 파일이 없으면 원래 앱 사진이 유지됩니다. PODO는 스크롤 시퀀스 없이 출시를 준비 중인 새 버전의 화면 세 장을 사용합니다.

스크롤할 때는 `preview-0.webp`부터 `preview-9.webp`까지 작은 이미지 묶음 10장을 사용합니다. 한 장에는 480px 이미지가 3열 3행으로 들어갑니다. 첫 묶음에는 1, 11, 21번 순으로 각도가 고르게 들어 있어 나머지 파일이 도착하기 전에도 회전합니다. 스크롤이 멈추면 해당 각도의 고해상도 원본을 표시합니다.

원본을 다시 렌더한 뒤 FFmpeg의 libwebp가 설치된 환경에서 `node scripts/blender/pack_previews.mjs`로 미리보기를 갱신하고 `npm run build`를 실행합니다. 프레임 수를 바꾸려면 `scripts/blender/setup_sequence.py`의 `FRAME_COUNT`, `assets/sequence.js`의 `frameCount`와 미리보기의 묶음 수·격자 크기를 맞춥니다.

다른 앱은 두 HTML의 해당 패널에 `data-sequence="clockout"`처럼 폴더 이름을 붙이고, `ScrollSequence` 호출의 패널, `framesPath`, 프레임 정보와 대체 텍스트를 해당 앱에 맞춥니다. 기존 사진은 HTML 안에 그대로 둡니다.
